const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'boekhouding.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeDatabase() {
  db.exec(`
    -- Bedrijfsinstellingen
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      bedrijfsnaam TEXT NOT NULL DEFAULT '',
      naam TEXT NOT NULL DEFAULT '',
      adres TEXT NOT NULL DEFAULT '',
      postcode TEXT NOT NULL DEFAULT '',
      stad TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      telefoon TEXT NOT NULL DEFAULT '',
      kvk TEXT NOT NULL DEFAULT '',
      btw_nummer TEXT NOT NULL DEFAULT '',
      iban TEXT NOT NULL DEFAULT '',
      logo_path TEXT,
      factuur_prefix TEXT NOT NULL DEFAULT 'F',
      factuur_volgnummer INTEGER NOT NULL DEFAULT 1,
      offerte_prefix TEXT NOT NULL DEFAULT 'O',
      offerte_volgnummer INTEGER NOT NULL DEFAULT 1,
      betalingstermijn INTEGER NOT NULL DEFAULT 30,
      factuur_voettekst TEXT DEFAULT 'Betaling binnen {termijn} dagen na factuurdatum. Bedankt voor uw opdracht!',
      standaard_btw_percentage REAL NOT NULL DEFAULT 21,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Insert default settings if not exists
    INSERT OR IGNORE INTO settings (id) VALUES (1);

    -- Klanten
    CREATE TABLE IF NOT EXISTS klanten (
      id TEXT PRIMARY KEY,
      bedrijfsnaam TEXT,
      contactpersoon TEXT,
      email TEXT,
      telefoon TEXT,
      adres TEXT,
      postcode TEXT,
      stad TEXT,
      land TEXT DEFAULT 'Nederland',
      kvk TEXT,
      btw_nummer TEXT,
      notities TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Facturen
    CREATE TABLE IF NOT EXISTS facturen (
      id TEXT PRIMARY KEY,
      factuurnummer TEXT NOT NULL UNIQUE,
      klant_id TEXT,
      klant_snapshot TEXT NOT NULL,
      datum DATE NOT NULL,
      vervaldatum DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'concept' CHECK (status IN ('concept', 'verzonden', 'betaald', 'te_laat', 'geannuleerd')),
      betaald_op DATE,
      regels TEXT NOT NULL DEFAULT '[]',
      subtotaal REAL NOT NULL DEFAULT 0,
      btw_bedrag REAL NOT NULL DEFAULT 0,
      totaal REAL NOT NULL DEFAULT 0,
      notities TEXT,
      voettekst TEXT,
      offerte_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (klant_id) REFERENCES klanten(id) ON DELETE SET NULL
    );

    -- Offertes
    CREATE TABLE IF NOT EXISTS offertes (
      id TEXT PRIMARY KEY,
      offertenummer TEXT NOT NULL UNIQUE,
      klant_id TEXT,
      klant_snapshot TEXT NOT NULL,
      datum DATE NOT NULL,
      geldig_tot DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'concept' CHECK (status IN ('concept', 'verzonden', 'geaccepteerd', 'afgewezen', 'verlopen')),
      regels TEXT NOT NULL DEFAULT '[]',
      subtotaal REAL NOT NULL DEFAULT 0,
      btw_bedrag REAL NOT NULL DEFAULT 0,
      totaal REAL NOT NULL DEFAULT 0,
      notities TEXT,
      voettekst TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (klant_id) REFERENCES klanten(id) ON DELETE SET NULL
    );

    -- Uitgaven
    CREATE TABLE IF NOT EXISTS uitgaven (
      id TEXT PRIMARY KEY,
      datum DATE NOT NULL,
      omschrijving TEXT NOT NULL,
      leverancier TEXT,
      categorie TEXT NOT NULL DEFAULT 'overig',
      bedrag_excl_btw REAL NOT NULL DEFAULT 0,
      btw_percentage REAL NOT NULL DEFAULT 21,
      btw_bedrag REAL NOT NULL DEFAULT 0,
      bedrag_incl_btw REAL NOT NULL DEFAULT 0,
      btw_aftrekbaar INTEGER NOT NULL DEFAULT 1,
      bijlage_path TEXT,
      notities TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('✅ Database geïnitialiseerd');
}

initializeDatabase();

module.exports = db;
