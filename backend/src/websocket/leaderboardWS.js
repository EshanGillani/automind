/**
 * WebSocket server for real-time leaderboard updates
 *
 * Architecture:
 *   - Mounted on the same HTTP server as Express (no extra port).
 *   - Uses the `ws` library (lightweight, no socket.io overhead).
 *   - Broadcasts a leaderboard snapshot to all connected clients every 30 s.
 *   - Clients authenticate by sending { type: "auth", token: "<JWT>" } as the
 *     first message after connection.
 *
 * Message protocol (server → client):
 *   { type: "leaderboard_update", board: "global"|"weekly", data: [...] }
 *   { type: "badge_unlock", badge: {...} }    (targeted, pushed after grading)
 *   { type: "xp_update", xp: number }
 */
const WebSocket = require("ws");
const jwt       = require("jsonwebtoken");
const leaderboardService = require("../services/leaderboardService");

// Map<userId, Set<WebSocket>>
const clientMap = new Map();

function setup(server) {
  const wss = new WebSocket.Server({ server, path: "/ws" });

  wss.on("connection", (ws) => {
    ws.isAlive = true;
    ws.userId  = null;

    ws.on("pong", () => { ws.isAlive = true; });

    ws.on("message", (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch { return; }

      if (msg.type === "auth" && msg.token) {
        try {
          const payload = jwt.verify(msg.token, process.env.JWT_SECRET);
          ws.userId = payload.sub;
          if (!clientMap.has(ws.userId)) clientMap.set(ws.userId, new Set());
          clientMap.get(ws.userId).add(ws);
          ws.send(JSON.stringify({ type: "auth_ok" }));
        } catch {
          ws.send(JSON.stringify({ type: "auth_error", error: "Invalid token" }));
          ws.close();
        }
      }
    });

    ws.on("close", () => {
      if (ws.userId) {
        const set = clientMap.get(ws.userId);
        if (set) { set.delete(ws); if (!set.size) clientMap.delete(ws.userId); }
      }
    });
  });

  // ── Heartbeat: detect dead connections every 30 s ─────────────────────────
  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (!ws.isAlive) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30_000);

  wss.on("close", () => clearInterval(heartbeat));

  // ── Broadcast leaderboard snapshots every 30 s ────────────────────────────
  setInterval(async () => {
    if (!wss.clients.size) return;
    try {
      const [globalData, weeklyData] = await Promise.all([
        leaderboardService.getGlobal({ limit: 20 }),
        leaderboardService.getWeekly({ limit: 20 }),
      ]);

      const globalMsg = JSON.stringify({ type: "leaderboard_update", board: "global",  data: globalData });
      const weeklyMsg = JSON.stringify({ type: "leaderboard_update", board: "weekly",  data: weeklyData });

      wss.clients.forEach((ws) => {
        if (ws.readyState === WebSocket.OPEN && ws.userId) {
          ws.send(globalMsg);
          ws.send(weeklyMsg);
        }
      });
    } catch (err) {
      console.error("[WS] Leaderboard broadcast error:", err.message);
    }
  }, 30_000);

  return wss;
}

/**
 * Push a targeted message to a specific user's connected sessions.
 * Used by gamificationService to notify of badge unlocks, XP updates, etc.
 */
function pushToUser(userId, message) {
  const sockets = clientMap.get(userId);
  if (!sockets) return;
  const payload = JSON.stringify(message);
  sockets.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(payload);
  });
}

module.exports = { setup, pushToUser };
