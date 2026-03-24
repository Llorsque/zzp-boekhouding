import { v4 as uuidv4 } from 'uuid'

// Generieke CRUD voor localStorage
function getAll(key) {
  try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] }
}
function saveAll(key, items) {
  localStorage.setItem(key, JSON.stringify(items))
}

// Settings
export const settingsStore = {
  get() {
    const defaults = {
      bedrijfsnaam: '', naam: '', adres: '', postcode: '', stad: '',
      email: '', telefoon: '', kvk: '', btw_nummer: '', iban: '',
      logo_path: null, factuur_prefix: 'F', factuur_volgnummer: 1,
      offerte_prefix: 'O', offerte_volgnummer: 1, betalingstermijn: 30,
      factuur_voettekst: 'Betaling binnen {termijn} dagen na factuurdatum. Bedankt voor uw opdracht!',
      standaard_btw_percentage: 21,
    }
    try {
      const saved = JSON.parse(localStorage.getItem('settings') || '{}')
      return { ...defaults, ...saved }
    } catch { return defaults }
  },
  save(data) {
    const current = this.get()
    const updated = { ...current, ...data }
    localStorage.setItem('settings', JSON.stringify(updated))
    return updated
  },
  getVolgnummer(type) {
    const s = this.get()
    const key = type === 'factuur' ? 'factuur_volgnummer' : 'offerte_volgnummer'
    const prefix = type === 'factuur' ? s.factuur_prefix : s.offerte_prefix
    const nummer = `${prefix}${String(s[key]).padStart(4, '0')}`
    this.save({ [key]: s[key] + 1 })
    return nummer
  }
}

// Klanten
export const klantenStore = {
  getAll(search) {
    let items = getAll('klanten')
    if (search) {
      const q = search.toLowerCase()
      items = items.filter(k =>
        [k.bedrijfsnaam, k.contactpersoon, k.email].some(v => v?.toLowerCase().includes(q))
      )
    }
    return items.sort((a, b) => (a.bedrijfsnaam || a.contactpersoon || '').localeCompare(b.bedrijfsnaam || b.contactpersoon || ''))
  },
  get(id) { return getAll('klanten').find(k => k.id === id) || null },
  create(data) {
    const items = getAll('klanten')
    const item = { ...data, id: uuidv4(), land: data.land || 'Nederland', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    saveAll('klanten', [...items, item])
    return item
  },
  update(id, data) {
    const items = getAll('klanten')
    const idx = items.findIndex(k => k.id === id)
    if (idx === -1) throw new Error('Klant niet gevonden')
    items[idx] = { ...items[idx], ...data, updated_at: new Date().toISOString() }
    saveAll('klanten', items)
    return items[idx]
  },
  delete(id) {
    saveAll('klanten', getAll('klanten').filter(k => k.id !== id))
  }
}

// Facturen
export const facturenStore = {
  getAll(filters = {}) {
    let items = getAll('facturen')
    if (filters.status) items = items.filter(f => f.status === filters.status)
    if (filters.klant_id) items = items.filter(f => f.klant_id === filters.klant_id)
    if (filters.jaar) items = items.filter(f => f.datum?.startsWith(filters.jaar))
    if (filters.kwartaal) {
      const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] }[filters.kwartaal]
      items = items.filter(f => m.includes(f.datum?.slice(5, 7)))
    }
    return items.sort((a, b) => b.datum?.localeCompare(a.datum))
  },
  get(id) { return getAll('facturen').find(f => f.id === id) || null },
  create(data) {
    const items = getAll('facturen')
    const s = settingsStore.get()
    let factuurnummer = data.factuurnummer
    if (!factuurnummer) {
      factuurnummer = data.status === 'concept' ? `CONCEPT-${Date.now()}` : settingsStore.getVolgnummer('factuur')
    }
    const totalen = berekenTotalen(data.regels || [])
    const item = {
      ...data, id: uuidv4(), factuurnummer, ...totalen,
      voettekst: data.voettekst || (s.factuur_voettekst || '').replace('{termijn}', s.betalingstermijn),
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }
    saveAll('facturen', [...items, item])
    return item
  },
  update(id, data) {
    const items = getAll('facturen')
    const idx = items.findIndex(f => f.id === id)
    if (idx === -1) throw new Error('Factuur niet gevonden')
    const huidig = items[idx]
    // Genereer factuurnummer als van concept naar verzonden
    let factuurnummer = huidig.factuurnummer
    if (data.status && data.status !== 'concept' && huidig.status === 'concept' && factuurnummer.startsWith('CONCEPT')) {
      factuurnummer = settingsStore.getVolgnummer('factuur')
    }
    const regels = data.regels || huidig.regels
    const totalen = berekenTotalen(regels)
    items[idx] = { ...huidig, ...data, factuurnummer, ...totalen, updated_at: new Date().toISOString() }
    saveAll('facturen', items)
    return items[idx]
  },
  markeerBetaald(id, betaald_op) {
    return this.update(id, { status: 'betaald', betaald_op: betaald_op || vandaag() })
  },
  delete(id) {
    saveAll('facturen', getAll('facturen').filter(f => f.id !== id))
  }
}

