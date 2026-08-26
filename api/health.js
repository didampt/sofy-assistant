// GET  /api/health?days=30      -> logs récents
// POST /api/health { metric, value_num, value_text, log_date } -> ajoute une entrée
//
// Note importante (cf. cahier des charges) : tant que cette app reste à usage
// strictement personnel, pas d'obligation d'hébergement HDS. Le jour où elle
// est partagée avec d'autres personnes, cette table entre dans le périmètre
// "données de santé" et il faudra migrer vers un hébergeur certifié HDS —
// à anticiper avant toute ouverture à des tiers, pas après.
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (!requireAuth(req, res)) return;

  if (req.method === 'GET') {
    const days = parseInt(req.query?.days || '30', 10);
    const logs = await sql`
      SELECT * FROM health_logs
      WHERE log_date >= CURRENT_DATE - ${days}::int
      ORDER BY log_date DESC, created_at DESC
    `;
    return res.status(200).json({ logs });
  }

  if (req.method === 'POST') {
    const { metric, value_num, value_text, log_date } = req.body || {};
    if (!metric) return res.status(400).json({ error: 'metric requis' });
    const [row] = await sql`
      INSERT INTO health_logs (metric, value_num, value_text, log_date)
      VALUES (${metric}, ${value_num ?? null}, ${value_text || null}, ${log_date || new Date().toISOString().slice(0, 10)})
      RETURNING id
    `;
    return res.status(201).json({ id: row.id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
