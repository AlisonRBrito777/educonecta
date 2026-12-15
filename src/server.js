const config = require('./config');
const app = require('./app');
const { pool, query } = require('./db');
const { migrate } = require('./migrate');
const { bootstrap } = require('./bootstrap');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDb(retries = 15) {
  for (let i = 1; i <= retries; i++) {
    try { await query('SELECT 1'); return; }
    catch (e) {
      console.log(`Aguardando o banco de dados (${i}/${retries}): ${e.message}`);
      await sleep(2000);
    }
  }
  throw new Error('Não foi possível conectar ao PostgreSQL. Verifique DATABASE_URL.');
}

(async () => {
  await waitForDb();
  await migrate();
  await bootstrap();
  const server = app.listen(config.port, () =>
    console.log(`EduConecta API [${config.env}] em http://localhost:${config.port} | Docs: /docs | Health: /health`));

  const shutdown = (sig) => {
    console.log(`${sig} recebido, encerrando…`);
    server.close(() => pool.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
})().catch((e) => { console.error(e.message); process.exit(1); });
