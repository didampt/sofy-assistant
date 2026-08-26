// GET  /api/budget?month=2026-08        -> transactions + solde du mois
// POST /api/budget { tx_date, label, amount, entity, category } -> ajout manuel
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (!requireAuth(req, res)) return;

  if (req.method === 'GET') {
    const month = req.query?.month; // 'YYYY-MM', optionnel
    const rows = month
      ? await sql`
          SELECT * FROM transactions
          WHERE to_char(tx_date, 'YYYY-MM') = ${month}
          ORDER BY tx_date DESC
        `
      : await sql`SELECT * FROM transactions ORDER BY tx_date DESC LIMIT 200`;

    const balance = rows.reduce((sum, r) => sum + Number(r.amount), 0);
    const byEntity = {};
    for (const r of rows) {
      const key = r.entity || 'Non classé';
      byEntity[key] = (byEntity[key] || 0) + Number(r.amount);
    }
    return res.status(200).json({ transactions: rows, balance, byEntity });
  }

  if (req.method === 'POST') {
    const { tx_date, label, amount, entity, category } = req.body || {};
    if (!tx_date || !label || amount === undefined) {
      return res.status(400).json({ error: 'tx_date, label et amount sont requis' });
    }
    const [row] = await sql`
      INSERT INTO transactions (tx_date, label, amount, entity, category, source)
      VALUES (${tx_date}, ${label}, ${amount}, ${entity || null}, ${category || null}, 'manuel')
      RETURNING id
    `;
    return res.status(201).json({ id: row.id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
