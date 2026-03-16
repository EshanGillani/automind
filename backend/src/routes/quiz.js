/**
 * /api/quiz — Auto-grading engine
 *
 * Grading logic:
 *   - multiple_choice : exact single-option match → full points
 *   - multi_select    : partial credit = (correct_selected / total_correct) * points
 *                       penalty = wrong_selected * (points / total_options)
 *   - drag_and_drop   : each correct pair scores proportional points
 *
 * A quiz is "passed" when score >= 70%.
 * On pass: XP + AV-Tokens awarded, streak updated, badges evaluated.
 */
const router = require("express").Router();
const db = require("../config/database");
const { authenticate } = require("../middleware/auth");
const gamificationService = require("../services/gamificationService");

// ── POST /api/quiz/:lessonId/grade ────────────────────────────────────────────
router.post("/:lessonId/grade", authenticate, async (req, res, next) => {
  const { answers } = req.body; // [{questionId, selectedOptions: [optionId, ...]}]
  if (!Array.isArray(answers)) return res.status(400).json({ error: "answers must be an array" });

  const { lessonId } = req.params;

  try {
    // 1. Fetch questions WITH correct_answers (server-side only)
    const { rows: questions } = await db.query(
      "SELECT * FROM quiz_questions WHERE lesson_id=$1 ORDER BY question_index",
      [lessonId]
    );
    if (!questions.length) return res.status(404).json({ error: "No quiz found for this lesson" });

    // 2. Grade each answer
    let totalPoints   = 0;
    let earnedPoints  = 0;
    const breakdown   = [];

    for (const question of questions) {
      totalPoints += question.points;
      const answer = answers.find((a) => a.questionId === question.id);
      const selected = answer?.selectedOptions ?? [];
      const correct  = question.correct_answers; // JSONB array of optionIds

      const { points, isCorrect } = gradeQuestion(question.question_type, selected, correct, question.points, question.options);
      earnedPoints += points;
      breakdown.push({
        questionId: question.id,
        isCorrect,
        earnedPoints: points,
        maxPoints: question.points,
        explanation: question.explanation,
        correctAnswers: correct,
      });
    }

    const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const passed       = scorePercent >= 70;

    // 3. Persist attempt
    const { rows: [attempt] } = await db.query(
      `INSERT INTO quiz_attempts (user_id, lesson_id, answers, score, passed, time_taken_secs)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [req.user.id, lessonId, JSON.stringify(answers), scorePercent, passed, req.body.timeTakenSecs ?? null]
    );

    // 4. Award gamification events on pass
    let gamificationResult = null;
    if (passed) {
      // Mark lesson complete
      await db.query(
        `INSERT INTO user_lesson_progress (user_id, lesson_id, completed, completed_at, current_step)
         SELECT $1, $2, TRUE, NOW(),
                (SELECT COUNT(*) FROM lesson_steps WHERE lesson_id=$2)
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET completed=TRUE, completed_at=NOW()`,
        [req.user.id, lessonId]
      );

      // Fetch lesson rewards
      const { rows: [lesson] } = await db.query(
        "SELECT xp_reward, token_reward FROM lessons WHERE id=$1",
        [lessonId]
      );

      // Perfect score bonus: +25% XP
      const xpBonus = scorePercent === 100 ? Math.round(lesson.xp_reward * 0.25) : 0;
      gamificationResult = await gamificationService.awardLesson(
        req.user.id,
        lesson.xp_reward + xpBonus,
        lesson.token_reward,
        lessonId,
        scorePercent
      );
    }

    res.json({ attemptId: attempt.id, score: scorePercent, passed, breakdown, gamification: gamificationResult });
  } catch (err) {
    next(err);
  }
});

// ── Grading helpers ───────────────────────────────────────────────────────────

function gradeQuestion(type, selected, correct, maxPoints, options) {
  switch (type) {
    case "multiple_choice": {
      const isCorrect = selected.length === 1 && selected[0] === correct[0];
      return { points: isCorrect ? maxPoints : 0, isCorrect };
    }

    case "multi_select": {
      const correctSet  = new Set(correct);
      const selectedSet = new Set(selected);
      const truePos     = [...selectedSet].filter((s) => correctSet.has(s)).length;
      const falsePos    = [...selectedSet].filter((s) => !correctSet.has(s)).length;
      // Partial credit with penalty for wrong selections
      const rawScore    = (truePos / correctSet.size) - (falsePos / (options.length - correctSet.size || 1));
      const points      = Math.max(0, Math.round(rawScore * maxPoints));
      return { points, isCorrect: points === maxPoints };
    }

    case "drag_and_drop": {
      // correct = [{from, to}]; selected = [{from, to}]
      const correctPairs = correct.map((p) => `${p.from}:${p.to}`);
      const selectedPairs = selected.map((p) => `${p.from}:${p.to}`);
      const hits = selectedPairs.filter((p) => correctPairs.includes(p)).length;
      const points = Math.round((hits / correctPairs.length) * maxPoints);
      return { points, isCorrect: points === maxPoints };
    }

    default:
      return { points: 0, isCorrect: false };
  }
}

module.exports = router;
