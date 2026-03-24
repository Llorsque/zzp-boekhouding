const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database/db');

// GET alle klanten
router.get('/', (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM klanten';
    let params = [];
    if (search) {
      query += ` WHERE bedrijfsnaam LIKE ? OR contactpersoon LIKE ? OR email LIKE ?`;
      params = [`%${search}%`, `%${search}%`, `%${search}%`];
    }
    query += ' ORDER BY bedrijfsnaam, contactpersoon';
    const klanten = db.prepare(query).all(...params);
    res.json(klanten);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET één klant
router.get('/:id', (req, res) => {
  try {
    const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(req.params.id);
    if (!klant) return res.status(404).json({ error: 'Klant niet gevonden' });
    res.json(klant);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST nieuwe klant
router.post('/', (req, res) => {
  try {
    const id = uuidv4();
    const { bedrijfsnaam, contactpersoon, email, telefoon, adres, postcode, stad, land, kvk, btw_nummer, notities } = req.body;
    db.prepare(`
      INSERT INTO klanten (id, bedrijfsnaam, contactpersoon, email, telefoon, adres, postcode, stad, land, kvk, btw_nummer, notities)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, bedrijfsnaam, contactpersoon, email, telefoon, adres, postcode, stad, land || 'Nederland', kvk, btw_nummer, notities);
    const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(id);
    res.status(201).json(klant);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT klant bijwerken
router.put('/:id', (req, res) => {
  try {
    const { bedrijfsnaam, contactpersoon, email, telefoon, adres, postcode, stad, land, kvk, btw_nummer, notities } = req.body;
    db.prepare(`
      UPDATE klanten SET
        bedrijfsnaam = ?, contactpersoon = ?, email = ?, telefoon = ?,
        adres = ?, postcode = ?, stad = ?, land = ?, kvk = ?, btw_nummer = ?,
        notities = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(bedrijfsnaam, contactpersoon, email, telefoon, adres, postcode, stad, land, kvk, btw_nummer, notities, req.params.id);
    const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(req.params.id);
    res.json(klant);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE klant
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM klanten WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
