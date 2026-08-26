// GET /api/chat-history?limit=50  -> derniers messages, du plus ancien au plus récent
const { sql } = require('../lib/db');
const { requireAuth } = require('../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAuth(req, res)) return;

  const limit = parseInt(req.query?.limit || '50', 10);
  const rows = await sql`
    SELECT role, content, created_at FROM chat_messages
    ORDER BY created_at DESC LIMIT ${limit}
  `;
  return res.status(200).json({ messages: rows.reverse() });
};
