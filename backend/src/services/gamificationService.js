/**
 * Gamification Service
 *
 * Centralises all XP, streak, badge, and token logic so that any part of
 * the app (quiz grading, daily login, etc.) calls the same rules.
 *
 * XP rules:
 *   - Lesson completed         : lesson.xp_reward  (default 50)
 *   - Perfect quiz score       : +25% bonus XP
 *   - Daily streak maintained  : +10 XP per streak day (capped at +100)
 *   - First completion only    : no repeat XP for replaying the same lesson
 *
 * Streak rules:
 *   - Incremented when user completes any lesson on a new calendar day
 *   - Reset to 1 if gap > 1 day
 *
 * Badge thresholds (slug → condition):
 *   first_lesson  : complete 1 lesson
 *   streak_3      : 3-day streak
 *   streak_7      : 7-day streak
 *   streak_30     : 30-day streak
 *   hardware_grad : complete all hardware lessons
 *   software_grad : complete all software lessons
 *   ethics_grad   : complete all ethics lessons
 *   quiz_master   : 100% on 5 quizzes
 *   speedster     : complete a lesson in < 5 min
 */
const db = require("../config/database");
const tokenService = require("./tokenService");

const STREAK_XP_PER_DAY  = 10;
const STREAK_XP_CAP      = 100;

/**
 * Called after a lesson/quiz is successfully passed.
 * Returns { xpGained, newXP, tokensGained, newTokens, streak, newBadges }
 */
async function awardLesson(userId, xpAmount, tokenAmount, lessonId, score) {
  const client = await db.getClient();
  try {
    await client.query("BEGIN");

    // 1. Prevent double-XP: only award if first completion
    const { rows: [prev] } = await client.query(
      "SELECT id FROM xp_events WHERE user_id=$1 AND metadata->>'lessonId'=$2 AND reason='lesson_complete' LIMIT 1",
      [userId, lessonId]
    );
    const isFirstCompletion = !prev;

    let totalXP = isFirstCompletion ? xpAmount : 0;

    // 2. Streak bonus
    const { rows: [user] } = await client.query(
      "SELECT xp, av_tokens, streak_count, last_active_at FROM users WHERE id=$1 FOR UPDATE",
      [userId]
    );

    const { newStreak, streakXP } = computeStreak(user.streak_count, user.last_active_at);
    totalXP += streakXP;

    // 3. Persist XP event
    if (totalXP > 0) {
      await client.query(
        `INSERT INTO xp_events (user_id, amount, reason, metadata)
         VALUES ($1, $2, 'lesson_complete', $3)`,
        [userId, totalXP, JSON.stringify({ lessonId, score, streak: newStreak })]
      );
    }

    // 4. Update user row
    await client.query(
      `UPDATE users
       SET xp = xp + $1,
           streak_count = $2,
           last_active_at = NOW(),
           updated_at = NOW()
       WHERE id = $3`,
      [totalXP, newStreak, userId]
    );

    // 5. Mint tokens (separate service, wrapped in same transaction)
    let tokensGained = 0;
    if (isFirstCompletion && tokenAmount > 0) {
      await tokenService.mintInTransaction(client, userId, tokenAmount, `lesson:${lessonId}`);
      tokensGained = tokenAmount;
    }

    // 6. Check badge unlocks
    const newBadges = await evaluateBadges(client, userId, newStreak, lessonId, score);

    await client.query("COMMIT");

    // 7. Return updated totals
    const { rows: [updated] } = await db.query(
      "SELECT xp, av_tokens, streak_count FROM users WHERE id=$1",
      [userId]
    );

    return {
      xpGained: totalXP,
      newXP: updated.xp,
      tokensGained,
      newTokens: updated.av_tokens,
      streak: newStreak,
      newBadges,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// ── Streak computation ────────────────────────────────────────────────────────

function computeStreak(currentStreak, lastActiveAt) {
  const now      = new Date();
  const today    = toDateOnly(now);

  if (!lastActiveAt) {
    return { newStreak: 1, streakXP: STREAK_XP_PER_DAY };
  }

  const lastDay  = toDateOnly(new Date(lastActiveAt));
  const diffDays = dayDiff(today, lastDay);

  let newStreak;
  if (diffDays === 0) {
    // Same day — no increment but don't reset
    newStreak = currentStreak;
  } else if (diffDays === 1) {
    // Consecutive day
    newStreak = currentStreak + 1;
  } else {
    // Gap — reset
    newStreak = 1;
  }

  const streakXP = Math.min(newStreak * STREAK_XP_PER_DAY, STREAK_XP_CAP);
  return { newStreak, streakXP };
}

function toDateOnly(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function dayDiff(a, b) {
  return Math.round((a - b) / (1000 * 60 * 60 * 24));
}

// ── Badge evaluation ──────────────────────────────────────────────────────────

async function evaluateBadges(client, userId, streak, lessonId, score) {
  // Fetch all badges the user doesn't already have
  const { rows: allBadges } = await client.query(
    `SELECT b.* FROM badges b
     WHERE b.id NOT IN (SELECT badge_id FROM user_badges WHERE user_id=$1)`,
    [userId]
  );

  const earned = [];

  for (const badge of allBadges) {
    let unlock = false;

    switch (badge.slug) {
      case "first_lesson": {
        const { rows } = await client.query(
          "SELECT COUNT(*) AS c FROM user_lesson_progress WHERE user_id=$1 AND completed=TRUE",
          [userId]
        );
        unlock = Number(rows[0].c) >= 1;
        break;
      }
      case "streak_3":
        unlock = streak >= 3;
        break;
      case "streak_7":
        unlock = streak >= 7;
        break;
      case "streak_30":
        unlock = streak >= 30;
        break;
      case "quiz_master": {
        const { rows } = await client.query(
          "SELECT COUNT(*) AS c FROM quiz_attempts WHERE user_id=$1 AND score=100",
          [userId]
        );
        unlock = Number(rows[0].c) >= 5;
        break;
      }
      case "perfect_score":
        unlock = score === 100;
        break;
      default:
        // Domain graduation badges: check if all published lessons in domain are done
        if (badge.slug.endsWith("_grad")) {
          const domain = badge.slug.replace("_grad", "");
          const { rows: [{ total, done }] } = await client.query(
            `SELECT
               (SELECT COUNT(*) FROM lessons WHERE domain=$1 AND is_published=TRUE) AS total,
               (SELECT COUNT(*) FROM user_lesson_progress ulp
                JOIN lessons l ON l.id=ulp.lesson_id
                WHERE ulp.user_id=$2 AND ulp.completed=TRUE AND l.domain=$1) AS done`,
            [domain, userId]
          );
          unlock = Number(total) > 0 && Number(done) >= Number(total);
        }
    }

    if (unlock) {
      await client.query(
        "INSERT INTO user_badges (user_id, badge_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [userId, badge.id]
      );
      earned.push(badge);
    }
  }

  return earned;
}

module.exports = { awardLesson };
