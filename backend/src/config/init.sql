-- =============================================================================
-- AutoMind — PostgreSQL Schema
-- Run automatically via docker-entrypoint-initdb.d on first container start
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- gen_random_uuid()

-- ── ENUM types ────────────────────────────────────────────────────────────────
CREATE TYPE domain_type   AS ENUM ('hardware', 'software', 'ethics', 'connectivity', 'hmi', 'operations');
CREATE TYPE difficulty    AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE question_type AS ENUM ('multiple_choice', 'multi_select', 'drag_and_drop');
CREATE TYPE badge_type    AS ENUM ('streak', 'completion', 'quiz_master', 'speed_run', 'perfect_score');
CREATE TYPE token_op      AS ENUM ('mint', 'burn', 'transfer');

-- ── Users ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        VARCHAR(32)  NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    avatar_url      TEXT,
    xp              INTEGER      NOT NULL DEFAULT 0,
    av_tokens       INTEGER      NOT NULL DEFAULT 0,
    streak_count    INTEGER      NOT NULL DEFAULT 0,
    last_active_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ── Refresh tokens ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Lessons ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lessons (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(255)  NOT NULL,
    slug            VARCHAR(255)  NOT NULL UNIQUE,
    description     TEXT,
    domain          domain_type   NOT NULL,
    difficulty      difficulty    NOT NULL DEFAULT 'beginner',
    xp_reward       INTEGER       NOT NULL DEFAULT 50,
    token_reward    INTEGER       NOT NULL DEFAULT 10,
    estimated_mins  INTEGER       NOT NULL DEFAULT 10,
    thumbnail_url   TEXT,
    is_published    BOOLEAN       NOT NULL DEFAULT FALSE,
    sort_order      INTEGER       NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── Lesson prerequisites (adjacency list for the progression tree) ────────────
CREATE TABLE IF NOT EXISTS lesson_prerequisites (
    lesson_id       UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    prerequisite_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    PRIMARY KEY (lesson_id, prerequisite_id)
);

-- ── Lesson steps (ordered content blocks inside a lesson) ─────────────────────
CREATE TABLE IF NOT EXISTS lesson_steps (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id    UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    step_index   INTEGER  NOT NULL,              -- ordering within lesson
    step_type    VARCHAR(32) NOT NULL DEFAULT 'text',  -- text | image | video | diagram
    title        TEXT,
    content      TEXT NOT NULL,                 -- markdown / HTML / embed URL
    media_url    TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Quiz questions ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_questions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id       UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    question_index  INTEGER NOT NULL,
    question_type   question_type NOT NULL DEFAULT 'multiple_choice',
    question_text   TEXT NOT NULL,
    options         JSONB NOT NULL,   -- [{id, text, imageUrl?}]
    correct_answers JSONB NOT NULL,   -- [optionId, ...]
    explanation     TEXT,
    points          INTEGER NOT NULL DEFAULT 10,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Quiz attempts ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id       UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    answers         JSONB NOT NULL,   -- [{questionId, selectedOptions:[]}]
    score           INTEGER NOT NULL DEFAULT 0,   -- 0-100 percentage
    passed          BOOLEAN NOT NULL DEFAULT FALSE,
    time_taken_secs INTEGER,
    attempted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── User lesson progress ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_lesson_progress (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id       UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    current_step    INTEGER NOT NULL DEFAULT 0,
    completed       BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at    TIMESTAMPTZ,
    UNIQUE(user_id, lesson_id)
);

-- ── Badges ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS badges (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(64)  NOT NULL UNIQUE,
    name        VARCHAR(128) NOT NULL,
    description TEXT,
    icon_url    TEXT,
    badge_type  badge_type   NOT NULL,
    threshold   INTEGER,   -- e.g., 7 for "7-day streak"
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_badges (
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id   UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    earned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, badge_id)
);

-- ── XP events (audit log for XP changes) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS xp_events (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount      INTEGER NOT NULL,          -- positive = earned, negative = deducted
    reason      VARCHAR(64) NOT NULL,      -- 'lesson_complete', 'quiz_pass', 'streak_bonus'
    metadata    JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Token transactions ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS token_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    operation       token_op NOT NULL,
    amount          INTEGER  NOT NULL,
    reason          VARCHAR(128),
    related_user_id UUID REFERENCES users(id),   -- for transfers
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Leaderboard snapshots (materialised weekly for perf) ─────────────────────
CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    week_start   DATE NOT NULL,
    xp_gained    INTEGER NOT NULL DEFAULT 0,
    rank         INTEGER,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, week_start)
);

-- ── Indexes for hot query paths ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_xp              ON users(xp DESC);
CREATE INDEX IF NOT EXISTS idx_lessons_domain        ON lessons(domain);
CREATE INDEX IF NOT EXISTS idx_lessons_difficulty    ON lessons(difficulty);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user    ON quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_events_user_time   ON xp_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_week      ON leaderboard_snapshots(week_start, xp_gained DESC);
CREATE INDEX IF NOT EXISTS idx_ulp_user              ON user_lesson_progress(user_id);
