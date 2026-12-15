const router = require('express').Router();
const { z } = require('zod');
const { one, many, query, tx } = require('../db');
const { auth } = require('../auth');
const { HttpError, parse, parseId } = require('../http');

const BASE = `
  SELECT s.*, sub.name AS subject, u.name AS tutor_name,
         (SELECT COUNT(*) FROM enrollments e WHERE e.session_id = s.id) AS enrolled,
         (SELECT ROUND(AVG(rating),2) FROM reviews r WHERE r.session_id = s.id) AS avg_rating
  FROM sessions s
  JOIN subjects sub ON sub.id = s.subject_id
  JOIN users u ON u.id = s.tutor_id`;

const STATUS = z.enum(['aberta', 'cancelada', 'concluida']);
const sessionSchema = z.object({
  subject_id: z.number().int().positive(),
  title: z.string().trim().min(3),
  description: z.string().optional(),
  starts_at: z.string().datetime({ offset: true }),
  duration_min: z.number().int().min(15).max(240).default(60),
  capacity: z.number().int().min(1).max(100).default(10),
  mode: z.enum(['online', 'presencial']),
  location: z.string().optional(), // link da sala ou endereço
});

const getSession = async (rawId) => {
  const s = await one(`${BASE} WHERE s.id = $1`, [parseId(rawId)]);
  if (!s) throw new HttpError(404, 'Aula não encontrada');
  return s;
};
const ensureOwner = (s, user) => {
  if (s.tutor_id !== user.id && user.role !== 'admin') throw new HttpError(403, 'Apenas o voluntário responsável pode alterar a aula');
};
const ensureSubject = async (id) => {
  if (!(await one('SELECT 1 FROM subjects WHERE id = $1', [id]))) throw new HttpError(400, 'Disciplina inexistente');
};

