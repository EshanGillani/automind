/**
 * Leaderboard Service
 *
 * Two board types:
 *   - global : all-time XP rank (computed live from users table)
 *   - weekly : XP gained in the current ISO week (from xp_events)
 *
 * Architecture note: for a production system the weekly board would be
 * materialised on a cron schedule; here we compute it live with a
 * date-bounded aggregate for simplicity.
 */
const db = require("../config/database");

/**
 * Global leaderboard — top N users by total XP.
 * @returns {Promise<{rank, userId, username, avatarUrl, xp}[]>}
 */
async function getGlobal({ limit = 50, offset = 0 } = {}) {
  const { rows } = await db.query(
    `SELECT
       RANK() OVER (ORDER BY xp DESC) AS rank,
       id AS "userId",
       username,
       avatar_url AS "avatarUrl",
       xp,
       streak_count AS streak
     FROM users
     ORDER BY xp DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

/**
 * Weekly leaderboard — XP earned since the start of the current ISO week.
 */
async function getWeekly({ limit = 50, offset = 0 } = {}) {
  const { rows } = await db.query(
    `WITH week_xp AS (
       SELECT
         e.user_id,
         SUM(e.amount) AS xp_gained
       FROM xp_events e
       WHERE e.created_at >= date_trunc('week', NOW())
         AND e.amount > 0
       GROUP BY e.user_id
     )
     SELECT
       RANK() OVER (ORDER BY w.xp_gained DESC) AS rank,
       u.id AS "userId",
       u.username,
       u.avatar_url AS "avatarUrl",
       w.xp_gained AS xp,
       u.streak_count AS streak
     FROM week_xp w
     JOIN users u ON u.id = w.user_id
     ORDER BY w.xp_gained DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

/**
 * Fetch the rank of a specific user on both boards (used for profile page).
 */
async function getUserRanks(userId) {
  const { rows: [global] } = await db.query(
    `SELECT rank FROM (
       SELECT id, RANK() OVER (ORDER BY xp DESC) AS rank FROM users
     ) r WHERE r.id = $1`,
    [userId]
  );

  const { rows: [weekly] } = await db.query(
    `WITH week_xp AS (
       SELECT user_id, SUM(amount) AS xp_gained
       FROM xp_events
       WHERE created_at >= date_trunc('week', NOW()) AND amount > 0
       GROUP BY user_id
     )
     SELECT rank FROM (
       SELECT user_id, RANK() OVER (ORDER BY xp_gained DESC) AS rank FROM week_xp
     ) r WHERE r.user_id = $1`,
    [userId]
  );

  return {
    globalRank: global?.rank ?? null,
    weeklyRank: weekly?.rank ?? null,
  };
}

module.exports = { getGlobal, getWeekly, getUserRanks };
