const router = require('express').Router();
const { z } = require('zod');
const { one, many, query } = require('../db');
const { auth } = require('../auth');
const { HttpError, parse, parseId } = require('../http');

router.get('/subjects', async (req, res) => {
  res.json(await many('SELECT id,name FROM subjects ORDER BY name'));
});

router.post('/subjects', auth('admin'), async (req, res) => {
  const { name } = parse(z.object({ name: z.string().trim().min(2) }), req.body);
  const s = await one('INSERT INTO subjects (name) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id,name', [name]);
  if (!s) throw new HttpError(409, 'Disciplina já existe');
  res.status(201).json(s);
});

router.delete('/subjects/:id', auth('admin'), async (req, res) => {
  const id = parseId(req.params.id);
  try {
    const r = await query('DELETE FROM subjects WHERE id = $1', [id]);
    if (!r.rowCount) throw new HttpError(404, 'Disciplina não encontrada');
  } catch (e) {
    if (e.code === '23503') throw new HttpError(409, 'Disciplina em uso por aulas');
    throw e;
  }
  res.status(204).end();
});

module.exports = router;
