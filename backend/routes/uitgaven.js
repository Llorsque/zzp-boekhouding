const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/db');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'data', 'uploads', 'bonnetjes');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const CATEGORIEEN = [
  'kantoorbenodigdheden', 'software_abonnementen', 'hardware', 'transport_reiskosten',
  'marketing_reclame', 'opleiding_cursus', 'telefoon_internet', 'bank_verzekering',
  'inhuur_freelance', 'overig'
];

router.get('/categorieen', (req, res) => res.json(CATEGORIEEN));

router.get('/', (req, res) => {
  try {
    const { jaar, kwartaal, categorie } = req.query;
    let query = 'SELECT * FROM uitgaven WHERE 1=1';
    const params = [];
    if (jaar) { query += ' AND strftime("%Y", datum) = ?'; params.push(String(jaar)); }
    if (kwartaal) {
      const q = parseInt(kwartaal);
      const maanden = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] };
      query += ` AND strftime("%m", datum) IN (?,?,?)`;
      params.push(...maanden[q]);
    }
    if (categorie) { query += ' AND categorie = ?'; params.push(categorie); }
    query += ' ORDER BY datum DESC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const u = db.prepare('SELECT * FROM uitgaven WHERE id = ?').get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Uitgave niet gevonden' });
    res.json(u);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', upload.single('bijlage'), (req, res) => {
  try {
    const id = uuidv4();
    const { datum, omschrijving, leverancier, categorie, bedrag_excl_btw, btw_percentage, btw_aftrekbaar, notities } = req.body;
    const btwPerc = parseFloat(btw_percentage) || 0;
    const btwBedrag = parseFloat(bedrag_excl_btw) * (btwPerc / 100);
    const bijlage = req.file ? `/uploads/bonnetjes/${req.file.filename}` : null;

    db.prepare(`
      INSERT INTO uitgaven (id, datum, omschrijving, leverancier, categorie, bedrag_excl_btw, btw_percentage, btw_bedrag, bedrag_incl_btw, btw_aftrekbaar, bijlage_path, notities)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, datum, omschrijving, leverancier, categorie || 'overig',
      parseFloat(bedrag_excl_btw), btwPerc, btwBedrag,
      parseFloat(bedrag_excl_btw) + btwBedrag,
      btw_aftrekbaar === 'false' ? 0 : 1, bijlage, notities);

    res.status(201).json(db.prepare('SELECT * FROM uitgaven WHERE id = ?').get(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', upload.single('bijlage'), (req, res) => {
  try {
    const { datum, omschrijving, leverancier, categorie, bedrag_excl_btw, btw_percentage, btw_aftrekbaar, notities } = req.body;
    const btwPerc = parseFloat(btw_percentage) || 0;
    const btwBedrag = parseFloat(bedrag_excl_btw) * (btwPerc / 100);
    const huidig = db.prepare('SELECT * FROM uitgaven WHERE id = ?').get(req.params.id);
    const bijlage = req.file ? `/uploads/bonnetjes/${req.file.filename}` : huidig?.bijlage_path;

    db.prepare(`
      UPDATE uitgaven SET datum=?, omschrijving=?, leverancier=?, categorie=?, bedrag_excl_btw=?,
        btw_percentage=?, btw_bedrag=?, bedrag_incl_btw=?, btw_aftrekbaar=?, bijlage_path=?,
        notities=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(datum, omschrijving, leverancier, categorie, parseFloat(bedrag_excl_btw), btwPerc, btwBedrag,
      parseFloat(bedrag_excl_btw) + btwBedrag, btw_aftrekbaar === 'false' ? 0 : 1, bijlage, notities, req.params.id);

    res.json(db.prepare('SELECT * FROM uitgaven WHERE id = ?').get(req.params.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM uitgaven WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
