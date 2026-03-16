require("dotenv").config();

// Suppress DEP0060: util._extend is used internally by some older npm packages
// (e.g. pg-pool, nock). Since we can't patch node_modules, filter it here.
const _emit = process.emit.bind(process);
process.emit = function (event, warning, ...rest) {
  if (event === "warning" && warning?.code === "DEP0060") return false;
  return _emit(event, warning, ...rest);
};

const http = require("http");
const app  = require("./app");
const { setup: setupWS } = require("./websocket/leaderboardWS");
const { pool } = require("./config/database");

const PORT = process.env.PORT || 4000;

async function start() {
  // Verify DB connectivity before accepting traffic
  try {
    await pool.query("SELECT 1");
    console.log("[DB] PostgreSQL connected");
  } catch (err) {
    console.error("[DB] Failed to connect:", err.message);
    process.exit(1);
  }

  const server = http.createServer(app);

  // Attach WebSocket server to the same HTTP server (same port, path=/ws)
  setupWS(server);
  console.log("[WS] WebSocket server attached at /ws");

  server.listen(PORT, () => {
    console.log(`[HTTP] AVLearn backend listening on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log("[SHUTDOWN] Closing server...");
    server.close(async () => {
      await pool.end();
      console.log("[SHUTDOWN] Done.");
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT",  shutdown);
}

start();
