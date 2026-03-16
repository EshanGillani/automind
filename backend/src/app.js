/**
 * Express application factory
 * Separated from server.js so it can be imported in tests without binding a port.
 */
const express     = require("express");
const helmet      = require("helmet");
const cors        = require("cors");
const rateLimit   = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const authRouter          = require("./routes/auth");
const lessonsRouter       = require("./routes/lessons");
const quizRouter          = require("./routes/quiz");
const gamificationRouter  = require("./routes/gamification");
const tokensRouter        = require("./routes/tokens");
const leaderboardRouter   = require("./routes/leaderboard");
const { errorHandler }    = require("./middleware/errorHandler");

const app = express();

// ── Security middleware ───────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Stricter limit on auth endpoints to slow brute-force attempts
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const apiLimiter  = rateLimit({ windowMs: 60 * 1000,       max: 200 });
app.use("/api/auth", authLimiter);
app.use("/api",      apiLimiter);

// ── Parsers ───────────────────────────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok", ts: new Date() }));

// ── API routes ────────────────────────────────────────────────────────────────
app.use("/api/auth",          authRouter);
app.use("/api/lessons",       lessonsRouter);
app.use("/api/quiz",          quizRouter);
app.use("/api/gamification",  gamificationRouter);
app.use("/api/tokens",        tokensRouter);
app.use("/api/leaderboard",   leaderboardRouter);

// ── 404 catch-all ─────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
