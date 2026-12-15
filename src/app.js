require('express-async-errors'); // propaga erros de handlers async para o error handler
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const { query } = require('./db');

const app = express();
app.disable('x-powered-by');
if (config.isProd) app.set('trust proxy', 1); // atrás de nginx/Render: IP real do cliente

app.use(helmet({ contentSecurityPolicy: false })); // CSP desligada para a UI do Swagger funcionar
app.use(cors({ origin: config.corsOrigin || (config.isProd ? false : true) }));
app.use(express.json({ limit: '100kb' }));
if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

const limiter = (limit) => rateLimit({
  windowMs: 15 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => config.isTest,
  message: { error: 'Muitas requisições. Tente novamente em alguns minutos.' },
});
app.use(limiter(600));
app.use('/auth', limiter(30)); // proteção contra força bruta no login/cadastro

const spec = YAML.parse(fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
app.get('/openapi.json', (req, res) => res.json(spec));

// Health check para Docker/Render/balanceadores
app.get('/health', async (req, res) => {
  try { await query('SELECT 1'); res.json({ status: 'ok' }); }
  catch { res.status(503).json({ status: 'unavailable' }); }
});

app.get('/', (req, res) => res.json({ name: 'EduConecta API', ods: 'ODS 4 - Educação de Qualidade', docs: '/docs' }));
app.use(require('./routes/auth'));
app.use(require('./routes/subjects'));
app.use(require('./routes/sessions'));
app.use(require('./routes/stats'));

app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Corpo da requisição muito grande' });
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === '22P02' || err.code === '22003') return res.status(400).json({ error: 'Parâmetro inválido' });
  if (err.code === '23505') return res.status(409).json({ error: 'Registro duplicado' });
  if (err.code === '23503') return res.status(409).json({ error: 'Registro relacionado não existe ou está em uso' });
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

module.exports = app;
