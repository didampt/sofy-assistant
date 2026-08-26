// GET  /api/agenda?from=&to=   -> événements dans la plage (par défaut : 14 prochains jours)
// POST /api/agenda { title, starts_at, ends_at, location, notes } -> ajout manuel
//
// TODO intégration Google Calendar : une fois GOOGLE_CLIENT_ID/SECRET renseignés,
// ajouter /api/agenda-sync.js qui fait l'OAuth + tire les events dans cette même
// table (source='google-calendar', external_id=id Google) pour ne pas dupliquer
// la logique d'affichage.
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (!requireAuth(req, res)) return;

  if (req.method === 'GET') {
    const from = req.query?.from || new Date().toISOString();
    const to = req.query?.to || new Date(Date.now() + 14 * 86400000).toISOString();
    const events = await sql`
      SELECT * FROM agenda_events
      WHERE starts_at BETWEEN ${from} AND ${to}
      ORDER BY starts_at ASC
    `;
    return res.status(200).json({ events });
  }

  if (req.method === 'POST') {
    const { title, starts_at, ends_at, location, notes } = req.body || {};
    if (!title || !starts_at) {
      return res.status(400).json({ error: 'title et starts_at sont requis' });
    }
    const [row] = await sql`
      INSERT INTO agenda_events (title, starts_at, ends_at, location, notes)
      VALUES (${title}, ${starts_at}, ${ends_at || null}, ${location || null}, ${notes || null})
      RETURNING id
    `;
    return res.status(201).json({ id: row.id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
