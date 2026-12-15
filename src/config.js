require('dotenv').config();
const e = process.env;

const config = {
  env: e.NODE_ENV || 'development',
  port: Number(e.PORT || 3000),
  databaseUrl: e.DATABASE_URL || 'postgres://educonecta:educonecta@localhost:5432/educonecta',
  dbSsl: e.DB_SSL === 'true',
  jwtSecret: e.JWT_SECRET || 'dev-secret',
  corsOrigin: e.CORS_ORIGIN ? e.CORS_ORIGIN.split(',').map((s) => s.trim()) : null,
  adminEmail: (e.ADMIN_EMAIL || 'admin@educonecta.org').toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || 'admin123',
};
config.isProd = config.env === 'production';
config.isTest = config.env === 'test';

// Falha rápido se a configuração de produção for insegura
if (config.isProd) {
  const problems = [];
  if (!e.JWT_SECRET || e.JWT_SECRET.length < 32) problems.push('JWT_SECRET deve ter ao menos 32 caracteres');
  if (!e.ADMIN_PASSWORD || e.ADMIN_PASSWORD === 'admin123' || e.ADMIN_PASSWORD.length < 8)
    problems.push('ADMIN_PASSWORD deve ser definida (mín. 8 caracteres, diferente do padrão)');
  if (!e.DATABASE_URL) problems.push('DATABASE_URL é obrigatória');
  if (problems.length) {
    console.error('Configuração inválida para produção:\n - ' + problems.join('\n - '));
    process.exit(1);
  }
}

module.exports = config;
