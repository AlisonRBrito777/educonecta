const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { one } = require('../db');
const { sign, auth } = require('../auth');
const { HttpError, parse } = require('../http');

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
  role: z.enum(['aluno', 'voluntario']),
});

router.post('/auth/register', async (req, res) => {
  const { name, email, password, role } = parse(registerSchema, req.body);
  const user = await one(
    `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO NOTHING RETURNING id,name,email,role`,
    [name, email, bcrypt.hashSync(password, 10), role]
  );
  if (!user) throw new HttpError(409, 'E-mail já cadastrado');
  res.status(201).json({ user, token: sign(user) });
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = parse(
    z.object({ email: z.string().trim().toLowerCase().email(), password: z.string() }), req.body);
  const u = await one('SELECT * FROM users WHERE email = $1', [email]);
  if (!u || !bcrypt.compareSync(password, u.password_hash)) throw new HttpError(401, 'Credenciais inválidas');
  res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role }, token: sign(u) });
});

router.get('/users/me', auth(), async (req, res) => {
  const u = await one('SELECT id,name,email,role,created_at FROM users WHERE id = $1', [req.user.id]);
  if (!u) throw new HttpError(401, 'Usuário não existe mais');
  res.json(u);
});

module.exports = router;
