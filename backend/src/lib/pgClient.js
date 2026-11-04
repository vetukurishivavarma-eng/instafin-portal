/**
 * Plain-Postgres stand-in for the slice of supabase-js this backend uses
 * (`supabase.from(table)...`), so the app runs on any Postgres (Neon) without rewriting
 * ~280 queries. Used when DATABASE_URL is set -- see ./supabase.js.
 *
 * Covers: select (columns, `*`, one many-to-one embed `alias:fk_col(cols)`, count/head),
 * insert / update / upsert / delete (+ .select() returning), eq neq gt gte lt lte like ilike
 * in is not or match, order, limit, range, single, maybeSingle.
 * ponytail: anything else throws "unsupported" loudly rather than guessing -- add it here.
 */
import pg from 'pg';

// Match PostgREST's JSON: numbers as numbers, timestamps as ISO strings, not Date objects.
pg.types.setTypeParser(1700, (v) => parseFloat(v)); // numeric
pg.types.setTypeParser(20, (v) => parseInt(v, 10)); // int8 (count)
const iso = (v) => v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00');
pg.types.setTypeParser(1184, iso); // timestamptz
pg.types.setTypeParser(1114, (v) => v.replace(' ', 'T')); // timestamp
pg.types.setTypeParser(1082, (v) => v); // date

const IDENT = /^[a-z_][a-z0-9_]*$/i;
const id = (s) => {
  const t = String(s).trim();
  if (!IDENT.test(t)) throw new Error(`unsupported identifier: ${s}`);
  return `"${t}"`;
};
const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'LIKE', ilike: 'ILIKE' };

