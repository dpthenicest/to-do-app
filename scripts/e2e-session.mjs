// E2E helper: creates temporary users/lists/items (or removes them) and prints
// a signed session JWT for the owner user so curl can drive signed-in routes.
// Usage: node scripts/e2e-session.mjs setup|teardown
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

const OWN = "__e2e_owner__";
const OTHER = "__e2e_other__";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const secret = new TextEncoder().encode(process.env.JWT_SECRET);

async function upsertUser(username) {
  const hash = await bcrypt.hash("e2e-password", 10);
  const res = await pool.query(
    `INSERT INTO users (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [username, hash],
  );
  return res.rows[0].id;
}

async function listIdFor(userId) {
  const res = await pool.query(
    "SELECT id FROM lists WHERE user_id = $1 ORDER BY id LIMIT 1",
    [userId],
  );
  return res.rows[0]?.id ?? null;
}

const cmd = process.argv[2];

try {
  if (cmd === "setup") {
    const ownerId = await upsertUser(OWN);
    const otherId = await upsertUser(OTHER);

    let listId = await listIdFor(ownerId);
    if (!listId) {
      listId = (
        await pool.query(
          "INSERT INTO lists (user_id, name) VALUES ($1, 'E2E List') RETURNING id",
          [ownerId],
        )
      ).rows[0].id;
      await pool.query(
        "INSERT INTO items (list_id, text, done) VALUES ($1, 'e2e open item', FALSE), ($1, 'e2e done item', TRUE)",
        [listId],
      );
    }

    let otherListId = await listIdFor(otherId);
    if (!otherListId) {
      otherListId = (
        await pool.query(
          "INSERT INTO lists (user_id, name) VALUES ($1, 'Other User List') RETURNING id",
          [otherId],
        )
      ).rows[0].id;
    }

    const token = await new SignJWT({ sub: String(ownerId) })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(secret);

    console.log(JSON.stringify({ token, listId, otherListId }));
  } else if (cmd === "teardown") {
    await pool.query("DELETE FROM users WHERE username IN ($1, $2)", [OWN, OTHER]);
    console.log("cleaned up");
  } else {
    console.error("usage: e2e-session.mjs setup|teardown");
    process.exitCode = 1;
  }
} catch (err) {
  console.error("error:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
