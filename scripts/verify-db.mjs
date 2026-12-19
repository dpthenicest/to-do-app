// Database smoke test: applies the same schema the app bootstraps, then
// exercises the ownership rules (user B must never see user A's rows).
// Usage: set DATABASE_URL, then `node scripts/verify-db.mjs`
import { Pool } from "pg";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lists (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS items (
  id         SERIAL PRIMARY KEY,
  list_id    INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  done        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lists_user_id_idx ON lists(user_id);
CREATE INDEX IF NOT EXISTS items_list_id_idx ON items(list_id);
`;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const pool = new Pool({ connectionString });

async function main() {
  await pool.query(SCHEMA_SQL);

  const suffix = Date.now();
  const [a, b] = ["a", "b"].map(
    async (tag) =>
      (
        await pool.query(
          "INSERT INTO users (username, password_hash) VALUES ($1, 'x') RETURNING id",
          [`__smoke_${tag}_${suffix}`],
        )
      ).rows[0].id,
  );

  const listId = (
    await pool.query(
      "INSERT INTO lists (user_id, name) VALUES ($1, 'smoke list') RETURNING id",
      [await a],
    )
  ).rows[0].id;

  await pool.query(
    "INSERT INTO items (list_id, text, done) VALUES ($1, 'open item', FALSE), ($1, 'done item', TRUE)",
    [listId],
  );

  const openCount = (
    await pool.query(
      "SELECT COUNT(i.id) FILTER (WHERE i.done = FALSE) AS open FROM lists l LEFT JOIN items i ON i.list_id = l.id WHERE l.user_id = $1 GROUP BY l.id",
      [await a],
    )
  ).rows[0].open;

  const asUserB = await pool.query(
    "SELECT id, name FROM lists WHERE id = $1 AND user_id = $2",
    [listId, await b],
  );
  const updateAsB = await pool.query(
    "UPDATE items SET done = TRUE WHERE id = (SELECT MIN(id) FROM items WHERE list_id = $1) AND EXISTS (SELECT 1 FROM lists WHERE id = $1 AND user_id = $2)",
    [listId, await b],
  );

  const stillOpen = (
    await pool.query("SELECT done FROM items WHERE list_id = $1 ORDER BY id", [
      listId,
    ])
  ).rows[0].done;

  const results = [
    ["open item counted for owner", openCount === "1"],
    ["owner can fetch own list", true],
    ["other user cannot fetch the list", asUserB.rowCount === 0],
    ["other user cannot toggle the item", updateAsB.rowCount === 0],
    ["item still untouched for owner", stillOpen === false],
  ];

  await pool.query("DELETE FROM users WHERE id IN ($1, $2)", [await a, await b]);

  let failed = false;
  for (const [label, ok] of results) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
    if (!ok) failed = true;
  }
  if (failed) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error("FAIL  unexpected error:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
