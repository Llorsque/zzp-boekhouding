const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database/db');

function getBedragTotalen(regels) {
  let subtotaal = 0, btw_bedrag = 0;
  for (const regel of regels) {
    const bedrag = regel.aantal * regel.prijs_per_eenheid;
    const btw = bedrag * (regel.btw_percentage / 100);
    subtotaal += bedrag;
    btw_bedrag += btw;
  }
  return { subtotaal, btw_bedrag, totaal: subtotaal + btw_bedrag };
}

function getVolgnummer() {
  const s = db.prepare('SELECT offerte_prefix, offerte_volgnummer FROM settings WHERE id = 1').get();
  const nummer = `${s.offerte_prefix}${String(s.offerte_volgnummer).padStart(4, '0')}`;
  db.prepare('UPDATE settings SET offerte_volgnummer = offerte_volgnummer + 1 WHERE id = 1').run();
  return nummer;
}

router.get('/', (req, res) => {
  try {
    const offertes = db.prepare('SELECT o.*, k.bedrijfsnaam as klant_naam FROM offertes o LEFT JOIN klanten k ON o.klant_id = k.id ORDER BY o.datum DESC').all();
    res.json(offertes.map(o => ({ ...o, regels: JSON.parse(o.regels), klant_snapshot: JSON.parse(o.klant_snapshot) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const o = db.prepare('SELECT * FROM offertes WHERE id = ?').get(req.params.id);
    if (!o) return res.status(404).json({ error: 'Offerte niet gevonden' });
    res.json({ ...o, regels: JSON.parse(o.regels), klant_snapshot: JSON.parse(o.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', (req, res) => {
  try {
    const id = uuidv4();
    const { klant_id, datum, geldig_tot, regels, notities, voettekst, status } = req.body;

    let klant_snapshot = {};
    if (klant_id) {
      const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(klant_id);
      if (klant) klant_snapshot = klant;
    }

    const offertenummer = getVolgnummer();
    const totalen = getBedragTotalen(regels || []);

    db.prepare(`
      INSERT INTO offertes (id, offertenummer, klant_id, klant_snapshot, datum, geldig_tot, status, regels, subtotaal, btw_bedrag, totaal, notities, voettekst)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, offertenummer, klant_id || null, JSON.stringify(klant_snapshot), datum, geldig_tot, status || 'concept',
      JSON.stringify(regels || []), totalen.subtotaal, totalen.btw_bedrag, totalen.totaal, notities, voettekst);

    const offerte = db.prepare('SELECT * FROM offertes WHERE id = ?').get(id);
    res.status(201).json({ ...offerte, regels: JSON.parse(offerte.regels), klant_snapshot: JSON.parse(offerte.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { klant_id, datum, geldig_tot, regels, notities, voettekst, status } = req.body;
    const huidig = db.prepare('SELECT * FROM offertes WHERE id = ?').get(req.params.id);
    if (!huidig) return res.status(404).json({ error: 'Offerte niet gevonden' });

    let klant_snapshot = JSON.parse(huidig.klant_snapshot);
    if (klant_id) {
      const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(klant_id);
      if (klant) klant_snapshot = klant;
    }

    const totalen = getBedragTotalen(regels || JSON.parse(huidig.regels));

    db.prepare(`
      UPDATE offertes SET klant_id=?, klant_snapshot=?, datum=?, geldig_tot=?, status=?,
        regels=?, subtotaal=?, btw_bedrag=?, totaal=?, notities=?, voettekst=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=?
    `).run(klant_id || huidig.klant_id, JSON.stringify(klant_snapshot), datum || huidig.datum,
      geldig_tot || huidig.geldig_tot, status || huidig.status,
      JSON.stringify(regels || JSON.parse(huidig.regels)),
      totalen.subtotaal, totalen.btw_bedrag, totalen.totaal, notities, voettekst, req.params.id);

    const offerte = db.prepare('SELECT * FROM offertes WHERE id = ?').get(req.params.id);
    res.json({ ...offerte, regels: JSON.parse(offerte.regels), klant_snapshot: JSON.parse(offerte.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Converteer offerte naar factuur
router.post('/:id/naar-factuur', (req, res) => {
  try {
    const offerte = db.prepare('SELECT * FROM offertes WHERE id = ?').get(req.params.id);
    if (!offerte) return res.status(404).json({ error: 'Offerte niet gevonden' });

    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    const factuurId = uuidv4();
    const factuurnummer = (() => {
      const nummer = `${settings.factuur_prefix}${String(settings.factuur_volgnummer).padStart(4, '0')}`;
      db.prepare('UPDATE settings SET factuur_volgnummer = factuur_volgnummer + 1 WHERE id = 1').run();
      return nummer;
    })();

    const datum = new Date().toISOString().split('T')[0];
    const vervaldatum = new Date(Date.now() + settings.betalingstermijn * 86400000).toISOString().split('T')[0];

    db.prepare(`
      INSERT INTO facturen (id, factuurnummer, klant_id, klant_snapshot, datum, vervaldatum, status, regels, subtotaal, btw_bedrag, totaal, notities, voettekst, offerte_id)
      VALUES (?, ?, ?, ?, ?, ?, 'concept', ?, ?, ?, ?, ?, ?, ?)
    `).run(factuurId, factuurnummer, offerte.klant_id, offerte.klant_snapshot, datum, vervaldatum,
      offerte.regels, offerte.subtotaal, offerte.btw_bedrag, offerte.totaal, offerte.notities,
      settings.factuur_voettekst, offerte.id);

    db.prepare("UPDATE offertes SET status = 'geaccepteerd', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(offerte.id);

    const factuur = db.prepare('SELECT * FROM facturen WHERE id = ?').get(factuurId);
    res.json({ ...factuur, regels: JSON.parse(factuur.regels), klant_snapshot: JSON.parse(factuur.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM offertes WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
