// Client DB partagé — Neon Postgres, driver serverless (fonctionne dans les
// fonctions Vercel sans pool de connexions persistant, comme sofyscrap).
const { neon } = require('@neondatabase/serverless');

if (!process.env.DATABASE_URL) {
  // On ne throw pas ici pour ne pas casser le build — l'erreur remontera
  // proprement au premier appel réel, avec un message clair.
  console.warn('[db] DATABASE_URL manquant — voir .env.example');
}

const sql = neon(process.env.DATABASE_URL);

module.exports = { sql };
