# Sofy Assistant — v0.1 (usage personnel)

Agent personnel de Didier Ampiot. Même stack que `sofy-sdr-tool` (sofyscrap) :
fonctions serverless Vercel (Node.js, dossier `/api`), front en HTML/JS vanilla
(`/public/index.html`), Postgres via Neon, cron jobs déclarés dans `vercel.json`.

## Ce qui fonctionne dès aujourd'hui (une fois les clés renseignées)

- **Chat** — connecté à Claude, personnalisé avec ton profil, historique conservé.
- **Budget** — saisie manuelle + import CSV Qonto (`/api/budget-import`).
- **Agenda** — saisie manuelle (l'intégration Google Calendar est un TODO, voir plus bas).
- **Santé** — journal libre (poids, sommeil, humeur, notes).
- **Actualité** — recherche via SerpAPI (actualité, hôtels, vols).
- **Paramètres** — alimente le profil qui personnalise le Chat.

## Mise en route

1. **Neon** (base de données) : créer un projet sur neon.tech, récupérer la
   connection string, l'exécuter une fois avec `sql/schema.sql` (onglet SQL
   Editor de Neon, coller le contenu du fichier et lancer).
2. **Vercel** : `vercel link` puis `vercel env add` pour chaque variable de
   `.env.example` (au minimum `AUTH_SECRET`, `APP_PASSWORD`, `DATABASE_URL`,
   `ANTHROPIC_API_KEY`).
3. **Déploiement** : `vercel --prod`.
4. Ouvrir l'URL fournie par Vercel, se connecter avec `APP_PASSWORD`.

## Ce qui reste à brancher (dans l'ordre recommandé)

1. **Google Calendar + Gmail (OAuth)** — nécessite un projet Google Cloud,
   écran de consentement OAuth, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`.
   Fichier à créer : `api/agenda-sync.js` + `api/gmail-sync.js`.
2. **Stockage de documents** (photos, PDF pour analyse du profil) — activer
   Vercel Blob Storage, brancher sur la table `documents`.
3. **Banque en direct** — passer par un agrégateur agréé (Bridge, Powens,
   Tink). Ne pas essayer de connecter une banque "en direct" sans ça : c'est
   réglementé (PSD2) et une connexion non conforme est un vrai risque légal.
4. **App mobile native (store)** — une fois la V1 web stable, envisager un
   wrapper React Native/Expo pointant sur cette même API. Discussion séparée
   avant toute soumission App Store/Play Store (règles strictes sur données
   santé + finance).
5. **Données de santé + commercialisation** — tant que l'app reste à usage
   personnel (toi seul), pas d'obligation d'hébergement HDS. Le jour où
   d'autres personnes l'utilisent, cette question doit être tranchée avec un
   juriste AVANT l'ouverture, pas après.

## Sécurité

- Auth par mot de passe unique + token signé (`AUTH_SECRET`), comme sofyscrap.
- Headers de sécurité (CSP, anti-clickjacking...) déjà en place dans `vercel.json`.
- Anti brute-force basique sur `/api/auth` (5 essais puis blocage 15 min).
