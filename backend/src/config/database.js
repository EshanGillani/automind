/**
 * PostgreSQL connection pool
 * Using the `pg` library directly (no ORM) for full SQL control and
 * minimal overhead. The pool is shared across all modules.
 */
const { Pool } = require("pg");

const isProduction = process.env.NODE_ENV === "production";

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://avlearn:avlearn_secret@localhost:5432/avlearn_db",
  // Supabase (and most managed PG hosts) require SSL in production.
  // rejectUnauthorized:false accepts the self-signed CA used by Supabase.
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  max: 10,           // Supabase free tier allows ~60 connections; keep headroom
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

/**
 * Convenience wrapper: run a parameterised query from anywhere in the app.
 * Usage: const { rows } = await query("SELECT * FROM users WHERE id=$1", [id])
 */
const query = (text, params) => pool.query(text, params);

/**
 * Acquire a client for multi-statement transactions.
 * Remember to call client.release() in a finally block.
 */
const getClient = () => pool.connect();

module.exports = { pool, query, getClient };
