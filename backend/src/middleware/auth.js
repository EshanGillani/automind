const jwt = require("jsonwebtoken");
const { query } = require("../config/database");

/**
 * Middleware: verify Bearer JWT and attach req.user = { id, username, email }
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Minimal DB hit: just confirm user still exists
    const { rows } = await query("SELECT id, username, email FROM users WHERE id=$1", [payload.sub]);
    if (!rows.length) return res.status(401).json({ error: "User not found" });
    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expired" });
    }
    return res.status(401).json({ error: "Invalid token" });
  }
}

module.exports = { authenticate };
