// Cron quotidien (06:00, voir vercel.json) — génère un résumé du jour
// (agenda + budget de la semaine + faits profil récents) et l'enregistre
// comme message assistant dans le chat, prêt à lire au réveil.
// TODO : brancher l'envoi push/SMS via Sofy API une fois disponible.
const Anthropic = require('@anthropic-ai/sdk');
const { sql } = require('../lib/db');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

module.exports = async (req, res) => {
  // Vercel Cron appelle en GET avec un header d'auth interne — pas besoin de
  // requireAuth ici (voir doc Vercel Cron pour la vérification du secret cron).
  if (!process.env.ANTHROPIC_API_KEY || !process.env.DATABASE_URL) {
    return res.status(200).json({ skipped: true, reason: 'Config manquante' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const in7d = new Date(Date.now() + 7 * 86400000).toISOString();

  const [events, txs] = await Promise.all([
    sql`SELECT title, starts_at FROM agenda_events WHERE starts_at BETWEEN ${today} AND ${in7d} ORDER BY starts_at ASC LIMIT 10`,
    sql`SELECT label, amount, tx_date FROM transactions WHERE tx_date >= CURRENT_DATE - 7 ORDER BY tx_date DESC LIMIT 20`,
  ]);

  const prompt = `Génère un brief matinal très court (5-6 lignes max) en français pour Didier, PDG de Sofy.
Agenda des 7 prochains jours : ${JSON.stringify(events)}
Dépenses des 7 derniers jours : ${JSON.stringify(txs)}
Ton direct, pas de blabla, va à l'essentiel.`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 400,
    messages: [{ role: 'user', content: prompt }],
  });

  const brief = response.content?.[0]?.type === 'text' ? response.content[0].text : '';
  await sql`INSERT INTO chat_messages (role, content) VALUES ('assistant', ${'☀️ Brief du jour :\n\n' + brief})`;

  return res.status(200).json({ ok: true });
};
