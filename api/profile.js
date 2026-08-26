// GET  /api/profile          -> liste des faits de profil
// POST /api/profile { category, fact, source, confidence } -> ajoute un fait
// C'est la brique "base qui s'auto-enrichit" : le chat (ou toi manuellement,
// ou une future analyse de document) ajoute des lignes ici au fil du temps.
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (!requireAuth(req, res)) return;

  if (req.method === 'GET') {
    const facts = await sql`
      SELECT id, category, fact, source, confidence, created_at
      FROM profile_facts WHERE NOT archived ORDER BY created_at DESC
    `;
    return res.status(200).json({ facts });
  }

  if (req.method === 'POST') {
    const { category, fact, source, confidence } = req.body || {};
    if (!category || !fact) {
      return res.status(400).json({ error: 'category et fact sont requis' });
    }
    const [row] = await sql`
      INSERT INTO profile_facts (category, fact, source, confidence)
      VALUES (${category}, ${fact}, ${source || 'saisie-manuelle'}, ${confidence || 'déclaré'})
      RETURNING id
    `;
    return res.status(201).json({ id: row.id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
