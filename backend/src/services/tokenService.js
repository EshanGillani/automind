/**
 * AV-Token Service
 *
 * Tokens are an in-app virtual currency, NOT crypto.
 * Operations: mint (create), burn (spend), transfer (peer-to-peer gift).
 * All mutations go through here so balance invariants are always maintained.
 */
const db = require("../config/database");

/**
 * Mint tokens for a user (called inside an existing transaction client).
 */
async function mintInTransaction(client, userId, amount, reason) {
  if (amount <= 0) throw new Error("mint amount must be positive");
  await client.query("UPDATE users SET av_tokens = av_tokens + $1 WHERE id = $2", [amount, userId]);
  await client.query(
    "INSERT INTO token_transactions (user_id, operation, amount, reason) VALUES ($1, 'mint', $2, $3)",
    [userId, amount, reason]
  );
}

/**
 * Standalone mint (creates its own transaction).
 */
async function mint(userId, amount, reason) {
  const client = await db.getClient();
  try {
    await client.query("BEGIN");
    await mintInTransaction(client, userId, amount, reason);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Burn tokens (user spends them for cosmetics, etc.)
 */
async function burn(userId, amount, reason) {
  if (amount <= 0) throw new Error("burn amount must be positive");
  const client = await db.getClient();
  try {
    await client.query("BEGIN");
    const { rows: [user] } = await client.query(
      "SELECT av_tokens FROM users WHERE id=$1 FOR UPDATE",
      [userId]
    );
    if (!user || user.av_tokens < amount) {
      throw Object.assign(new Error("Insufficient AV-Tokens"), { status: 400 });
    }
    await client.query("UPDATE users SET av_tokens = av_tokens - $1 WHERE id=$2", [amount, userId]);
    await client.query(
      "INSERT INTO token_transactions (user_id, operation, amount, reason) VALUES ($1, 'burn', $2, $3)",
      [userId, amount, reason]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Transfer tokens between users.
 */
async function transfer(fromUserId, toUserId, amount, reason) {
  if (amount <= 0) throw new Error("transfer amount must be positive");
  if (fromUserId === toUserId) throw Object.assign(new Error("Cannot transfer to self"), { status: 400 });
  const client = await db.getClient();
  try {
    await client.query("BEGIN");
    const { rows: [sender] } = await client.query(
      "SELECT av_tokens FROM users WHERE id=$1 FOR UPDATE",
      [fromUserId]
    );
    if (!sender || sender.av_tokens < amount) {
      throw Object.assign(new Error("Insufficient AV-Tokens"), { status: 400 });
    }
    await client.query("UPDATE users SET av_tokens = av_tokens - $1 WHERE id=$2", [amount, fromUserId]);
    await client.query("UPDATE users SET av_tokens = av_tokens + $1 WHERE id=$2", [amount, toUserId]);
    await client.query(
      `INSERT INTO token_transactions (user_id, operation, amount, reason, related_user_id) VALUES
       ($1, 'transfer', $2, $3, $4),
       ($4, 'mint',     $2, $3, $1)`,
      [fromUserId, amount, reason ?? "peer_transfer", toUserId]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { mint, burn, transfer, mintInTransaction };
