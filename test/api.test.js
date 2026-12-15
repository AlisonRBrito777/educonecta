process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://educonecta:educonecta@localhost:5432/educonecta_test';
process.env.JWT_SECRET = 'test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert');

if (!/test/.test(process.env.DATABASE_URL)) throw new Error('Os testes limpam o banco: use um banco com "test" no nome.');

const app = require('../src/app');
const { pool, query } = require('../src/db');
const { migrate } = require('../src/migrate');
const { bootstrap } = require('../src/bootstrap');

let server, base;
before(async () => {
  await migrate();
  await query('TRUNCATE enrollments, reviews, sessions, subjects, users RESTART IDENTITY CASCADE');
  await bootstrap();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});
after(async () => { server.close(); await pool.end(); });

const call = async (method, path, body, token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
};
const register = async (name, email, role) =>
  (await call('POST', '/auth/register', { name, email, password: '123456', role })).body;
const future = '2099-01-01T14:00:00Z';

test('fluxo completo: cadastro, aula, inscrição, avaliação e estatísticas', async () => {
  const tutor = await register('Ana Voluntária', 'ana@t.com', 'voluntario');
  const aluno = await register('Joao Aluno', 'joao@t.com', 'aluno');
  assert.ok(tutor.token && aluno.token);

  assert.strictEqual((await call('POST', '/auth/register', { name: 'X', email: 'ANA@t.com', password: '123456', role: 'aluno' })).status, 400);
  assert.strictEqual((await call('POST', '/auth/register', { name: 'Ana Dois', email: 'ANA@t.com', password: '123456', role: 'aluno' })).status, 409, 'e-mail é case-insensitive');
  assert.strictEqual((await call('POST', '/auth/register', { name: 'Hacker', email: 'h@t.com', password: '123456', role: 'admin' })).status, 400);
  assert.strictEqual((await call('POST', '/auth/login', { email: 'ana@t.com', password: 'errada' })).status, 401);

  const payload = { subject_id: 1, title: 'Frações', starts_at: future, mode: 'online', capacity: 1 };
  assert.strictEqual((await call('POST', '/sessions', payload, aluno.token)).status, 403);
  assert.strictEqual((await call('POST', '/sessions', { ...payload, mode: 'presencial' }, tutor.token)).status, 400);

  const s = await call('POST', '/sessions', payload, tutor.token);
  assert.strictEqual(s.status, 201);
  const id = s.body.id;
  assert.strictEqual(s.body.subject, 'Matemática');

  assert.strictEqual((await call('POST', `/sessions/${id}/enroll`, null, aluno.token)).status, 201);
  assert.strictEqual((await call('POST', `/sessions/${id}/enroll`, null, aluno.token)).status, 409);

  assert.strictEqual((await call('POST', `/sessions/${id}/reviews`, { rating: 5 }, aluno.token)).status, 409);
  assert.strictEqual((await call('PUT', `/sessions/${id}`, { status: 'concluida' }, tutor.token)).status, 200);
  assert.strictEqual((await call('POST', `/sessions/${id}/reviews`, { rating: 5, comment: 'Ótima' }, aluno.token)).status, 201);
  assert.strictEqual((await call('POST', `/sessions/${id}/reviews`, { rating: 4 }, aluno.token)).status, 409);

  const list = await call('GET', '/sessions?mode=online&subject_id=1&q=fra');
  assert.strictEqual(list.body.total, 1);
  assert.strictEqual(list.body.data[0].avg_rating, 5);
  assert.strictEqual(list.body.data[0].enrolled, 1);

  const stats = await call('GET', '/stats');
  assert.strictEqual(stats.body.aulas_concluidas, 1);
  assert.strictEqual(stats.body.alunos, 1);
  assert.strictEqual(stats.body.media_avaliacoes, 5);
});

test('lotação: inscrições simultâneas nunca excedem a capacidade', async () => {
  const tutor = await register('Carlos', 'carlos@t.com', 'voluntario');
  const students = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => register(`Aluno ${n}`, `a${n}@t.com`, 'aluno')));
  const s = await call('POST', '/sessions', { subject_id: 2, title: 'Aula concorrida', starts_at: future, mode: 'online', capacity: 2 }, tutor.token);
  const results = await Promise.all(students.map((st) => call('POST', `/sessions/${s.body.id}/enroll`, null, st.token)));
  assert.strictEqual(results.filter((r) => r.status === 201).length, 2);
  assert.strictEqual(results.filter((r) => r.status === 409).length, 4);
  assert.strictEqual((await call('GET', `/sessions/${s.body.id}`)).body.enrolled, 2);
});

test('permissões, validações e rotas utilitárias', async () => {
  assert.strictEqual((await call('GET', '/users/me')).status, 401);
  assert.strictEqual((await call('GET', '/sessions/9999')).status, 404);
  assert.strictEqual((await call('GET', '/sessions/abc')).status, 404);
  assert.strictEqual((await call('GET', '/sessions/99999999999999')).status, 404);
  assert.strictEqual((await call('GET', '/sessions?limit=abc')).status, 400);
  assert.strictEqual((await call('GET', '/health')).body.status, 'ok');
  assert.strictEqual((await fetch(base + '/docs/')).status, 200);

  const admin = (await call('POST', '/auth/login', { email: 'admin@educonecta.org', password: 'admin123' })).body;
  assert.strictEqual(admin.user.role, 'admin');
  const created = await call('POST', '/subjects', { name: 'Física' }, admin.token);
  assert.strictEqual(created.status, 201);
  assert.strictEqual((await call('POST', '/subjects', { name: 'Física' }, admin.token)).status, 409);
  assert.strictEqual((await call('DELETE', `/subjects/${created.body.id}`, null, admin.token)).status, 204);
  assert.strictEqual((await call('DELETE', '/subjects/1', null, admin.token)).status, 409, 'disciplina em uso');

  const aluno = await register('Sem Permissão', 'sp@t.com', 'aluno');
  assert.strictEqual((await call('POST', '/subjects', { name: 'Arte' }, aluno.token)).status, 403);
});
