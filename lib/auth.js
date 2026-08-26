// Auth mono-utilisateur : un seul compte (Didier), protégé par APP_PASSWORD.
// Même principe que sofyscrap (token signé avec AUTH_SECRET) mais simplifié
// puisqu'il n'y a qu'un seul utilisateur pour l'instant.
const jwt = require('jsonwebtoken');

const SECRET = process.env.AUTH_SECRET;
const TOKEN_TTL = '30d';

function issueToken() {
  if (!SECRET) throw new Error('AUTH_SECRET manquant — voir .env.example');
  return jwt.sign({ sub: 'didier' }, SECRET, { expiresIn: TOKEN_TTL });
}

function verifyToken(token) {
  if (!SECRET) throw new Error('AUTH_SECRET manquant — voir .env.example');
  try {
    return jwt.verify(token, SECRET);
  } catch (e) {
    return null;
  }
}

// Middleware simple pour les routes API protégées.
function requireAuth(req, res) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: 'Non authentifié' });
    return null;
  }
  return payload;
}

module.exports = { issueToken, verifyToken, requireAuth };
