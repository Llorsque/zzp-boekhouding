const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/db');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'data', 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `logo${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// GET settings
router.get('/', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT settings
router.put('/', (req, res) => {
  try {
    const {
      bedrijfsnaam, naam, adres, postcode, stad, email, telefoon,
      kvk, btw_nummer, iban, betalingstermijn, factuur_voettekst,
      standaard_btw_percentage, factuur_prefix, offerte_prefix
    } = req.body;

    db.prepare(`
      UPDATE settings SET
        bedrijfsnaam = ?, naam = ?, adres = ?, postcode = ?, stad = ?,
        email = ?, telefoon = ?, kvk = ?, btw_nummer = ?, iban = ?,
        betalingstermijn = ?, factuur_voettekst = ?,
        standaard_btw_percentage = ?, factuur_prefix = ?, offerte_prefix = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `).run(
      bedrijfsnaam, naam, adres, postcode, stad, email, telefoon,
      kvk, btw_nummer, iban, betalingstermijn, factuur_voettekst,
      standaard_btw_percentage, factuur_prefix, offerte_prefix
    );

    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST logo upload
router.post('/logo', upload.single('logo'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Geen bestand ontvangen' });
    const logoPath = `/uploads/${req.file.filename}`;
    db.prepare('UPDATE settings SET logo_path = ? WHERE id = 1').run(logoPath);
    res.json({ logo_path: logoPath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
