/**
 * /api/tokens — AV-Token wallet operations
 */
const router = require("express").Router();
const { body, validationResult } = require("express-validator");
const { authenticate } = require("../middleware/auth");
const tokenService = require("../services/tokenService");
const db = require("../config/database");

// GET /api/tokens/balance
router.get("/balance", authenticate, async (req, res, next) => {
  try {
    const { rows: [user] } = await db.query("SELECT av_tokens FROM users WHERE id=$1", [req.user.id]);
    res.json({ balance: user.av_tokens });
  } catch (err) {
    next(err);
  }
});

// GET /api/tokens/history
router.get("/history", authenticate, async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT t.*, u.username AS related_username
       FROM token_transactions t
       LEFT JOIN users u ON u.id = t.related_user_id
       WHERE t.user_id=$1 ORDER BY t.created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/tokens/transfer
router.post(
  "/transfer",
  authenticate,
  [body("toUserId").isUUID(), body("amount").isInt({ min: 1 })],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      await tokenService.transfer(req.user.id, req.body.toUserId, req.body.amount, "peer_transfer");
      const { rows: [user] } = await db.query("SELECT av_tokens FROM users WHERE id=$1", [req.user.id]);
      res.json({ success: true, newBalance: user.av_tokens });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