// Offertes
export const offertesStore = {
  getAll() {
    return getAll('offertes').sort((a, b) => b.datum?.localeCompare(a.datum))
  },
  get(id) { return getAll('offertes').find(o => o.id === id) || null },
  create(data) {
    const items = getAll('offertes')
    const offertenummer = settingsStore.getVolgnummer('offerte')
    const totalen = berekenTotalen(data.regels || [])
    const item = { ...data, id: uuidv4(), offertenummer, ...totalen, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    saveAll('offertes', [...items, item])
    return item
  },
  update(id, data) {
    const items = getAll('offertes')
    const idx = items.findIndex(o => o.id === id)
    if (idx === -1) throw new Error('Offerte niet gevonden')
    const totalen = berekenTotalen(data.regels || items[idx].regels)
    items[idx] = { ...items[idx], ...data, ...totalen, updated_at: new Date().toISOString() }
    saveAll('offertes', items)
    return items[idx]
  },
  naarFactuur(id) {
    const offerte = this.get(id)
    if (!offerte) throw new Error('Offerte niet gevonden')
    const s = settingsStore.get()
    const factuur = facturenStore.create({
      klant_id: offerte.klant_id,
      klant_snapshot: offerte.klant_snapshot,
      datum: vandaag(),
      vervaldatum: addDagen(s.betalingstermijn),
      status: 'concept',
      regels: offerte.regels,
      notities: offerte.notities,
      offerte_id: offerte.id,
    })
    this.update(id, { status: 'geaccepteerd' })
    return factuur
  },
  delete(id) {
    saveAll('offertes', getAll('offertes').filter(o => o.id !== id))
  }
}

// Uitgaven
export const uitgavenStore = {
  getAll(filters = {}) {
    let items = getAll('uitgaven')
    if (filters.jaar) items = items.filter(u => u.datum?.startsWith(filters.jaar))
    if (filters.kwartaal) {
      const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] }[filters.kwartaal]
      items = items.filter(u => m.includes(u.datum?.slice(5, 7)))
    }
    if (filters.categorie) items = items.filter(u => u.categorie === filters.categorie)
    return items.sort((a, b) => b.datum?.localeCompare(a.datum))
  },
  get(id) { return getAll('uitgaven').find(u => u.id === id) || null },
  create(data) {
    const items = getAll('uitgaven')
    const btwBedrag = (parseFloat(data.bedrag_excl_btw) || 0) * ((parseFloat(data.btw_percentage) || 0) / 100)
    const item = {
      ...data, id: uuidv4(),
      btw_bedrag: btwBedrag,
      bedrag_incl_btw: (parseFloat(data.bedrag_excl_btw) || 0) + btwBedrag,
      btw_aftrekbaar: data.btw_aftrekbaar !== false ? 1 : 0,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    }
    saveAll('uitgaven', [...items, item])
    return item
  },
  update(id, data) {
    const items = getAll('uitgaven')
    const idx = items.findIndex(u => u.id === id)
    if (idx === -1) throw new Error('Uitgave niet gevonden')
    const btwBedrag = (parseFloat(data.bedrag_excl_btw) || 0) * ((parseFloat(data.btw_percentage) || 0) / 100)
    items[idx] = {
      ...items[idx], ...data,
      btw_bedrag: btwBedrag,
      bedrag_incl_btw: (parseFloat(data.bedrag_excl_btw) || 0) + btwBedrag,
      updated_at: new Date().toISOString()
    }
    saveAll('uitgaven', items)
    return items[idx]
  },
  delete(id) {
    saveAll('uitgaven', getAll('uitgaven').filter(u => u.id !== id))
  }
}

