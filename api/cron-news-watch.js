// Cron 2x/jour (07:00, 13:00, voir vercel.json) — veille marché/concurrence
// pour Optima France / Sofy. Nécessite SERPAPI_KEY. Enregistre les résultats
// comme message assistant dans le chat.
const { sql } = require('../lib/db');

const WATCH_QUERIES = [
  'Optima France actualité',
  'concurrents Sofy prospection commerciale IA',
];

module.exports = async (req, res) => {
  if (!process.env.SERPAPI_KEY || !process.env.DATABASE_URL) {
    return res.status(200).json({ skipped: true, reason: 'Config manquante' });
  }

  const summaries = [];
  for (const q of WATCH_QUERIES) {
    const url = new URL('https://serpapi.com/search.json');
    url.searchParams.set('engine', 'google_news');
    url.searchParams.set('q', q);
    url.searchParams.set('hl', 'fr');
    url.searchParams.set('api_key', process.env.SERPAPI_KEY);
    const r = await fetch(url.toString());
    const data = await r.json();
    const top = (data.news_results || []).slice(0, 3).map(n => `- ${n.title} (${n.source?.name || ''})`).join('\n');
    if (top) summaries.push(`**${q}**\n${top}`);
  }

  if (summaries.length) {
    await sql`INSERT INTO chat_messages (role, content) VALUES ('assistant', ${'📰 Veille :\n\n' + summaries.join('\n\n')})`;
  }

  return res.status(200).json({ ok: true, found: summaries.length });
};
