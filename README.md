# AVLearn — Self-Driving Car Learning Game

A gamified e-learning platform covering **hardware**, **software**, and **ethics** of autonomous vehicles. Features bite-sized lessons, auto-graded quizzes, XP/streak/badge gamification, AV-Tokens, and a real-time leaderboard.

---

## 1. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            Browser (Next.js 14)                          │
│                                                                           │
│  ┌──────────┐  ┌───────────┐  ┌────────────────┐  ┌────────────────┐  │
│  │  Auth    │  │  Lessons  │  │  Leaderboard   │  │    Profile     │  │
│  │  Pages   │  │  + Quiz   │  │  (WS real-time)│  │  + Badges      │  │
│  └──────────┘  └───────────┘  └────────────────┘  └────────────────┘  │
│        │              │                │                    │            │
│        └──────────────┴────────────────┴────────────────────┘            │
│                              Zustand Stores                               │
│                    (authStore · lessonStore · gamificationStore)          │
│                              Axios + WS Client                            │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTP REST + WebSocket (/ws)
┌────────────────────────────────────▼────────────────────────────────────┐
│                        Node.js + Express Backend                          │
│                                                                           │
│  /api/auth   /api/lessons   /api/quiz/grade   /api/gamification          │
│  /api/tokens               /api/leaderboard                              │
│                                                                           │
│  ┌──────────────────┐  ┌───────────────────┐  ┌──────────────────────┐ │
│  │ GamificationSvc  │  │  LeaderboardSvc   │  │    TokenService      │ │
│  │ XP·Streak·Badges │  │  Global·Weekly    │  │  Mint·Burn·Transfer  │ │
│  └──────────────────┘  └───────────────────┘  └──────────────────────┘ │
│                         WS Server (ws library)                            │
│                         30s broadcast · targeted push                     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
            ┌────────────────────────┴────────────────────────┐
            │                                                  │
  ┌─────────▼──────────┐                           ┌──────────▼─────────┐
  │   PostgreSQL 16     │                           │     Redis 7        │
  │                     │                           │  (pub/sub cache)   │
  │  users              │                           └────────────────────┘
  │  lessons            │
  │  lesson_steps       │
  │  quiz_questions     │
  │  quiz_attempts      │
  │  user_lesson_prog   │
  │  xp_events          │
  │  token_transactions │
  │  badges / usr_badges│
  │  leaderboard_snaps  │
  └─────────────────────┘
```

---

## 2. Full Folder Structure

```
SelfDrivingCarLearningGame/
├── .env.example
├── docker-compose.yml
├── README.md
│
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── seeds/
│   │   └── index.js              # Sample lessons + badges seed runner
│   └── src/
│       ├── server.js             # HTTP + WS server bootstrap
│       ├── app.js                # Express app factory
│       ├── config/
│       │   ├── database.js       # pg Pool + query helpers
│       │   └── init.sql          # PostgreSQL schema (auto-run by Docker)
│       ├── middleware/
│       │   ├── auth.js           # JWT Bearer authentication
│       │   └── errorHandler.js   # Central error handler
│       ├── routes/
│       │   ├── auth.js           # Register · Login · Refresh · Logout · /me
│       │   ├── lessons.js        # List · Get · Progress
│       │   ├── quiz.js           # Auto-grading engine
│       │   ├── gamification.js   # XP history · Badges · Streak
│       │   ├── tokens.js         # Balance · History · Burn · Transfer
│       │   └── leaderboard.js    # Global · Weekly rankings
│       ├── services/
│       │   ├── gamificationService.js  # XP · Streak · Badge evaluation
│       │   ├── leaderboardService.js   # SQL aggregation queries
│       │   └── tokenService.js         # Mint · Burn · Transfer with tx
│       └── websocket/
│           └── leaderboardWS.js  # WS server, heartbeat, targeted push
│
└── frontend/
    ├── Dockerfile
    ├── next.config.js
    ├── tailwind.config.js
    ├── package.json
    └── src/
        ├── app/
        │   ├── layout.js                # Root layout + HydrationProvider
        │   ├── page.js                  # Root redirect (→ dashboard or login)
        │   ├── globals.css              # Tailwind base + component classes
        │   ├── (auth)/
        │   │   ├── login/page.js
        │   │   └── register/page.js
        │   ├── dashboard/page.js        # Stats, domain overviews
        │   ├── lessons/
        │   │   ├── page.js              # Filterable lesson grid + tree view
        │   │   └── [id]/page.js         # Step viewer + quiz + results
        │   ├── leaderboard/page.js      # Global + weekly tabs, real-time
        │   └── profile/page.js          # Stats, badges, XP & token history
        ├── components/
        │   ├── HydrationProvider.js     # Silent session restore on mount
        │   ├── Navbar.js                # Sticky nav with mobile menu
        │   ├── LessonCard.js            # Grid card with domain/difficulty
        │   ├── ProgressBar.js           # Animated progress bar
        │   ├── StreakCounter.js         # Flame icon + streak days
        │   ├── TokenWallet.js           # Balance + spend + history
        │   ├── LeaderboardTable.js      # Ranked table, highlights current user
        │   ├── QuizRenderer.js          # MC · Multi-select · Match-pairs
        │   └── ProgressionTree.js       # DAG view with SVG prerequisite edges
        ├── store/
        │   ├── authStore.js             # User session, login/register/logout
        │   ├── lessonStore.js           # Lesson list, active lesson, quiz state
        │   └── gamificationStore.js     # Boards, badges, XP/token history
        └── lib/
            ├── api.js                   # Axios client + auto token refresh
            └── websocket.js             # WS client with auth + reconnect