/** Split on commas that aren't inside parentheses. */
function splitTop(s) {
  const out = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

class Query {
  constructor(db, table) {
    this.db = db; this.table = table;
    this.op = 'select'; this.cols = '*'; this.where = []; this.params = [];
    this.orders = []; this.lim = null; this.off = null; this.one = null; this.returning = null;
  }

  // ---- verbs
  select(cols = '*', opts = {}) {
    if (this.op === 'select') { this.cols = cols; this.count = opts.count; this.head = opts.head; }
    else this.returning = cols;
    return this;
  }
  insert(rows) { this.op = 'insert'; this.rows = [].concat(rows); return this; }
  upsert(rows, opts = {}) { this.op = 'upsert'; this.rows = [].concat(rows); this.conflict = opts.onConflict || 'id'; this.ignore = opts.ignoreDuplicates; return this; }
  update(values) { this.op = 'update'; this.values = values; return this; }
  delete() { this.op = 'delete'; return this; }
  rpc() { throw new Error('rpc unsupported'); }

  // ---- filters
  p(v) { this.params.push(v); return `$${this.params.length}`; }
  cond(col, op, val) {
    if (op === 'is') {
      const v = val === null || val === 'null' ? 'NULL' : val === true || val === 'true' ? 'TRUE' : val === false || val === 'false' ? 'FALSE' : null;
      if (!v) throw new Error(`unsupported is value: ${val}`);
      return `${id(col)} IS ${v}`;
    }
    if (op === 'in') return `${id(col)}::text = ANY(${this.p(val.map(String))}::text[])`; // uuid ids arrive as strings
    if (!OPS[op]) throw new Error(`unsupported operator: ${op}`);
    // PostgREST also takes * as the like wildcard
    const v = op === 'like' || op === 'ilike' ? String(val).replace(/\*/g, '%') : val;
    return `${id(col)} ${OPS[op]} ${this.p(v)}`;
  }
  eq(c, v) { this.where.push(this.cond(c, 'eq', v)); return this; }
  neq(c, v) { this.where.push(this.cond(c, 'neq', v)); return this; }
  gt(c, v) { this.where.push(this.cond(c, 'gt', v)); return this; }
  gte(c, v) { this.where.push(this.cond(c, 'gte', v)); return this; }
  lt(c, v) { this.where.push(this.cond(c, 'lt', v)); return this; }
  lte(c, v) { this.where.push(this.cond(c, 'lte', v)); return this; }
  like(c, v) { this.where.push(this.cond(c, 'like', v)); return this; }
  ilike(c, v) { this.where.push(this.cond(c, 'ilike', v)); return this; }
  is(c, v) { this.where.push(this.cond(c, 'is', v)); return this; }
  in(c, v) { this.where.push(this.cond(c, 'in', v)); return this; }
  not(c, op, v) { this.where.push(`NOT (${this.cond(c, op, v)})`); return this; }
  match(obj) { for (const [c, v] of Object.entries(obj)) this.eq(c, v); return this; }
  /** PostgREST or-string: "a.eq.1,b.ilike.%x%" */
  or(expr) {
    const parts = splitTop(expr).map((part) => {
      const m = part.match(/^([a-z_][a-z0-9_]*)\.([a-z]+)\.(.*)$/i);
      if (!m) throw new Error(`unsupported or(): ${part}`);
      return this.cond(m[1], m[2], m[3]);
    });
    this.where.push(`(${parts.join(' OR ')})`);
    return this;
  }

  // ---- modifiers
  order(col, opts = {}) { this.orders.push(`${id(col)} ${opts.ascending === false ? 'DESC' : 'ASC'}`); return this; }
  limit(n) { this.lim = n; return this; }
  range(a, b) { this.off = a; this.lim = b - a + 1; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }

  // ---- building
  columns(spec) {
    return splitTop(spec).map((c) => {
      if (c === '*') return 't.*';
      // ponytail: embed only as many-to-one "alias:fk_col(cols)", joined to alias.id
      const m = c.match(/^([a-z_]\w*):([a-z_]\w*)\((.*)\)$/i);
      if (m) {
        const [, alias, fk, inner] = m;
        const fields = splitTop(inner).map((f) => `'${f}', r.${id(f)}`).join(', ');
        return `(SELECT json_build_object(${fields}) FROM ${id(alias)} r WHERE r.id = t.${id(fk)}) AS ${id(alias)}`;
      }
      return `t.${id(c)}`;
    }).join(', ');
  }
  async jsonCols() {
    const cache = (this.db.jsonCols ??= new Map());
    if (!cache.has(this.table)) {
      const { rows } = await this.db.pool.query(
        "select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 and data_type in ('json','jsonb')", [this.table]);
      cache.set(this.table, new Set(rows.map((r) => r.column_name)));
    }
    return cache.get(this.table);
  }
  val(v, json) { return json && v !== null && v !== undefined ? JSON.stringify(v) : v; }
  whereSql() { return this.where.length ? ` WHERE ${this.where.join(' AND ')}` : ''; }
  ret() { return this.returning != null ? ` RETURNING ${this.returning === '*' || this.returning === '' ? '*' : splitTop(this.returning).map(id).join(', ')}` : ''; }

  async build() {
    const T = `${id(this.table)}`;
    if (this.op === 'select') {
      let sql = `SELECT ${this.columns(this.cols)} FROM ${T} t${this.whereSql()}`;
      if (this.orders.length) sql += ` ORDER BY ${this.orders.map((o) => `t.${o}`).join(', ')}`;
      if (this.lim != null) sql += ` LIMIT ${Number(this.lim)}`;
      if (this.off != null) sql += ` OFFSET ${Number(this.off)}`;
      return sql;
    }
    if (this.op === 'delete') return `DELETE FROM ${T}${this.whereSql()}${this.ret()}`;
    const json = await this.jsonCols();
    if (this.op === 'update') {
      const entries = Object.entries(this.values).filter(([, v]) => v !== undefined);
      // filter params were numbered first; append the SET values after them
      const set = entries.map(([c, v]) => `${id(c)} = ${this.p(this.val(v, json.has(c)))}`).join(', ');
      return `UPDATE ${T} SET ${set}${this.whereSql()}${this.ret()}`;
    }
    // insert / upsert
    const keys = [...new Set(this.rows.flatMap((r) => Object.keys(r).filter((k) => r[k] !== undefined)))];
    const values = this.rows.map((r) => `(${keys.map((k) => (r[k] === undefined ? 'DEFAULT' : this.p(this.val(r[k], json.has(k))))).join(', ')})`);
    let sql = `INSERT INTO ${T} (${keys.map(id).join(', ')}) VALUES ${values.join(', ')}`;
    if (this.op === 'upsert') {
      const conflict = this.conflict.split(',').map(id);
      const set = keys.filter((k) => !conflict.includes(id(k))).map((k) => `${id(k)} = EXCLUDED.${id(k)}`);
      sql += ` ON CONFLICT (${conflict.join(', ')}) ${this.ignore || !set.length ? 'DO NOTHING' : `DO UPDATE SET ${set.join(', ')}`}`;
    }
    return sql + this.ret();
  }

  async run() {
    try {
      let count = null;
      if (this.op === 'select' && this.count) {
        const { rows } = await this.db.pool.query(`SELECT count(*) AS n FROM ${id(this.table)} t${this.whereSql()}`, this.params);
        count = rows[0].n;
        if (this.head) return { data: null, error: null, count, status: 200 };
      }
      const { rows } = await this.db.pool.query(await this.build(), this.params);
      const hasRows = this.op === 'select' || this.returning != null;
      let data = hasRows ? rows : null;
      if (this.one && hasRows) {
        if (rows.length === 1) data = rows[0];
        else if (rows.length === 0 && this.one === 'maybe') data = null;
        else return { data: null, count, status: 406, error: { code: 'PGRST116', message: `JSON object requested, multiple (or no) rows returned (${rows.length})` } };
      }
      return { data, error: null, count, status: 200 };
    } catch (err) {
      // 42703 = undefined column, which PostgREST reports as PGRST204
      const code = err.code === '42703' ? 'PGRST204' : err.code;
      return { data: null, count: null, status: 400, error: { code, message: err.message, details: err.detail ?? null, hint: err.hint ?? null } };
    }
  }

  then(resolve, reject) { return this.run().then(resolve, reject); }
}

export function createPgClient(connectionString) {
  const db = { pool: new pg.Pool({ connectionString, max: 5, ssl: { rejectUnauthorized: false } }) };
  db.pool.on('error', (e) => console.error('[db] idle client error', e.message)); // Neon drops idle conns
  return {
    from: (table) => new Query(db, table),
    rpc: async (fn) => ({ data: null, error: { message: `rpc ${fn} not supported on plain Postgres` } }),
    pool: db.pool,
  };
}
