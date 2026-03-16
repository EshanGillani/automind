/**
 * /api/lessons — CRUD + lesson progress
 *
 * Architecture note: lesson steps and quiz questions are loaded lazily when
 * a user opens a specific lesson to keep the list endpoint fast.
 */
const router = require("express").Router();
const { body, query: qParam, validationResult } = require("express-validator");
const db = require("../config/database");
const { authenticate } = require("../middleware/auth");

// ── GET /api/lessons  (filter by domain / difficulty) ────────────────────────
router.get("/", authenticate, async (req, res, next) => {
  const { domain, difficulty, page = 1, limit = 20 } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  // $1 is always userId so the LEFT JOIN can reference it at a fixed index
  const params = [req.user.id];
  const conditions = ["l.is_published = TRUE"];

  if (domain) {
    params.push(domain);
    conditions.push(`l.domain = $${params.length}`);
  }
  if (difficulty) {
    params.push(difficulty);
    conditions.push(`l.difficulty = $${params.length}`);
  }

  params.push(Number(limit), offset);
  const limitIdx  = params.length - 1;
  const offsetIdx = params.length;

  const where = conditions.join(" AND ");

  try {
    const { rows: lessons } = await db.query(
      `SELECT l.*,
              ulp.completed,
              ulp.current_step,
              COALESCE(
                (SELECT json_agg(p.slug)
                 FROM lesson_prerequisites lp
                 JOIN lessons p ON p.id = lp.prerequisite_id
                 WHERE lp.lesson_id = l.id), '[]'
              ) AS prerequisites
       FROM lessons l
       LEFT JOIN user_lesson_progress ulp
              ON ulp.lesson_id = l.id AND ulp.user_id = $1
       WHERE ${where}
       ORDER BY l.sort_order, l.created_at
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );

    const countParams = [...(domain ? [domain] : []), ...(difficulty ? [difficulty] : [])];
    const { rows: [{ total }] } = await db.query(
      `SELECT COUNT(*) AS total FROM lessons WHERE is_published = TRUE
       ${domain     ? `AND domain = $1` : ""}
       ${difficulty ? `AND difficulty = $${domain ? 2 : 1}` : ""}`,
      countParams
    );

    res.json({ lessons, total: Number(total), page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/lessons/:id  (full lesson with steps and quiz) ───────────────────
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    const { rows: [lesson] } = await db.query(
      `SELECT l.*,
              ulp.completed, ulp.current_step,
              COALESCE(
                (SELECT json_agg(json_build_object('id', p.id, 'title', p.title, 'slug', p.slug))
                 FROM lesson_prerequisites lp
                 JOIN lessons p ON p.id = lp.prerequisite_id
                 WHERE lp.lesson_id = l.id), '[]'
              ) AS prerequisites
       FROM lessons l
       LEFT JOIN user_lesson_progress ulp ON ulp.lesson_id=l.id AND ulp.user_id=$2
       WHERE l.slug=$1 OR l.id::text=$1`,
      [req.params.id, req.user.id]
    );
    if (!lesson) return res.status(404).json({ error: "Lesson not found" });

    const { rows: steps } = await db.query(
      "SELECT * FROM lesson_steps WHERE lesson_id=$1 ORDER BY step_index",
      [lesson.id]
    );

    // Include correct_answers for inline Duolingo-style feedback
    const { rows: questions } = await db.query(
      `SELECT id, lesson_id, question_index, question_type, question_text,
              options, correct_answers, points, explanation
       FROM quiz_questions WHERE lesson_id=$1 ORDER BY question_index`,
      [lesson.id]
    );

    res.json({ ...lesson, steps, questions });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/lessons/:id/progress  (update step progress) ───────────────────
router.post("/:id/progress", authenticate, async (req, res, next) => {
  const { currentStep } = req.body;
  if (currentStep == null) return res.status(400).json({ error: "currentStep required" });

  try {
    const { rows } = await db.query(
      `INSERT INTO user_lesson_progress (user_id, lesson_id, current_step)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET current_step = EXCLUDED.current_step
       RETURNING *`,
      [req.user.id, req.params.id, currentStep]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
