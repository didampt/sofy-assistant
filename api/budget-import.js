// POST /api/budget-import  { csv: "<contenu brut du CSV Qonto>", entity }
// Le temps de brancher un vrai agrégateur bancaire agréé (Bridge/Powens/Tink —
// obligatoire réglementairement pour une vraie connexion bancaire, cf. cahier
// des charges), on importe l'export CSV Qonto manuellement. Colonnes attendues
// (format export Qonto standard) : "Date", "Label"/"Libellé", "Amount"/"Montant".
const { parse } = require('csv-parse/sync');
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAuth(req, res)) return;

  const { csv, entity } = req.body || {};
  if (!csv) return res.status(400).json({ error: 'csv requis (contenu brut du fichier)' });

  let records;
  try {
    records = parse(csv, { columns: true, skip_empty_lines: true, delimiter: [',', ';'] });
  } catch (e) {
    return res.status(400).json({ error: 'CSV illisible : ' + e.message });
  }

  const dateKey = ['Date', 'date', 'Settlement date'].find(k => records[0]?.[k] !== undefined);
  const labelKey = ['Label', 'Libellé', 'label', 'Note'].find(k => records[0]?.[k] !== undefined);
  const amountKey = ['Amount', 'Montant', 'amount'].find(k => records[0]?.[k] !== undefined);

  if (!dateKey || !labelKey || !amountKey) {
    return res.status(400).json({
      error: 'Colonnes non reconnues. Attendu : Date/Libellé/Montant. Colonnes trouvées : ' +
        Object.keys(records[0] || {}).join(', '),
    });
  }

  let inserted = 0;
  for (const r of records) {
    const amount = parseFloat(String(r[amountKey]).replace(',', '.'));
    if (Number.isNaN(amount)) continue;
    await sql`
      INSERT INTO transactions (tx_date, label, amount, entity, source)
      VALUES (${r[dateKey]}, ${r[labelKey]}, ${amount}, ${entity || null}, 'import-qonto-csv')
    `;
    inserted += 1;
  }

  return res.status(200).json({ inserted, total: records.length });
};