```

---

## 3. Example Lesson JSON Schema

```json
{
  "title": "Introduction to LiDAR",
  "slug": "intro-lidar",
  "description": "Understand how Light Detection and Ranging works in autonomous vehicles.",
  "domain": "hardware",
  "difficulty": "beginner",
  "xp_reward": 60,
  "token_reward": 15,
  "estimated_mins": 12,
  "is_published": true,
  "steps": [
    {
      "step_index": 0,
      "step_type": "text",
      "title": "What is LiDAR?",
      "content": "LiDAR stands for **Light Detection and Ranging**..."
    },
    {
      "step_index": 1,
      "step_type": "image",
      "title": "LiDAR Point Cloud",
      "content": "A LiDAR sensor rotates 360° to build a dense 3-D map.",
      "media_url": "/images/lessons/lidar-pointcloud.png"
    },
    {
      "step_index": 2,
      "step_type": "video",
      "title": "How LiDAR Works",
      "content": "Watch a 3-minute explainer.",
      "media_url": "https://www.youtube.com/embed/..."
    }
  ],
  "questions": [
    {
      "question_index": 0,
      "question_type": "multiple_choice",
      "question_text": "What does LiDAR measure to build a 3-D map?",
      "options": [
        { "id": "a", "text": "Time for laser pulses to return" },
        { "id": "b", "text": "Radio wave reflectivity" },
        { "id": "c", "text": "Camera pixel intensity" },
        { "id": "d", "text": "GPS altitude differential" }
      ],
      "correct_answers": ["a"],
      "explanation": "LiDAR measures round-trip time of laser pulses (time-of-flight).",
      "points": 10
    },
    {
      "question_index": 1,
      "question_type": "multi_select",
      "question_text": "Select ALL conditions where LiDAR performance degrades.",
      "options": [
        { "id": "a", "text": "Heavy rain" },
        { "id": "b", "text": "Dense fog" },
        { "id": "c", "text": "Nighttime (no streetlights)" },
        { "id": "d", "text": "Dusty environments" }
      ],
      "correct_answers": ["a", "b", "d"],
      "explanation": "Laser scatter in rain, fog, and dust degrades LiDAR. Darkness does NOT affect it.",
      "points": 20
    }
  ]
}
```

---

## 4. Quiz Auto-Grading Logic

```
multiple_choice → exact match (1 correct option)
  score = selected[0] === correct[0] ? maxPoints : 0

