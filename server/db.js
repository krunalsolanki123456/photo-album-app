import { neon } from '@neondatabase/serverless';

let client;
let schemaReadyPromise = null;

async function ensureSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'single' CHECK (plan IN ('free', 'trial', 'single', 'starter', 'pro', 'monthly', 'plus', 'business', 'yearly', 'unlimited')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at)`;
  await sql`
    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON password_resets(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS password_resets_expires_at_idx ON password_resets(expires_at)`;
  await sql`
    CREATE TABLE IF NOT EXISTS albums (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL DEFAULT 'Untitled Album',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'purchased')),
      share_slug TEXT UNIQUE,
      share_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS albums_user_id_idx ON albums(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS albums_share_slug_idx ON albums(share_slug)`;
  await sql`CREATE INDEX IF NOT EXISTS albums_status_idx ON albums(status)`;
  await sql`
    CREATE TABLE IF NOT EXISTS album_media (
      album_id TEXT NOT NULL,
      media_id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      data_url TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (album_id, media_id)
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS album_media_album_idx ON album_media(album_id)`;
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured. Connect a Neon database in Vercel.');
  if (!client) client = neon(url);
  if (!schemaReadyPromise) {
    schemaReadyPromise = ensureSchema(client).catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  const db = async (query, params = []) => {
    await schemaReadyPromise;
    return typeof client.query === 'function'
      ? client.query(query, params)
      : client(query, params);
  };
  return db;
}
