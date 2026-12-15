// Dados essenciais (disciplinas e administrador). Idempotente: pode rodar a cada start.
const bcrypt = require('bcryptjs');
const config = require('./config');
const { query } = require('./db');

const SUBJECTS = ['Matemática', 'Português', 'Ciências', 'História', 'Geografia', 'Inglês', 'Redação', 'Informática'];

async function bootstrap() {
  for (const name of SUBJECTS) await query('INSERT INTO subjects (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
  await query(
    `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,'admin') ON CONFLICT (email) DO NOTHING`,
    ['Administrador', config.adminEmail, bcrypt.hashSync(config.adminPassword, 10)]
  );
}
module.exports = { bootstrap };