multi_select → partial credit with wrong-answer penalty
  truePos  = count of (selected ∩ correct)
  falsePos = count of (selected − correct)
  raw      = (truePos / |correct|) − (falsePos / (|options| − |correct|))
  score    = max(0, round(raw × maxPoints))

drag_and_drop → proportional pair matching
  hits  = count of selected pairs in correct pairs
  score = round((hits / |correct|) × maxPoints)

pass threshold: score ≥ 70%
perfect bonus:  +25% XP when score = 100%
```

---

## 5. Example Leaderboard Query (PostgreSQL)

```sql
-- Global leaderboard
SELECT
  RANK() OVER (ORDER BY xp DESC) AS rank,
  id   AS "userId",
  username,
  xp,
  streak_count AS streak
FROM users
ORDER BY xp DESC
LIMIT 50;

-- Weekly leaderboard (XP earned since Monday)
WITH week_xp AS (
  SELECT user_id, SUM(amount) AS xp_gained
  FROM xp_events
  WHERE created_at >= date_trunc('week', NOW())
    AND amount > 0
  GROUP BY user_id
)
SELECT
  RANK() OVER (ORDER BY w.xp_gained DESC) AS rank,
  u.id AS "userId",
  u.username,
  w.xp_gained AS xp,
  u.streak_count AS streak
FROM week_xp w
JOIN users u ON u.id = w.user_id
ORDER BY w.xp_gained DESC
LIMIT 50;
```

---

## 6. Running Locally with Docker

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Compose)

### Steps

```bash
# 1. Clone / enter the project
cd SelfDrivingCarLearningGame

# 2. Copy and configure environment variables
cp .env.example .env
# Edit .env and set strong JWT_SECRET and JWT_REFRESH_SECRET values

# 3. Start all services (Postgres, Redis, backend, frontend)
docker compose up --build

# 4. In a separate terminal, seed the database
docker compose exec backend npm run seed

# 5. Open the app
open http://localhost:3000
```

The API is available at `http://localhost:4000/api` and the WebSocket at `ws://localhost:4000/ws`.

### Local development (without Docker)

```bash
# Terminal 1 — Start Postgres + Redis via Docker only
docker compose up postgres redis

# Terminal 2 — Backend
cd backend
npm install
cp ../.env.example .env   # edit DATABASE_URL if needed
npm run dev               # listens on :4000

# Terminal 3 — Frontend
cd frontend
npm install
npm run dev               # listens on :3000

# Terminal 4 — Seed (run once after DB is up)
cd backend
npm run seed
```

---

## 7. Environment Variables Reference

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_USER` | DB username | `avlearn` |
| `POSTGRES_PASSWORD` | DB password | `avlearn_secret` |
| `POSTGRES_DB` | Database name | `avlearn_db` |
| `JWT_SECRET` | Access token signing key | *(change this!)* |
| `JWT_REFRESH_SECRET` | Refresh token signing key | *(change this!)* |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `PORT` | Backend HTTP port | `4000` |
| `FRONTEND_URL` | CORS allowed origin | `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | Frontend API base URL | `http://localhost:4000/api` |
| `NEXT_PUBLIC_WS_URL` | Frontend WebSocket URL | `ws://localhost:4000` |

---

## 8. Key Architectural Decisions

| Decision | Rationale |
|---|---|
| **JWT + HttpOnly refresh cookie** | Access tokens in memory (XSS resistant); refresh token in HttpOnly cookie (CSRF resistant with SameSite=Strict) |
| **No ORM (raw pg queries)** | Full SQL control, no N+1 surprises, easy to optimise hot paths |
| **Gamification in a single DB transaction** | XP, streak, token mint, and badge evaluation all commit or roll back atomically |
| **WebSocket on same port as HTTP** | Simplifies deployment — no extra port/ingress rule needed |
| **Partial-credit quiz scoring** | Fairer for multi-select questions; penalises random guessing |
| **Weekly leaderboard computed live** | Simpler for development; for production, materialise on a cron job |
| **Prerequisite tree client-side** | DAG rendering with SVG arrows; no server graph computation needed |
