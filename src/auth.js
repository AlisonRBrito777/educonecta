const jwt = require('jsonwebtoken');
const config = require('./config');

const sign = (user) => jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: '8h' });

// Exige token válido e, opcionalmente, um dos papéis informados
const auth = (...roles) => (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Token não informado' });
  try {
    req.user = jwt.verify(token, config.jwtSecret);
  } catch {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
  if (roles.length && !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Sem permissão para esta ação' });
  }
  next();
};

module.exports = { sign, auth };
