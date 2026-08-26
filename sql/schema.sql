-- Sofy Assistant — schéma initial (Neon Postgres)
-- Usage mono-utilisateur (Didier) pour l'instant : pas de table "users" multi-tenant,
-- on garde ça simple. Facile à étendre plus tard si l'app devient multi-utilisateurs.

-- Profil : la base qui s'auto-enrichit. Une ligne = un fait/préférence/observation,
-- pas un blob figé — ça permet d'accumuler au fil du temps sans jamais rien écraser.
CREATE TABLE IF NOT EXISTS profile_facts (
  id            SERIAL PRIMARY KEY,
  category      TEXT NOT NULL,        -- 'psychologique' | 'sante' | 'preference' | 'habitude' | 'metabolisme' | 'autre'
  fact          TEXT NOT NULL,        -- ex: "Se sent plus productif le matin", "Allergique aux fruits de mer"
  source        TEXT,                 -- ex: 'chat', 'import-pdf', 'saisie-manuelle', 'analyse-doc'
  confidence    TEXT DEFAULT 'observé', -- 'déclaré' (dit par Didier) | 'observé' (déduit) — ne jamais mélanger les deux sans le dire
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived      BOOLEAN NOT NULL DEFAULT false
);

-- Documents/fichiers uploadés (photos, PDF, etc.) pour analyse — on stocke la référence,
-- pas le binaire en base (le binaire va dans Vercel Blob Storage, à activer plus tard).
CREATE TABLE IF NOT EXISTS documents (
  id            SERIAL PRIMARY KEY,
  filename      TEXT NOT NULL,
  blob_url      TEXT,                 -- URL Vercel Blob une fois le storage branché
  mime_type     TEXT,
  category      TEXT,                 -- 'facture' | 'sante' | 'identite' | 'autre'
  extracted_text TEXT,                -- résultat OCR/analyse Claude, si applicable
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Budget : transactions, importées (CSV Qonto) ou saisies à la main.
CREATE TABLE IF NOT EXISTS transactions (
  id            SERIAL PRIMARY KEY,
  tx_date       DATE NOT NULL,
  label         TEXT NOT NULL,
  amount        NUMERIC(12,2) NOT NULL,   -- négatif = dépense, positif = recette
  currency      TEXT NOT NULL DEFAULT 'EUR',
  entity        TEXT,                 -- 'Sofy' | 'Optima France' | 'Optima Holding' | 'Perso'
  category      TEXT,                 -- catégorisation libre (restau, transport, logiciel...)
  source        TEXT,                 -- 'import-qonto-csv' | 'manuel'
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agenda : cache local des événements (le calendrier source de vérité reste Google Calendar
-- une fois l'OAuth branché ; en attendant, saisie manuelle).
CREATE TABLE IF NOT EXISTS agenda_events (
  id            SERIAL PRIMARY KEY,
  title         TEXT NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  ends_at       TIMESTAMPTZ,
  location      TEXT,
  notes         TEXT,
  source        TEXT DEFAULT 'manuel',  -- 'manuel' | 'google-calendar'
  external_id   TEXT,                    -- id de l'event côté Google une fois synchronisé
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Santé : log libre (poids, sommeil, humeur, notes) — Didier seul, jamais partagé.
CREATE TABLE IF NOT EXISTS health_logs (
  id            SERIAL PRIMARY KEY,
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  metric        TEXT NOT NULL,        -- 'poids' | 'sommeil_h' | 'humeur' | 'sport' | 'note_libre'
  value_num     NUMERIC,
  value_text    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Historique de chat, pour que l'assistant garde le fil d'une session à l'autre.
CREATE TABLE IF NOT EXISTS chat_messages (
  id            SERIAL PRIMARY KEY,
  role          TEXT NOT NULL,        -- 'user' | 'assistant'
  content       TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (tx_date DESC);
CREATE INDEX IF NOT EXISTS idx_agenda_starts ON agenda_events (starts_at);
CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages (created_at);
CREATE INDEX IF NOT EXISTS idx_profile_category ON profile_facts (category) WHERE NOT archived;
