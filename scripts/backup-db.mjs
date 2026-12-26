/**
 * Weekly database backup to this PC (owner, 2026-12-26: free Supabase plan has no backups).
 *
 * Saves every table of the public schema plus auth.users / auth.identities as JSON files in
 *   D:\Bablu\Backups\Housie Tambola King\<date>\
 * and keeps the newest 8 backups. The schema itself is in supabase/migrations (git).
 *
 * Needs a Supabase access token in the HTK_SUPABASE_TOKEN environment variable (never in git).
 *   node scripts/backup-db.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const PROJECT = 'lpquvqgguvwfmualfkkl';
const ROOT = 'D:/Bablu/Backups/Housie Tambola King';
const KEEP = 8;
const token = process.env.HTK_SUPABASE_TOKEN;
if (!token) {
  console.error('HTK_SUPABASE_TOKEN is not set');
  process.exit(1);
}

async function sql(query) {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const text = await r.text();
    if (r.ok) return JSON.parse(text);
    if (attempt >= 3) throw new Error(`${r.status} ${text.slice(0, 300)}`);
    await new Promise((res) => setTimeout(res, 3000 * attempt));
  }
}

const stamp = new Date().toISOString().slice(0, 10);
const dir = path.join(ROOT, stamp);
fs.mkdirSync(dir, { recursive: true });

const tables = await sql(
  "select table_schema s, table_name t from information_schema.tables where table_type = 'BASE TABLE' and (table_schema = 'public' or (table_schema = 'auth' and table_name in ('users','identities'))) order by 1, 2",
);
let rows = 0;
const failed = [];
for (const { s, t } of tables) {
  try {
    const out = await sql(`select coalesce(json_agg(x), '[]'::json) data from "${s}"."${t}" x`);
    const data = out[0]?.data ?? [];
    fs.writeFileSync(path.join(dir, `${s}.${t}.json`), JSON.stringify(data));
    rows += data.length;
  } catch (e) {
    failed.push(`${s}.${t}: ${e.message}`);
  }
}
fs.writeFileSync(
  path.join(dir, '_info.json'),
  JSON.stringify({ project: PROJECT, at: new Date().toISOString(), tables: tables.length, rows, failed }, null, 2),
);

// keep the newest KEEP backups
const all = fs.readdirSync(ROOT).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
for (const old of all.slice(0, Math.max(0, all.length - KEEP))) fs.rmSync(path.join(ROOT, old), { recursive: true, force: true });

console.log(`Backup ${stamp}: ${tables.length} tables, ${rows} rows${failed.length ? `, ${failed.length} failed:\n  ${failed.join('\n  ')}` : ''}`);
if (failed.length) process.exit(2);