// Rapport helpers
export const rapportenStore = {
  dashboard() {
    const jaar = String(new Date().getFullYear())
    const kwartaal = Math.ceil((new Date().getMonth() + 1) / 3)

    const facturen = facturenStore.getAll()
    const uitgaven = uitgavenStore.getAll()

    const omzetJaar = facturen.filter(f => ['betaald','verzonden'].includes(f.status) && f.datum?.startsWith(jaar))
      .reduce((s, f) => s + (f.subtotaal || 0), 0)

    const openstaand = facturen.filter(f => f.status === 'verzonden')
    const teLaat = facturen.filter(f => f.status === 'verzonden' && f.vervaldatum < vandaag()).length
    const kostenJaar = uitgaven.filter(u => u.datum?.startsWith(jaar)).reduce((s, u) => s + (u.bedrag_excl_btw || 0), 0)

    const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] }[kwartaal]
    const btwKwartaal = facturen
      .filter(f => ['betaald','verzonden'].includes(f.status) && f.datum?.startsWith(jaar) && m.includes(f.datum?.slice(5, 7)))
      .reduce((s, f) => s + (f.btw_bedrag || 0), 0)

    const recenteFacturen = [...facturen].sort((a, b) => b.created_at?.localeCompare(a.created_at)).slice(0, 5)

    return {
      omzet_dit_jaar: omzetJaar,
      winst_dit_jaar: omzetJaar - kostenJaar,
      openstaande_facturen: { totaal: openstaand.reduce((s, f) => s + (f.totaal || 0), 0), aantal: openstaand.length },
      te_laat: teLaat,
      kosten_dit_jaar: kostenJaar,
      btw_huidig_kwartaal: btwKwartaal,
      recente_facturen: recenteFacturen,
    }
  },

  btwAangifte(jaar, kwartaal) {
    const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] }[kwartaal]
    const facturen = facturenStore.getAll().filter(f =>
      ['betaald','verzonden'].includes(f.status) && f.datum?.startsWith(jaar) && m.includes(f.datum?.slice(5, 7))
    )
    const uitg = uitgavenStore.getAll().filter(u => u.datum?.startsWith(jaar) && m.includes(u.datum?.slice(5, 7)))

    const omzetExcl = facturen.reduce((s, f) => s + (f.subtotaal || 0), 0)
    const omzetBTW = facturen.reduce((s, f) => s + (f.btw_bedrag || 0), 0)
    const inkBTW = uitg.filter(u => u.btw_aftrekbaar).reduce((s, u) => s + (u.btw_bedrag || 0), 0)
    const teBetalen = omzetBTW - inkBTW
    const deadlines = { 1: `30 april ${jaar}`, 2: `31 juli ${jaar}`, 3: `31 oktober ${jaar}`, 4: `31 januari ${parseInt(jaar)+1}` }

    return {
      jaar, kwartaal,
      periode: `${jaar}-${m[0]}-01 t/m ${jaar}-${m[2]}-31`,
      omzet: { excl_btw: omzetExcl, btw: omzetBTW, incl_btw: omzetExcl + omzetBTW, aantal_facturen: facturen.length },
      kosten: { excl_btw: uitg.reduce((s,u) => s+(u.bedrag_excl_btw||0),0), aftrekbare_btw: inkBTW, incl_btw: uitg.reduce((s,u) => s+(u.bedrag_incl_btw||0),0), aantal_uitgaven: uitg.length },
      btw_samenvatting: { verschuldigde_btw: omzetBTW, aftrekbare_voorbelasting: inkBTW, te_betalen_of_terugvragen: teBetalen, te_betalen: teBetalen > 0 },
      invulinstructies: [
        { stap: 1, titel: 'Log in op Mijn Belastingdienst', beschrijving: 'Ga naar mijnbelastingdienst.nl en log in met DigiD.' },
        { stap: 2, titel: 'Open de BTW-aangifte', beschrijving: `Klik op "Aangifte omzetbelasting" en selecteer Q${kwartaal} ${jaar}.` },
        { stap: 3, titel: 'Vul rubriek 1a in (21%)', beschrijving: `Omzet: € ${omzetExcl.toFixed(2)} | BTW: € ${omzetBTW.toFixed(2)}` },
        { stap: 4, titel: 'Vul rubriek 5b in (Voorbelasting)', beschrijving: `Aftrekbare inkoop-BTW: € ${inkBTW.toFixed(2)}` },
        { stap: 5, titel: teBetalen > 0 ? 'Te betalen' : 'Teruggave', beschrijving: teBetalen > 0 ? `Betaal € ${teBetalen.toFixed(2)} voor ${deadlines[kwartaal]}` : `Je ontvangt € ${Math.abs(teBetalen).toFixed(2)} terug.` },
        { stap: 6, titel: 'Indienen', beschrijving: `Controleer en verstuur. Deadline: ${deadlines[kwartaal]}` },
      ]
    }
  },

  jaarOverzicht(jaar) {
    const jaarStr = String(jaar)
    const facturen = facturenStore.getAll().filter(f => ['betaald','verzonden'].includes(f.status) && f.datum?.startsWith(jaarStr))
    const uitg = uitgavenStore.getAll().filter(u => u.datum?.startsWith(jaarStr))

    const omzet = facturen.reduce((s, f) => s + (f.subtotaal || 0), 0)
    const kosten = uitg.reduce((s, u) => s + (u.bedrag_excl_btw || 0), 0)
    const winst = omzet - kosten
    const mkb = Math.max(0, winst * 0.14)

    const perKwartaal = [1,2,3,4].map(q => {
      const m = { 1: ['01','02','03'], 2: ['04','05','06'], 3: ['07','08','09'], 4: ['10','11','12'] }[q]
      const qf = facturen.filter(f => m.includes(f.datum?.slice(5,7)))
      return { kwartaal: q, omzet: qf.reduce((s,f) => s+(f.subtotaal||0),0), btw: qf.reduce((s,f) => s+(f.btw_bedrag||0),0), facturen: qf.length }
    })

    const catMap = {}
    uitg.forEach(u => { catMap[u.categorie] = (catMap[u.categorie] || 0) + (u.bedrag_excl_btw || 0) })
    const perCategorie = Object.entries(catMap).map(([categorie, bedrag]) => ({ categorie, bedrag })).sort((a,b) => b.bedrag - a.bedrag)

    return {
      jaar, omzet: { excl_btw: omzet, btw: facturen.reduce((s,f) => s+(f.btw_bedrag||0),0), aantal_facturen: facturen.length },
      kosten: { excl_btw: kosten, inkoop_btw: uitg.reduce((s,u) => s+(u.btw_bedrag||0),0), aantal_uitgaven: uitg.length, per_categorie: perCategorie },
      winst_verlies: { bruto_winst: winst, mkb_winstvrijstelling: mkb, belastbare_winst: Math.max(0, winst - mkb) },
      per_kwartaal: perKwartaal,
      inkomstenbelasting_info: {
        bericht: 'Indicatief. Raadpleeg een belastingadviseur voor definitieve aangifte.',
        stappen: [
          'Ga naar mijnbelastingdienst.nl',
          'Klik op "Belasting aangifte inkomstenbelasting"',
          `Vul winst uit onderneming in: € ${winst.toFixed(2)}`,
          `MKB-winstvrijstelling (14%): € ${mkb.toFixed(2)}`,
          `Belastbare winst: € ${Math.max(0, winst - mkb).toFixed(2)}`,
          'Vergeet ook zelfstandigenaftrek en startersaftrek niet!'
        ]
      }
    }
  }
}

// Helpers
function berekenTotalen(regels) {
  let subtotaal = 0, btw_bedrag = 0
  for (const r of regels) {
    const bedrag = (r.aantal || 0) * (r.prijs_per_eenheid || 0)
    subtotaal += bedrag
    btw_bedrag += bedrag * ((r.btw_percentage || 0) / 100)
  }
  return { subtotaal, btw_bedrag, totaal: subtotaal + btw_bedrag }
}

function vandaag() { return new Date().toISOString().split('T')[0] }
function addDagen(n) { return new Date(Date.now() + n * 86400000).toISOString().split('T')[0] }