// Listagem pública com filtros e paginação
router.get('/sessions', async (req, res) => {
  const q = parse(z.object({
    subject_id: z.coerce.number().int().optional(),
    mode: z.enum(['online', 'presencial']).optional(),
    status: STATUS.optional(),
    from: z.string().datetime({ offset: true }).optional(),
    q: z.string().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }), req.query);
  const where = []; const args = [];
  const add = (sql, val) => { args.push(val); where.push(sql.replaceAll('?', `$${args.length}`)); };
  if (q.subject_id) add('s.subject_id = ?', q.subject_id);
  if (q.mode) add('s.mode = ?', q.mode);
  if (q.status) add('s.status = ?', q.status);
  if (q.from) add('s.starts_at >= ?', q.from);
  if (q.q) add('(s.title ILIKE ? OR s.description ILIKE ?)', `%${q.q}%`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { c: total } = await one(`SELECT COUNT(*) c FROM sessions s ${clause}`, args);
  const data = await many(
    `${BASE} ${clause} ORDER BY s.starts_at LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
    [...args, q.limit, (q.page - 1) * q.limit]);
  res.json({ data, page: q.page, limit: q.limit, total });
});

router.get('/sessions/mine', auth('voluntario', 'admin'), async (req, res) => {
  res.json(await many(`${BASE} WHERE s.tutor_id = $1 ORDER BY s.starts_at`, [req.user.id]));
});

router.get('/sessions/:id', async (req, res) => res.json(await getSession(req.params.id)));

router.post('/sessions', auth('voluntario', 'admin'), async (req, res) => {
  const d = parse(sessionSchema, req.body);
  await ensureSubject(d.subject_id);
  if (d.mode === 'presencial' && !d.location) throw new HttpError(400, 'location: obrigatório para aulas presenciais');
  const { id } = await one(
    `INSERT INTO sessions (tutor_id,subject_id,title,description,starts_at,duration_min,capacity,mode,location)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [req.user.id, d.subject_id, d.title, d.description ?? null, d.starts_at, d.duration_min, d.capacity, d.mode, d.location ?? null]);
  res.status(201).json(await getSession(id));
});

router.put('/sessions/:id', auth('voluntario', 'admin'), async (req, res) => {
  const s = await getSession(req.params.id);
  ensureOwner(s, req.user);
  const d = parse(sessionSchema.partial().extend({ status: STATUS.optional() }), req.body);
  if (d.subject_id) await ensureSubject(d.subject_id);
  if (d.capacity && d.capacity < s.enrolled) throw new HttpError(409, 'Capacidade menor que o número de inscritos');
  const m = { ...s, ...d };
  if (m.mode === 'presencial' && !m.location) throw new HttpError(400, 'location: obrigatório para aulas presenciais');
  await query(
    `UPDATE sessions SET subject_id=$1,title=$2,description=$3,starts_at=$4,duration_min=$5,capacity=$6,mode=$7,location=$8,status=$9
     WHERE id=$10`,
    [m.subject_id, m.title, m.description, m.starts_at, m.duration_min, m.capacity, m.mode, m.location, m.status, s.id]);
  res.json(await getSession(s.id));
});

router.delete('/sessions/:id', auth('voluntario', 'admin'), async (req, res) => {
  const s = await getSession(req.params.id);
  ensureOwner(s, req.user);
  await query('DELETE FROM sessions WHERE id = $1', [s.id]);
  res.status(204).end();
});

// --- Inscrições ---
// Transação com trava na linha da aula: impede estourar a capacidade em inscrições simultâneas
router.post('/sessions/:id/enroll', auth('aluno'), async (req, res) => {
  const id = parseId(req.params.id);
  await tx(async (db) => {
    const { rows: [s] } = await db.query('SELECT id,status,starts_at,capacity FROM sessions WHERE id = $1 FOR UPDATE', [id]);
    if (!s) throw new HttpError(404, 'Aula não encontrada');
    if (s.status !== 'aberta') throw new HttpError(409, 'Aula não está aberta para inscrições');
    if (new Date(s.starts_at) < new Date()) throw new HttpError(409, 'Aula já iniciada');
    const { rows: [{ c }] } = await db.query('SELECT COUNT(*) c FROM enrollments WHERE session_id = $1', [id]);
    if (c >= s.capacity) throw new HttpError(409, 'Aula lotada');
    const r = await db.query(
      'INSERT INTO enrollments (session_id,student_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, req.user.id]);
    if (!r.rowCount) throw new HttpError(409, 'Você já está inscrito nesta aula');
  });
  res.status(201).json({ message: 'Inscrição realizada', session_id: id });
});

router.delete('/sessions/:id/enroll', auth('aluno'), async (req, res) => {
  const r = await query('DELETE FROM enrollments WHERE session_id=$1 AND student_id=$2', [parseId(req.params.id), req.user.id]);
  if (!r.rowCount) throw new HttpError(404, 'Inscrição não encontrada');
  res.status(204).end();
});

router.get('/sessions/:id/students', auth('voluntario', 'admin'), async (req, res) => {
  const s = await getSession(req.params.id);
  ensureOwner(s, req.user);
  res.json(await many(`SELECT u.id,u.name,u.email,e.created_at AS enrolled_at FROM enrollments e
    JOIN users u ON u.id = e.student_id WHERE e.session_id = $1 ORDER BY e.created_at`, [s.id]));
});

router.get('/enrollments/me', auth('aluno'), async (req, res) => {
  res.json(await many(`${BASE} JOIN enrollments en ON en.session_id = s.id WHERE en.student_id = $1 ORDER BY s.starts_at`, [req.user.id]));
});

// --- Avaliações ---
router.get('/sessions/:id/reviews', async (req, res) => {
  const s = await getSession(req.params.id);
  res.json(await many(`SELECT r.id,r.rating,r.comment,r.created_at,u.name AS student_name FROM reviews r
    JOIN users u ON u.id = r.student_id WHERE r.session_id = $1 ORDER BY r.created_at DESC`, [s.id]));
});

router.post('/sessions/:id/reviews', auth('aluno'), async (req, res) => {
  const s = await getSession(req.params.id);
  const d = parse(z.object({ rating: z.number().int().min(1).max(5), comment: z.string().optional() }), req.body);
  if (s.status !== 'concluida') throw new HttpError(409, 'Só é possível avaliar aulas concluídas');
  if (!(await one('SELECT 1 FROM enrollments WHERE session_id=$1 AND student_id=$2', [s.id, req.user.id])))
    throw new HttpError(403, 'Apenas alunos inscritos podem avaliar');
  const r = await one(
    `INSERT INTO reviews (session_id,student_id,rating,comment) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING RETURNING id`, [s.id, req.user.id, d.rating, d.comment ?? null]);
  if (!r) throw new HttpError(409, 'Você já avaliou esta aula');
  res.status(201).json({ id: r.id, ...d });
});

module.exports = router;
