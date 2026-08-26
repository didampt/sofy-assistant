// POST /api/auth  { password }  ->  { token }
const { issueToken } = require('../lib/auth');

// Anti brute-force minimal (comme sofyscrap) : blocage 15 min après 5 échecs,
// en mémoire — suffisant pour un seul utilisateur, à revoir si l'app s'ouvre
// à plusieurs comptes un jour.
const attempts = new Map(); // ip -> { count, blockedUntil }

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
  const state = attempts.get(ip) || { count: 0, blockedUntil: 0 };

  if (state.blockedUntil > Date.now()) {
    return res.status(429).json({ error: 'Trop de tentatives, réessaie dans quelques minutes.' });
  }

  const { password } = req.body || {};

  if (!process.env.APP_PASSWORD) {
    return res.status(500).json({ error: 'APP_PASSWORD non configuré côté serveur.' });
  }

  if (password !== process.env.APP_PASSWORD) {
    state.count += 1;
    if (state.count >= 5) {
      state.blockedUntil = Date.now() + 15 * 60 * 1000;
      state.count = 0;
    }
    attempts.set(ip, state);
    return res.status(401).json({ error: 'Mot de passe incorrect.' });
  }

  attempts.delete(ip);
  const token = issueToken();
  return res.status(200).json({ token });
};
