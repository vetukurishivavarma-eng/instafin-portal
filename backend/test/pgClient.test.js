import { describe, it, expect } from 'vitest';
import { createPgClient } from '../src/lib/pgClient.js';

const db = createPgClient('postgresql://x@localhost/none'); // never connects: select build() needs no DB

describe('pgClient select SQL', () => {
  it('builds filters, or-string, embed, order and range like PostgREST', async () => {
    const q = db.from('leads').select('*, leads:lead_id(customer_name, mobile)')
      .eq('status', 'Open').in('id', ['a', 'b']).not('deadline', 'is', null)
      .or('customer_name.ilike.%ra%,mobile.ilike.%98%').order('created_at', { ascending: false }).range(20, 29);
    const sql = await q.build();
    expect(sql).toBe('SELECT t.*, (SELECT json_build_object(\'customer_name\', r."customer_name", \'mobile\', r."mobile") FROM "leads" r WHERE r.id = t."lead_id") AS "leads" '
      + 'FROM "leads" t WHERE "status" = $1 AND "id"::text = ANY($2::text[]) AND NOT ("deadline" IS NULL) '
      + 'AND ("customer_name" ILIKE $3 OR "mobile" ILIKE $4) ORDER BY t."created_at" DESC LIMIT 10 OFFSET 20');
    expect(q.params).toEqual(['Open', ['a', 'b'], '%ra%', '%98%']);
  });
  it('refuses identifiers it cannot quote safely', () => {
    expect(() => db.from('leads').eq('x; drop table users', 1)).toThrow(/unsupported identifier/);
  });
});
