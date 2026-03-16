/**
 * /api/auth — Registration, login, token refresh, logout
 *
 * Architecture note: access tokens are short-lived (15 min) JWTs stored in
 * memory on the client. Refresh tokens are long-lived (7 days), hashed before
 * storage, and sent as HttpOnly cookies for XSS resistance.
 */
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");
const crypto = require("crypto");
const { body, validationResult } = require("express-validator");
const { query, getClient } = require("../config/database");
const { authenticate } = require("../middleware/auth");

// ── Helpers ───────────────────────────────────────────────────────────────────

function signAccess(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });
}

function signRefresh(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  });
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function setRefreshCookie(res, token) {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post(
  "/register",
  [
    body("username").trim().isLength({ min: 3, max: 32 }).isAlphanumeric(),
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 }),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { username, email, password } = req.body;
    const client = await getClient();
    try {
      await client.query("BEGIN");

      // Uniqueness check
      const existing = await client.query(
        "SELECT id FROM users WHERE email=$1 OR username=$2",
        [email, username]
      );
      if (existing.rows.length) {
        await client.query("ROLLBACK");
        return res.status(409).json({ error: "Email or username already taken" });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const { rows } = await client.query(
        `INSERT INTO users (username, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, username, email, xp, av_tokens, streak_count`,
        [username, email, passwordHash]
      );
      const user = rows[0];

      // Issue tokens
      const accessToken  = signAccess(user.id);
      const refreshToken = signRefresh(user.id);
      await client.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '7 days')
         ON CONFLICT (token_hash) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
        [user.id, hashToken(refreshToken)]
      );

      await client.query("COMMIT");
      setRefreshCookie(res, refreshToken);

      res.status(201).json({ user, accessToken });
    } catch (err) {
      await client.query("ROLLBACK");
      next(err);
    } finally {
      client.release();
    }
  }
);

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").notEmpty(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const { rows } = await query(
        `SELECT id, username, email, password_hash, xp, av_tokens, streak_count, last_active_at
         FROM users WHERE email=$1`,
        [email]
      );
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Update last_active_at for streak tracking
      await query(
        "UPDATE users SET last_active_at=NOW(), updated_at=NOW() WHERE id=$1",
        [user.id]
      );

      const accessToken  = signAccess(user.id);
      const refreshToken = signRefresh(user.id);
      await query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '7 days')
         ON CONFLICT (token_hash) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
        [user.id, hashToken(refreshToken)]
      );

      setRefreshCookie(res, refreshToken);
      const { password_hash, ...safeUser } = user;
      res.json({ user: safeUser, accessToken });
    } catch (err) {
      next(err);
    }
  }
);

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
router.post("/refresh", async (req, res, next) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ error: "No refresh token" });

  try {
    const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const { rows } = await query(
      "SELECT id FROM refresh_tokens WHERE token_hash=$1 AND expires_at > NOW()",
      [hashToken(token)]
    );
    if (!rows.length) return res.status(401).json({ error: "Refresh token revoked or expired" });

    // Rotate: delete old, issue new
    await query("DELETE FROM refresh_tokens WHERE token_hash=$1", [hashToken(token)]);
    const newRefresh = signRefresh(payload.sub);
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')
       ON CONFLICT (token_hash) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
      [payload.sub, hashToken(newRefresh)]
    );

    setRefreshCookie(res, newRefresh);
    res.json({ accessToken: signAccess(payload.sub) });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
router.post("/logout", authenticate, async (req, res, next) => {
  const token = req.cookies?.refreshToken;
  try {
    if (token) {
      await query("DELETE FROM refresh_tokens WHERE token_hash=$1", [hashToken(token)]);
    }
    res.clearCookie("refreshToken");
    res.json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.username, u.email, u.avatar_url, u.xp, u.av_tokens,
              u.streak_count, u.last_active_at, u.created_at,
              (SELECT COUNT(*) FROM user_lesson_progress WHERE user_id=u.id AND completed=TRUE) AS lessons_completed,
              (SELECT rank FROM (
                SELECT id, RANK() OVER (ORDER BY xp DESC) AS rank FROM users
              ) r WHERE r.id=u.id) AS leaderboard_rank
       FROM users u WHERE u.id=$1`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
