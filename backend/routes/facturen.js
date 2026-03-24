const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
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
  const s = db.prepare('SELECT factuur_prefix, factuur_volgnummer FROM settings WHERE id = 1').get();
  const nummer = `${s.factuur_prefix}${String(s.factuur_volgnummer).padStart(4, '0')}`;
  db.prepare('UPDATE settings SET factuur_volgnummer = factuur_volgnummer + 1 WHERE id = 1').run();
  return nummer;
}

// GET alle facturen
router.get('/', (req, res) => {
  try {
    const { status, klant_id, jaar, kwartaal } = req.query;
    let query = 'SELECT f.*, k.bedrijfsnaam as klant_naam FROM facturen f LEFT JOIN klanten k ON f.klant_id = k.id WHERE 1=1';
    const params = [];

    if (status) { query += ' AND f.status = ?'; params.push(status); }
    if (klant_id) { query += ' AND f.klant_id = ?'; params.push(klant_id); }
    if (jaar) { query += ' AND strftime("%Y", f.datum) = ?'; params.push(String(jaar)); }
    if (kwartaal) {
      const q = parseInt(kwartaal);
      const maanden = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] };
      const m = maanden[q];
      query += ` AND strftime("%m", f.datum) IN (?,?,?)`;
      params.push(...m);
    }
    query += ' ORDER BY f.datum DESC';
    const facturen = db.prepare(query).all(...params);
    res.json(facturen.map(f => ({ ...f, regels: JSON.parse(f.regels), klant_snapshot: JSON.parse(f.klant_snapshot) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET één factuur
router.get('/:id', (req, res) => {
  try {
    const f = db.prepare('SELECT * FROM facturen WHERE id = ?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Factuur niet gevonden' });
    res.json({ ...f, regels: JSON.parse(f.regels), klant_snapshot: JSON.parse(f.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST nieuwe factuur
router.post('/', (req, res) => {
  try {
    const id = uuidv4();
    const { klant_id, datum, vervaldatum, regels, notities, voettekst, status, offerte_id } = req.body;

    let klant_snapshot = {};
    if (klant_id) {
      const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(klant_id);
      if (klant) klant_snapshot = klant;
    } else if (req.body.klant_snapshot) {
      klant_snapshot = req.body.klant_snapshot;
    }

    const factuurnummer = status === 'concept' ? `CONCEPT-${Date.now()}` : getVolgnummer();
    const totalen = getBedragTotalen(regels || []);
    const settings = db.prepare('SELECT factuur_voettekst, betalingstermijn FROM settings WHERE id = 1').get();

    db.prepare(`
      INSERT INTO facturen (id, factuurnummer, klant_id, klant_snapshot, datum, vervaldatum, status, regels, subtotaal, btw_bedrag, totaal, notities, voettekst, offerte_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, factuurnummer, klant_id || null, JSON.stringify(klant_snapshot),
      datum, vervaldatum, status || 'concept',
      JSON.stringify(regels || []),
      totalen.subtotaal, totalen.btw_bedrag, totalen.totaal,
      notities,
      voettekst || (settings.factuur_voettekst || '').replace('{termijn}', settings.betalingstermijn),
      offerte_id || null
    );

    const factuur = db.prepare('SELECT * FROM facturen WHERE id = ?').get(id);
    res.status(201).json({ ...factuur, regels: JSON.parse(factuur.regels), klant_snapshot: JSON.parse(factuur.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT factuur bijwerken
router.put('/:id', (req, res) => {
  try {
    const { klant_id, datum, vervaldatum, regels, notities, voettekst, status, betaald_op } = req.body;
    const huidig = db.prepare('SELECT * FROM facturen WHERE id = ?').get(req.params.id);
    if (!huidig) return res.status(404).json({ error: 'Factuur niet gevonden' });

    let klant_snapshot = JSON.parse(huidig.klant_snapshot);
    if (klant_id) {
      const klant = db.prepare('SELECT * FROM klanten WHERE id = ?').get(klant_id);
      if (klant) klant_snapshot = klant;
    }

    // Genereer factuurnummer als van concept naar verzonden
    let factuurnummer = huidig.factuurnummer;
    if (status && status !== 'concept' && huidig.status === 'concept' && factuurnummer.startsWith('CONCEPT')) {
      factuurnummer = getVolgnummer();
    }

    const totalen = getBedragTotalen(regels || JSON.parse(huidig.regels));

    db.prepare(`
      UPDATE facturen SET
        klant_id = ?, klant_snapshot = ?, datum = ?, vervaldatum = ?,
        status = ?, betaald_op = ?, regels = ?, subtotaal = ?, btw_bedrag = ?,
        totaal = ?, notities = ?, voettekst = ?, factuurnummer = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      klant_id || huidig.klant_id, JSON.stringify(klant_snapshot),
      datum || huidig.datum, vervaldatum || huidig.vervaldatum,
      status || huidig.status, betaald_op || huidig.betaald_op,
      JSON.stringify(regels || JSON.parse(huidig.regels)),
      totalen.subtotaal, totalen.btw_bedrag, totalen.totaal,
      notities, voettekst, factuurnummer, req.params.id
    );

    const factuur = db.prepare('SELECT * FROM facturen WHERE id = ?').get(req.params.id);
    res.json({ ...factuur, regels: JSON.parse(factuur.regels), klant_snapshot: JSON.parse(factuur.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH markeer betaald
router.patch('/:id/betaald', (req, res) => {
  try {
    const { betaald_op } = req.body;
    db.prepare(`
      UPDATE facturen SET status = 'betaald', betaald_op = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(betaald_op || new Date().toISOString().split('T')[0], req.params.id);
    const factuur = db.prepare('SELECT * FROM facturen WHERE id = ?').get(req.params.id);
    res.json({ ...factuur, regels: JSON.parse(factuur.regels), klant_snapshot: JSON.parse(factuur.klant_snapshot) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE factuur
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM facturen WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET factuur als PDF
router.get('/:id/pdf', (req, res) => {
  try {
    const factuur = db.prepare('SELECT * FROM facturen WHERE id = ?').get(req.params.id);
    if (!factuur) return res.status(404).json({ error: 'Factuur niet gevonden' });

    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
    const regels = JSON.parse(factuur.regels);
    const klant = JSON.parse(factuur.klant_snapshot);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="factuur-${factuur.factuurnummer}.pdf"`);
    doc.pipe(res);

    // Kleuren
    const blauw = '#1e40af';
    const grijs = '#6b7280';
    const lichtgrijs = '#f3f4f6';
    const zwart = '#111827';

    // Header achtergrond
    doc.rect(0, 0, doc.page.width, 120).fill(blauw);

    // Logo of bedrijfsnaam in header
    if (settings.logo_path) {
      const logoFile = path.join(__dirname, '..', 'data', settings.logo_path.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(logoFile)) {
        doc.image(logoFile, 50, 20, { height: 60, fit: [150, 60] });
      }
    }

    doc.fillColor('white').fontSize(22).font('Helvetica-Bold')
      .text(settings.bedrijfsnaam || 'Uw Bedrijf', settings.logo_path ? 210 : 50, 30);
    doc.fontSize(9).font('Helvetica')
      .text(`${settings.adres || ''} | ${settings.postcode || ''} ${settings.stad || ''}`, settings.logo_path ? 210 : 50, 58)
      .text(`${settings.email || ''} | ${settings.telefoon || ''}`, settings.logo_path ? 210 : 50, 71)
      .text(`KvK: ${settings.kvk || ''} | BTW: ${settings.btw_nummer || ''} | IBAN: ${settings.iban || ''}`, settings.logo_path ? 210 : 50, 84);

    // Factuur titel rechts
    doc.fontSize(28).font('Helvetica-Bold').fillColor('white')
      .text('FACTUUR', 350, 30, { width: 200, align: 'right' });
    doc.fontSize(11).font('Helvetica')
      .text(factuur.factuurnummer, 350, 65, { width: 200, align: 'right' });

    // Factuurgegevens blok
    doc.fillColor(zwart).fontSize(9).font('Helvetica');
    const col1x = 50, col2x = 320;
    let y = 145;

    // Klantgegevens
    doc.fontSize(10).font('Helvetica-Bold').fillColor(blauw).text('FACTUUR AAN', col1x, y);
    y += 16;
    doc.fillColor(zwart).fontSize(10).font('Helvetica-Bold')
      .text(klant.bedrijfsnaam || klant.contactpersoon || 'Onbekend', col1x, y);
    y += 15;
    doc.fontSize(9).font('Helvetica').fillColor(grijs);
    if (klant.contactpersoon && klant.bedrijfsnaam) { doc.text(klant.contactpersoon, col1x, y); y += 13; }
    if (klant.adres) { doc.text(klant.adres, col1x, y); y += 13; }
    if (klant.postcode || klant.stad) { doc.text(`${klant.postcode || ''} ${klant.stad || ''}`, col1x, y); y += 13; }
    if (klant.btw_nummer) { doc.text(`BTW: ${klant.btw_nummer}`, col1x, y); y += 13; }

    // Factuurinfo rechts
    let ry = 145;
    const infoItems = [
      ['Factuurnummer', factuur.factuurnummer],
      ['Factuurdatum', new Date(factuur.datum).toLocaleDateString('nl-NL')],
      ['Vervaldatum', new Date(factuur.vervaldatum).toLocaleDateString('nl-NL')],
      ['Status', factuur.status.toUpperCase()],
    ];
    for (const [label, value] of infoItems) {
      doc.fontSize(9).font('Helvetica-Bold').fillColor(grijs).text(label + ':', col2x, ry, { width: 110 });
      doc.fontSize(9).font('Helvetica').fillColor(zwart).text(value, col2x + 115, ry, { width: 130 });
      ry += 16;
    }

    // Tabel header
    const tableY = Math.max(y, ry) + 20;
    doc.rect(col1x, tableY, doc.page.width - 100, 22).fill(blauw);
    doc.fillColor('white').fontSize(9).font('Helvetica-Bold');
    doc.text('Omschrijving', col1x + 8, tableY + 6, { width: 230 });
    doc.text('Aantal', col1x + 248, tableY + 6, { width: 50, align: 'right' });
    doc.text('Prijs', col1x + 308, tableY + 6, { width: 60, align: 'right' });
    doc.text('BTW%', col1x + 378, tableY + 6, { width: 40, align: 'right' });
    doc.text('Totaal', col1x + 424, tableY + 6, { width: 70, align: 'right' });

    // Tabel regels
    let rowY = tableY + 22;
    for (let i = 0; i < regels.length; i++) {
      const r = regels[i];
      const bedrag = r.aantal * r.prijs_per_eenheid;
      if (i % 2 === 1) doc.rect(col1x, rowY, doc.page.width - 100, 22).fill(lichtgrijs);
      doc.fillColor(zwart).fontSize(9).font('Helvetica');
      doc.text(r.omschrijving || '', col1x + 8, rowY + 6, { width: 230 });
      doc.text(String(r.aantal), col1x + 248, rowY + 6, { width: 50, align: 'right' });
      doc.text(`€ ${r.prijs_per_eenheid.toFixed(2)}`, col1x + 308, rowY + 6, { width: 60, align: 'right' });
      doc.text(`${r.btw_percentage}%`, col1x + 378, rowY + 6, { width: 40, align: 'right' });
      doc.text(`€ ${bedrag.toFixed(2)}`, col1x + 424, rowY + 6, { width: 70, align: 'right' });
      rowY += 22;
    }

    // Totalen
    rowY += 10;
    const totaalX = col1x + 330;
    const totaalW = 160;
    doc.moveTo(totaalX, rowY).lineTo(col1x + doc.page.width - 100, rowY).strokeColor(lichtgrijs).lineWidth(1).stroke();
    rowY += 8;

    const totaalRijen = [
      ['Subtotaal', `€ ${factuur.subtotaal.toFixed(2)}`],
      ['BTW', `€ ${factuur.btw_bedrag.toFixed(2)}`],
    ];
    for (const [label, val] of totaalRijen) {
      doc.fontSize(9).font('Helvetica').fillColor(grijs).text(label, totaalX, rowY, { width: 90 });
      doc.fillColor(zwart).text(val, totaalX + 90, rowY, { width: 70, align: 'right' });
      rowY += 16;
    }

    // Totaal regel
    doc.rect(totaalX - 5, rowY - 2, totaalW + 5, 22).fill(blauw);
    doc.fontSize(11).font('Helvetica-Bold').fillColor('white')
      .text('TOTAAL', totaalX, rowY + 4, { width: 90 })
      .text(`€ ${factuur.totaal.toFixed(2)}`, totaalX + 90, rowY + 4, { width: 70, align: 'right' });

    // Notities
    if (factuur.notities) {
      rowY += 40;
      doc.fontSize(9).font('Helvetica-Bold').fillColor(blauw).text('NOTITIES', col1x, rowY);
      rowY += 14;
      doc.fontSize(9).font('Helvetica').fillColor(grijs).text(factuur.notities, col1x, rowY, { width: 400 });
    }

    // Voettekst
    const footerY = doc.page.height - 80;
    doc.rect(0, footerY, doc.page.width, 80).fill(lichtgrijs);
    doc.fillColor(grijs).fontSize(8).font('Helvetica')
      .text(factuur.voettekst || '', col1x, footerY + 15, { width: doc.page.width - 100, align: 'center' });
    doc.text(`${settings.bedrijfsnaam} | KvK: ${settings.kvk} | BTW: ${settings.btw_nummer} | IBAN: ${settings.iban}`,
      col1x, footerY + 40, { width: doc.page.width - 100, align: 'center' });

    doc.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
