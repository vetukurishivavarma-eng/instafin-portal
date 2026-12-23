import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const { store } = vi.hoisted(() => ({ store: { users: [], access_requests: [] } }));
vi.mock('../src/lib/supabase.js', () => ({
  supabase: { from(table) {
    const filters = [];
    let cols = '*', update;
    const rows = () => store[table].filter(row => filters.every(([k,v]) => row[k] === v));
    const project = row => cols === '*' ? { ...row } : Object.fromEntries(cols.split(',').map(k => [k.trim(), row[k.trim()]]));
    const q = {
      select(v = '*') { cols = v; return q; },
      eq(k,v) { filters.push([k,v]); return q; },
      order() { return q; },
      update(value) { update = value; return q; },
      async single() { const found=rows(); return { data: found.length === 1 ? project(found[0]) : null, error: null }; },
      then(resolve) { const found=rows(); if (update) found.forEach(row => Object.assign(row,update)); resolve({data:found.map(project),error:null}); }
    };
    return q;
  } }
}));
vi.mock('../src/services/email.service.js', () => ({
  sendApprovalEmail: vi.fn(), sendRejectionEmail: vi.fn(), testEmailConnection: vi.fn()
}));
vi.mock('../src/services/whatsapp.service.js', () => ({ sendApprovalWhatsApp: vi.fn(), sendRejectionWhatsApp: vi.fn() }));
import router from '../src/routes/auth.js';

const app = express();
app.use(express.json());
app.use('/api/auth', router);
const server = app.listen(0, '127.0.0.1');
const token = role => jwt.sign({ id: 'test-admin', role, email: 'admin@example.test' }, process.env.JWT_SECRET || 'instafin-dev-secret-2024');
async function call(path, { method='GET', role, body }={}) {
  if (!server.listening) await new Promise(resolve => server.once('listening',resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth${path}`, {
    method, headers: { 'Content-Type': 'application/json', ...(role ? { Authorization: 'Bearer '+token(role) } : {}) },
    ...(body ? {body:JSON.stringify(body)} : {})
  });
  return { status: response.status, data: await response.json() };
}
beforeEach(async () => {
  store.users = [{ id:'executive-1',name:'Synthetic Executive',email:'test@example.test',role:'executive',password:await bcrypt.hash('original-test-pass',4) }];
  store.access_requests = [
    { id:'reset-1',name:'Synthetic Executive',email:'test@example.test',status:'pending',request_type:'forgot_password',new_password:null },
    { id:'historical-1',name:'Synthetic Executive',email:'test@example.test',status:'approved',request_type:'forgot_password',new_password:'legacy-fictional-secret',password:'fictional-hash' },
  ];
});
afterAll(() => new Promise(resolve => server.close(resolve)));

describe('password reset compatibility and secret handling', () => {
  it('keeps normal login, accepts the existing reset contract, and never stores or echoes the new password', async () => {
    expect((await call('/login',{method:'POST',body:{email:'test@example.test',password:'original-test-pass'}})).status).toBe(200);
    const p = 'new-fictional-secret';
    const result = await call('/approve-forgot-password/reset-1',{method:'PUT',role:'admin',body:{newPassword:p}});
    expect(result.status).toBe(200);
    expect(JSON.stringify(result.data)).not.toContain(p);
    expect(result.data.message).toContain('Password has been reset');
    expect(store.access_requests[0]).toMatchObject({status:'approved',new_password:null});
    expect(store.users[0].password).not.toBe(p);
    expect(await bcrypt.compare(p,store.users[0].password)).toBe(true);
    expect((await call('/login',{method:'POST',body:{email:'test@example.test',password:p}})).status).toBe(200);
    expect((await call('/login',{method:'POST',body:{email:'test@example.test',password:'original-test-pass'}})).status).toBe(401);
  });
  it('keeps request metadata but excludes password fields, including historical copies', async () => {
    for (const path of ['/pending-requests','/all-requests']) {
      const result = await call(path,{role:'admin'});
      expect(result.status).toBe(200);
      expect(result.data[0]).toMatchObject({id:'reset-1',name:'Synthetic Executive',status:'pending',request_type:'forgot_password'});
      for (const row of result.data) {
        expect(row).not.toHaveProperty('new_password');
        expect(row).not.toHaveProperty('password');
      }
    }
  });
  it('requires admin authorization and rejects a second approval', async () => {
    const body={newPassword:'fictional-pass'};
    expect((await call('/approve-forgot-password/reset-1',{method:'PUT',role:'executive',body})).status).toBe(403);
    expect((await call('/approve-forgot-password/reset-1',{method:'PUT',body})).status).toBe(401);
    expect((await call('/approve-forgot-password/historical-1',{method:'PUT',role:'admin',body})).status).toBe(400);
    expect(store.access_requests[0].status).toBe('pending');
  });
});
