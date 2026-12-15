const { Pool, types } = require('pg');
const config = require('./config');

types.setTypeParser(20, (v) => parseInt(v, 10));   // COUNT() (bigint) -> number
types.setTypeParser(1700, (v) => parseFloat(v));   // AVG()/ROUND() (numeric) -> number

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
});
pool.on('error', (err) => console.error('Erro inesperado no pool do Postgres:', err.message));

const query = (text, params) => pool.query(text, params);
const one = async (text, params) => (await pool.query(text, params)).rows[0];
const many = async (text, params) => (await pool.query(text, params)).rows;

// Executa fn(client) dentro de uma transação (COMMIT/ROLLBACK automáticos)
async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, one, many, tx };
