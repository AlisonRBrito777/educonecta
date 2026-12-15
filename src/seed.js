// Dados de exemplo para demonstração. Uso: npm run seed
const bcrypt = require('bcryptjs');
const { pool, one, query } = require('./db');
const { migrate } = require('./migrate');
const { bootstrap } = require('./bootstrap');

const hash = bcrypt.hashSync('123456', 10);
const day = (n, h = 14) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const user = async (n, e, r) => (await one('INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id', [n, e, hash, r])).id;
const subj = async (n) => (await one('SELECT id FROM subjects WHERE name = $1', [n])).id;
const session = async (tutor, sub, title, desc, when, dur, cap, mode, loc, status) => (await one(
  `INSERT INTO sessions (tutor_id,subject_id,title,description,starts_at,duration_min,capacity,mode,location,status)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [tutor, await subj(sub), title, desc, when, dur, cap, mode, loc, status])).id;
const enroll = (s, u) => query('INSERT INTO enrollments (session_id,student_id) VALUES ($1,$2)', [s, u]);
const review = (s, u, r, c) => query('INSERT INTO reviews (session_id,student_id,rating,comment) VALUES ($1,$2,$3,$4)', [s, u, r, c]);

async function seed() {
  await migrate();
  await bootstrap();
  if (await one("SELECT 1 FROM users WHERE email = 'ana@educonecta.org'")) {
    console.log('Dados de exemplo já existem. Nada a fazer.');
    return;
  }
  const ana = await user('Ana Souza', 'ana@educonecta.org', 'voluntario');
  const carlos = await user('Carlos Lima', 'carlos@educonecta.org', 'voluntario');
  const joao = await user('João Pereira', 'joao@educonecta.org', 'aluno');
  const maria = await user('Maria Santos', 'maria@educonecta.org', 'aluno');
  const pedro = await user('Pedro Alves', 'pedro@educonecta.org', 'aluno');

  const a1 = await session(ana, 'Matemática', 'Frações do zero ao ENEM', 'Revisão com exercícios práticos e dicas de prova.', day(3), 60, 10, 'online', 'https://meet.example.com/fracoes', 'aberta');
  const a2 = await session(ana, 'Português', 'Interpretação de texto', 'Estratégias para ler e entender questões.', day(5, 16), 90, 8, 'online', 'https://meet.example.com/interpretacao', 'aberta');
  await session(carlos, 'Redação', 'Como estruturar uma redação nota 1000', 'Introdução, desenvolvimento e proposta de intervenção.', day(7, 10), 120, 15, 'presencial', 'Biblioteca Municipal de Maceió', 'aberta');
  await session(carlos, 'Inglês', 'Inglês básico para entrevistas', 'Vocabulário e frases essenciais.', day(9, 19), 60, 2, 'online', 'https://meet.example.com/ingles', 'aberta');
  await session(carlos, 'Informática', 'Introdução à lógica de programação', 'Primeiros passos para quem nunca programou.', day(12, 15), 90, 12, 'presencial', 'Laboratório da Escola Estadual', 'aberta');
  const d1 = await session(ana, 'Ciências', 'Sistema solar e astronomia básica', 'Aula expositiva com experimentos.', day(-10), 60, 10, 'online', 'https://meet.example.com/ciencias', 'concluida');
  const d2 = await session(carlos, 'História', 'Brasil República: resumo para o vestibular', 'Linha do tempo e temas recorrentes.', day(-4, 16), 90, 10, 'online', 'https://meet.example.com/historia', 'concluida');

  for (const [s, u] of [[d1, joao], [d1, maria], [d2, joao], [d2, pedro], [a1, joao], [a1, maria], [a2, joao]]) await enroll(s, u);
  await review(d1, joao, 5, 'Muito didática, adorei os experimentos!');
  await review(d1, maria, 4, 'Ótima aula.');
  await review(d2, pedro, 5, 'Ajudou muito na revisão.');

  console.log('Dados de exemplo criados! Contas (senha 123456):');
  console.log('  Voluntários: ana@educonecta.org, carlos@educonecta.org');
  console.log('  Alunos:      joao@educonecta.org, maria@educonecta.org, pedro@educonecta.org');
}

seed().then(() => pool.end()).catch((e) => { console.error(e.message); process.exit(1); });
