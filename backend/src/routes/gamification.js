/**
 * /api/gamification — XP events, streak info, badges
 */
const router = require("express").Router();
const db = require("../config/database");
const { authenticate } = require("../middleware/auth");

// GET /api/gamification/xp-history
router.get("/xp-history", authenticate, async (req, res, next) => {
  const { limit = 20 } = req.query;
  try {
    const { rows } = await db.query(
      `SELECT amount, reason, metadata, created_at
       FROM xp_events WHERE user_id=$1
       ORDER BY created_at DESC LIMIT $2`,
      [req.user.id, Number(limit)]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/gamification/badges
router.get("/badges", authenticate, async (req, res, next) => {
  try {
    // All badges, with earned_at if the user has it
    const { rows } = await db.query(
      `SELECT b.*, ub.earned_at
       FROM badges b
       LEFT JOIN user_badges ub ON ub.badge_id=b.id AND ub.user_id=$1
       ORDER BY b.badge_type, b.threshold NULLS LAST`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/gamification/streak
router.get("/streak", authenticate, async (req, res, next) => {
  try {
    const { rows: [user] } = await db.query(
      "SELECT streak_count, last_active_at FROM users WHERE id=$1",
      [req.user.id]
    );
    res.json(user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
