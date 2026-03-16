/**
 * /api/leaderboard — Global and weekly rankings
 */
const router = require("express").Router();
const { authenticate } = require("../middleware/auth");
const leaderboardService = require("../services/leaderboardService");

// GET /api/leaderboard/global
router.get("/global", authenticate, async (req, res, next) => {
  const { limit = 50, page = 1 } = req.query;
  try {
    const rows = await leaderboardService.getGlobal({
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });
    const myRanks = await leaderboardService.getUserRanks(req.user.id);
    res.json({ rows, myRank: myRanks.globalRank });
  } catch (err) {
    next(err);
  }
});

// GET /api/leaderboard/weekly
router.get("/weekly", authenticate, async (req, res, next) => {
  const { limit = 50, page = 1 } = req.query;
  try {
    const rows = await leaderboardService.getWeekly({
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });
    const myRanks = await leaderboardService.getUserRanks(req.user.id);
    res.json({ rows, myRank: myRanks.weeklyRank });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
