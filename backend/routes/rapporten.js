const express = require('express');
const router = express.Router();
const db = require('../database/db');

// BTW aangifte per kwartaal
router.get('/btw/:jaar/:kwartaal', (req, res) => {
  try {
    const { jaar, kwartaal } = req.params;
    const q = parseInt(kwartaal);
    const maanden = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] };
    const m = maanden[q];
    if (!m) return res.status(400).json({ error: 'Ongeldig kwartaal (1-4)' });

    const periodeStart = `${jaar}-${m[0]}-01`;
    const periodeEind = `${jaar}-${m[2]}-31`;

    // Omzet BTW (van betaalde facturen)
    const factuurBTW = db.prepare(`
      SELECT
        SUM(subtotaal) as omzet_excl_btw,
        SUM(btw_bedrag) as omzet_btw,
        SUM(totaal) as omzet_incl_btw,
        COUNT(*) as aantal_facturen
      FROM facturen
      WHERE status IN ('betaald', 'verzonden')
      AND datum >= ? AND datum <= ?
    `).get(periodeStart, periodeEind);

    // Inkoop BTW (aftrekbaar)
    const uitgaafBTW = db.prepare(`
      SELECT
        SUM(bedrag_excl_btw) as kosten_excl_btw,
        SUM(CASE WHEN btw_aftrekbaar = 1 THEN btw_bedrag ELSE 0 END) as aftrekbare_btw,
        SUM(bedrag_incl_btw) as kosten_incl_btw,
        COUNT(*) as aantal_uitgaven
      FROM uitgaven
      WHERE datum >= ? AND datum <= ?
    `).get(periodeStart, periodeEind);

    const omzetBTW = factuurBTW?.omzet_btw || 0;
    const inkooopBTW = uitgaafBTW?.aftrekbare_btw || 0;
    const teBetalen = omzetBTW - inkooopBTW;

    // Rubriek 1: Prestaties binnenland
    const rubrieken = [
      {
        rubriek: '1a',
        omschrijving: 'Leveringen/diensten belast met hoog tarief (21%)',
        bedrag: factuurBTW?.omzet_excl_btw || 0,
        btw: omzetBTW,
      }
    ];

    res.json({
      jaar: parseInt(jaar),
      kwartaal: q,
      periode: `${periodeStart} t/m ${periodeEind}`,
      omzet: {
        excl_btw: factuurBTW?.omzet_excl_btw || 0,
        btw: omzetBTW,
        incl_btw: factuurBTW?.omzet_incl_btw || 0,
        aantal_facturen: factuurBTW?.aantal_facturen || 0,
      },
      kosten: {
        excl_btw: uitgaafBTW?.kosten_excl_btw || 0,
        aftrekbare_btw: inkooopBTW,
        incl_btw: uitgaafBTW?.kosten_incl_btw || 0,
        aantal_uitgaven: uitgaafBTW?.aantal_uitgaven || 0,
      },
      btw_samenvatting: {
        verschuldigde_btw: omzetBTW,
        aftrekbare_voorbelasting: inkooopBTW,
        te_betalen_of_terugvragen: teBetalen,
        te_betalen: teBetalen > 0,
      },
      rubrieken,
      invulinstructies: genereerInvulInstructies(omzetBTW, inkooopBTW, teBetalen, q, jaar),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function genereerInvulInstructies(omzetBTW, inkooopBTW, teBetalen, kwartaal, jaar) {
  const deadline = getAangifteDeadline(parseInt(kwartaal), parseInt(jaar));
  return [
    {
      stap: 1,
      titel: 'Log in op Mijn Belastingdienst',
      beschrijving: 'Ga naar mijnbelastingdienst.nl en log in met DigiD of eHerkenning.'
    },
    {
      stap: 2,
      titel: 'Open de BTW-aangifte',
      beschrijving: `Klik op "Aangifte omzetbelasting" en selecteer het ${kwartaal}e kwartaal ${jaar}.`
    },
    {
      stap: 3,
      titel: 'Vul rubriek 1a in (hoog tarief 21%)',
      beschrijving: `Vul bij "Omzet" in: € ${(omzetBTW / 0.21).toFixed(2)} en bij "Omzetbelasting" € ${omzetBTW.toFixed(2)}.`
    },
    {
      stap: 4,
      titel: 'Vul rubriek 5b in (Voorbelasting)',
      beschrijving: `Vul bij "Voorbelasting (inkoop-BTW)" in: € ${inkooopBTW.toFixed(2)}.`
    },
    {
      stap: 5,
      titel: teBetalen > 0 ? 'Te betalen bedrag' : 'Teruggave',
      beschrijving: teBetalen > 0
        ? `Het te betalen bedrag is € ${teBetalen.toFixed(2)}. Dit moet voor ${deadline} betaald zijn.`
        : `Je krijgt € ${Math.abs(teBetalen).toFixed(2)} terug van de Belastingdienst.`
    },
    {
      stap: 6,
      titel: 'Indienen',
      beschrijving: `Controleer alles en klik op "Versturen". Deadline voor aangifte: ${deadline}.`
    }
  ];
}

function getAangifteDeadline(kwartaal, jaar) {
  const deadlines = { 1: `30 april ${jaar}`, 2: `31 juli ${jaar}`, 3: `31 oktober ${jaar}`, 4: `31 januari ${jaar + 1}` };
  return deadlines[kwartaal] || 'onbekend';
}

// Jaaroverzicht inkomstenbelasting
router.get('/jaar/:jaar', (req, res) => {
  try {
    const { jaar } = req.params;

    const omzet = db.prepare(`
      SELECT SUM(subtotaal) as totaal_omzet, SUM(btw_bedrag) as totaal_btw, COUNT(*) as aantal
      FROM facturen WHERE status IN ('betaald', 'verzonden') AND strftime('%Y', datum) = ?
    `).get(jaar);

    const kosten = db.prepare(`
      SELECT SUM(bedrag_excl_btw) as totaal_kosten, SUM(btw_bedrag) as totaal_inkoop_btw, COUNT(*) as aantal
      FROM uitgaven WHERE strftime('%Y', datum) = ?
    `).get(jaar);

    const kostenPerCategorie = db.prepare(`
      SELECT categorie, SUM(bedrag_excl_btw) as bedrag, COUNT(*) as aantal
      FROM uitgaven WHERE strftime('%Y', datum) = ?
      GROUP BY categorie ORDER BY bedrag DESC
    `).all(jaar);

    const omzetPerKwartaal = db.prepare(`
      SELECT
        CASE
          WHEN strftime('%m', datum) IN ('01','02','03') THEN 1
          WHEN strftime('%m', datum) IN ('04','05','06') THEN 2
          WHEN strftime('%m', datum) IN ('07','08','09') THEN 3
          ELSE 4
        END as kwartaal,
        SUM(subtotaal) as omzet,
        SUM(btw_bedrag) as btw,
        COUNT(*) as facturen
      FROM facturen
      WHERE status IN ('betaald', 'verzonden') AND strftime('%Y', datum) = ?
      GROUP BY kwartaal ORDER BY kwartaal
    `).all(jaar);

    const totaalOmzet = omzet?.totaal_omzet || 0;
    const totaalKosten = kosten?.totaal_kosten || 0;
    const winst = totaalOmzet - totaalKosten;

    // MKB winstvrijstelling (14% van de winst na aftrek ondernemersaftrek)
    const mkbVrijstelling = Math.max(0, winst * 0.14);
    const belesteWinst = Math.max(0, winst - mkbVrijstelling);

    res.json({
      jaar: parseInt(jaar),
      omzet: {
        excl_btw: totaalOmzet,
        btw: omzet?.totaal_btw || 0,
        aantal_facturen: omzet?.aantal || 0,
      },
      kosten: {
        excl_btw: totaalKosten,
        inkoop_btw: kosten?.totaal_inkoop_btw || 0,
        aantal_uitgaven: kosten?.aantal || 0,
        per_categorie: kostenPerCategorie,
      },
      winst_verlies: {
        bruto_winst: winst,
        mkb_winstvrijstelling: mkbVrijstelling,
        belastbare_winst: belesteWinst,
      },
      per_kwartaal: omzetPerKwartaal,
      inkomstenbelasting_info: {
        bericht: 'Dit is een indicatie. Raadpleeg een belastingadviseur voor uw definitieve aangifte.',
        stappen: [
          'Ga naar mijnbelastingdienst.nl',
          'Klik op "Belasting aangifte inkomstenbelasting"',
          `Vul de winst uit onderneming in: € ${winst.toFixed(2)}`,
          `MKB-winstvrijstelling (14%): € ${mkbVrijstelling.toFixed(2)}`,
          `Belastbare winst: € ${belesteWinst.toFixed(2)}`,
          'Vergeet ook uw zelfstandigenaftrek en startersaftrek (indien van toepassing) niet!'
        ]
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard statistieken
router.get('/dashboard', (req, res) => {
  try {
    const huidigJaar = new Date().getFullYear();
    const huidigeMaand = String(new Date().getMonth() + 1).padStart(2, '0');

    const omzetJaar = db.prepare(`
      SELECT COALESCE(SUM(subtotaal), 0) as totaal FROM facturen
      WHERE status IN ('betaald','verzonden') AND strftime('%Y', datum) = ?
    `).get(String(huidigJaar));

    const openstaand = db.prepare(`
      SELECT COALESCE(SUM(totaal), 0) as totaal, COUNT(*) as aantal FROM facturen
      WHERE status = 'verzonden'
    `).get();

    const teLaat = db.prepare(`
      SELECT COUNT(*) as aantal FROM facturen
      WHERE status = 'verzonden' AND vervaldatum < date('now')
    `).get();

    const kostenJaar = db.prepare(`
      SELECT COALESCE(SUM(bedrag_excl_btw), 0) as totaal FROM uitgaven
      WHERE strftime('%Y', datum) = ?
    `).get(String(huidigJaar));

    const recenteFacturen = db.prepare(`
      SELECT f.*, k.bedrijfsnaam as klant_naam FROM facturen f
      LEFT JOIN klanten k ON f.klant_id = k.id
      ORDER BY f.created_at DESC LIMIT 5
    `).all();

    const kwartaal = Math.ceil(parseInt(huidigeMaand) / 3);
    const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] };
    const btwKwartaal = db.prepare(`
      SELECT COALESCE(SUM(btw_bedrag), 0) as btw FROM facturen
      WHERE status IN ('betaald','verzonden') AND strftime('%m', datum) IN (?,?,?)
      AND strftime('%Y', datum) = ?
    `).get(...m[kwartaal], String(huidigJaar));

    res.json({
      omzet_dit_jaar: omzetJaar.totaal,
      openstaande_facturen: { totaal: openstaand.totaal, aantal: openstaand.aantal },
      te_laat: teLaat.aantal,
      kosten_dit_jaar: kostenJaar.totaal,
      winst_dit_jaar: omzetJaar.totaal - kostenJaar.totaal,
      btw_huidig_kwartaal: btwKwartaal.btw,
      recente_facturen: recenteFacturen.map(f => ({
        ...f, regels: JSON.parse(f.regels), klant_snapshot: JSON.parse(f.klant_snapshot)
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
