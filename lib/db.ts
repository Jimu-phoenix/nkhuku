import { createClient, type Client } from "@libsql/client";

let ready: Promise<Client> | null = null;

async function connect() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url && process.env.VERCEL) {
    throw new Error("TURSO_DATABASE_URL is not set. A local file would lose data on Vercel.");
  }
  const client = createClient({
    url: url || "file:local.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK (type IN ('cost','sale')),
        description TEXT NOT NULL,
        amount INTEGER NOT NULL,        -- tambala (1/100 kwacha)
        quantity INTEGER,               -- chickens, sales only
        unit_price INTEGER,             -- price at the time of the sale
        user_name TEXT NOT NULL,
        user_email TEXT NOT NULL,
        created_at TEXT NOT NULL,       -- UTC ISO, shown in Malawi time
        deleted_at TEXT,
        deleted_by TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value INTEGER NOT NULL)`,
    ],
    "write"
  );
  return client;
}

export function db() {
  ready ??= connect().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
