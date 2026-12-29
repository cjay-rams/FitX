import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createAuthHandler } from '../api/auth.js';

test('register, login, session, logout and rate limits with simulated database', async () => {
  const users = new Map(), sessions = new Map(), limits = new Map();
  const db = { async execute(sql, args) {
    if (sql.startsWith('INSERT INTO fitx_auth_limits')) { limits.set(args[0], (limits.get(args[0]) || 0)+1); return [{}]; }
    if (sql.startsWith('SELECT attempts')) return [[{ attempts: limits.get(args[0]) }]];
    if (sql.startsWith('INSERT INTO fitx_users')) {
      if (users.has(args[1])) throw Object.assign(new Error(), { code: 'ER_DUP_ENTRY' });
      users.set(args[1], {id: 1, full_name: args[0], email: args[1], password_hash: args[2], role:'member',status:'active'});
      return [{ insertId:1 }];
    }
    if (sql.startsWith('SELECT id, full_name')) return [[users.get(args[0])].filter(Boolean)];
    if (sql.startsWith('INSERT INTO fitx_sessions')) { sessions.set(args[0],args[1]); return [{}]; }
    if (sql.startsWith('DELETE FROM fitx_sessions')) { sessions.delete(args[0]); return [{}]; }
    if (sql.startsWith('UPDATE fitx_users')) return [{}];
    if (sql.startsWith('SELECT u.id')) return [sessions.has(args[0]) ? [...users.values()].filter(u=>u.id===sessions.get(args[0])&&u.status==='active') : []];
    throw Error('unexpected query');
  }};
  const server = createServer(createAuthHandler(()=>db));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/auth?action=';
    async function request(action, body, cookie, headers={}) {
      const res=await fetch(url+action,{
        method:action==='me'?'GET':'POST',
        headers:{...((action==='me')?{}:{'Content-Type':'application/json'}),...(cookie?{cookie}:{}),...headers},
        ...(action==='me'?{}:{body:JSON.stringify(body||{})})
      });
      return {status:res.status, data:await res.json(), cookie:res.headers.get('set-cookie')};
    }
    const input={full_name:'Demo Member',email:'Member@Example.test',password:'example test passphrase',role:'admin'};
    assert.equal((await request('register',{...input,password:'short'})).status,400);
    assert.equal((await request('register',input)).status,201);
    assert.equal(users.get('member@example.test').role,'member');
    assert.notEqual(users.get('member@example.test').password_hash,input.password);
    assert.equal((await request('register',input)).status,409);
    assert.equal((await request('login',{...input,password:'wrong password'})).status,401);
    assert.equal((await request('me')).status,401);
    const login=await request('login',input);
    assert.equal(login.status,200);
    assert.match(login.cookie,/HttpOnly; SameSite=Strict/);
    assert.ok(!('password_hash' in login.data.user));
    const cookie=login.cookie.split(';')[0];
    assert.equal((await request('me',null,cookie)).data.user.role,'member');
    assert.equal((await request('logout',{},cookie,{origin:'https://other.example'})).status,403);
    assert.equal((await request('logout',{},cookie)).status,200);
    assert.equal((await request('me',null,cookie)).status,401);
    for(let i=0;i<12;i++) { const r=await request('login',{...input,password:'wrong password'}); if(r.status===429)return; }
    assert.fail('expected rate limit');
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
