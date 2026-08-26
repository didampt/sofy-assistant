// POST /api/search  { query, type }   type: 'news' | 'hotels' | 'flights' | 'general'
// Branché sur SerpAPI — sert à la fois l'onglet Actualité et les demandes du
// Chat du type "trouve-moi un hôtel à Malaga" (le chat peut appeler cette
// route via tool-use côté client, ou on l'expose direct à l'onglet).
const { requireAuth } = require('../lib/auth');

const ENGINES = {
  news: 'google_news',
  hotels: 'google_hotels',
  flights: 'google_flights',
  general: 'google',
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAuth(req, res)) return;

  if (!process.env.SERPAPI_KEY) {
    return res.status(500).json({ error: 'SERPAPI_KEY non configuré côté serveur.' });
  }

  const { query, type } = req.body || {};
  if (!query) return res.status(400).json({ error: 'query requis' });

  const engine = ENGINES[type] || ENGINES.general;
  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', engine);
  url.searchParams.set('q', query);
  url.searchParams.set('hl', 'fr');
  url.searchParams.set('api_key', process.env.SERPAPI_KEY);

  try {
    const r = await fetch(url.toString());
    const data = await r.json();
    return res.status(200).json({ results: data });
  } catch (err) {
    console.error('[search]', err);
    return res.status(500).json({ error: 'Erreur lors de la recherche.' });
  }
};
