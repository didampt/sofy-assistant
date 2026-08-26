// POST /api/chat  { message }  ->  { reply }
// Chat connecté à Claude, avec le profil (profile_facts) injecté en contexte
// pour des réponses personnalisées, et l'historique récent pour garder le fil.
const Anthropic = require('@anthropic-ai/sdk');
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `Tu es l'assistant personnel de Didier Ampiot, PDG de Sofy.
Tu as accès à sa base de profil (faits déclarés ou observés) ci-dessous — utilise-la
pour personnaliser tes réponses, mais ne mélange jamais un fait "déclaré" (dit par lui)
avec un fait "observé" (déduit) sans le préciser si c'est pertinent.
Réponds toujours en français, de façon courte, directe, sans détour inutile.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAuth(req, res)) return;

  const { message } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message requis' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY non configuré côté serveur.' });
  }

  try {
    // Contexte profil (les 40 faits les plus récents, non archivés)
    const facts = await sql`
      SELECT category, fact, confidence FROM profile_facts
      WHERE NOT archived ORDER BY created_at DESC LIMIT 40
    `;
    const profileBlock = facts.length
      ? facts.map(f => `- [${f.category} / ${f.confidence}] ${f.fact}`).join('\n')
      : '(profil vide pour le moment)';

    // Historique récent (20 derniers messages) pour le contexte de conversation
    const history = await sql`
      SELECT role, content FROM chat_messages ORDER BY created_at DESC LIMIT 20
    `;
    const historyMessages = history.reverse().map(m => ({ role: m.role, content: m.content }));

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: `${SYSTEM_PROMPT}\n\nProfil de Didier :\n${profileBlock}`,
      messages: [...historyMessages, { role: 'user', content: message }],
    });

    const reply = response.content?.[0]?.type === 'text' ? response.content[0].text : '';

    // Persiste les deux messages
    await sql`INSERT INTO chat_messages (role, content) VALUES ('user', ${message})`;
    await sql`INSERT INTO chat_messages (role, content) VALUES ('assistant', ${reply})`;

    return res.status(200).json({ reply });
  } catch (err) {
    console.error('[chat]', err);
    return res.status(500).json({ error: 'Erreur lors de la génération de la réponse.' });
  }
};
