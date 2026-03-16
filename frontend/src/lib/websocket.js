/**
 * WebSocket client — connects to the leaderboard/notification socket.
 *
 * Usage:
 *   import { wsClient } from "@/lib/websocket";
 *   wsClient.on("leaderboard_update", (data) => { ... });
 *   wsClient.connect(accessToken);
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000";

class AutoMindWS {
  constructor() {
    this._ws         = null;
    this._listeners  = {};  // { eventType: [callbacks] }
    this._reconnectDelay = 3000;
    this._manualClose    = false;
  }

  connect(token) {
    if (this._ws?.readyState === WebSocket.OPEN) return;
    this._manualClose = false;

    this._ws = new WebSocket(`${WS_URL}/ws`);

    this._ws.onopen = () => {
      console.debug("[WS] Connected");
      this._ws.send(JSON.stringify({ type: "auth", token }));
    };

    this._ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        (this._listeners[msg.type] || []).forEach((cb) => cb(msg));
      } catch { /* ignore malformed messages */ }
    };

    this._ws.onclose = () => {
      if (!this._manualClose) {
        console.debug(`[WS] Disconnected, reconnecting in ${this._reconnectDelay}ms`);
        setTimeout(() => this.connect(token), this._reconnectDelay);
      }
    };

    this._ws.onerror = (err) => {
      console.error("[WS] Error:", err);
    };
  }

  disconnect() {
    this._manualClose = true;
    this._ws?.close();
    this._ws = null;
  }

  on(type, callback) {
    if (!this._listeners[type]) this._listeners[type] = [];
    this._listeners[type].push(callback);
    return () => this.off(type, callback); // returns unsubscribe fn
  }

  off(type, callback) {
    this._listeners[type] = (this._listeners[type] || []).filter((cb) => cb !== callback);
  }
}

export const wsClient = new AutoMindWS();
