/**
 * Dump every table in the public schema to JSON files, over a direct Postgres connection.
 * Works while the Supabase API gateway is restricted (2026-11-02 storage-quota block):
 * the pooler still accepts logins, only REST/Storage are refused.
 *
 *   DB_PASSWORD='<database password>' node scripts/export-db.js [outDir]
 *
 * DB_PASSWORD is the database password (Project Settings -> Database), NOT the service key.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import pg from 'pg';

const password = process.env.DB_PASSWORD;
if (!password) { console.error('Set DB_PASSWORD'); process.exit(1); }
const out = process.argv[2] || path.join(os.homedir(), 'Downloads', `instafin-db-export-${new Date().toISOString().slice(0, 10)}`);
fs.mkdirSync(out, { recursive: true });

const db = new pg.Client({
  host: 'aws-1-ap-south-1.pooler.supabase.com', port: 5432, database: 'postgres',
  user: 'postgres.sknevfqnfmwjbimdzpjf', password, ssl: { rejectUnauthorized: false },
});
await db.connect();
const { rows: tables } = await db.query(
  "select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1");
let total = 0;
for (const { table_name: t } of tables) {
  const { rows } = await db.query(`select * from public."${t}"`);
  fs.writeFileSync(path.join(out, `${t}.json`), JSON.stringify(rows, null, 1));
  console.log(`${t}: ${rows.length}`);
  total += rows.length;
}
await db.end();
console.log(`\n${tables.length} tables, ${total} rows -> ${out}`);
