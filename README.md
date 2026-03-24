# 💼 ZZP Boekhouding

Lokaal draaien, volledig offline boekhoud- en factuurbeheersysteem voor ZZP'ers in Nederland.

## ✨ Functies

- 🧾 **Facturen** — aanmaken, bewerken, PDF exporteren, betaald markeren
- 📋 **Offertes** — aanmaken en omzetten naar factuur
- 👥 **Klantenbeheer** — volledig klantenbestand
- 💸 **Uitgaven** — bonnetjes registreren per categorie
- 🏛️ **BTW aangifte** — per kwartaal automatisch berekend met invulinstructies
- 📈 **Jaaroverzicht** — winst/verlies, MKB-vrijstelling, IB aangifte instructies
- 📊 **Dashboard** — overzicht van je financiën

---

## 🚀 Installatie

### Vereisten
- [Node.js](https://nodejs.org) versie 18 of hoger

### Stappen

```bash
# 1. Clone de repository
git clone https://github.com/JOUW-GEBRUIKERSNAAM/zzp-boekhouding.git
cd zzp-boekhouding

# 2. Installeer alle dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Start de applicatie (2 terminals)
# Terminal 1 - Backend:
cd backend && npm run dev

# Terminal 2 - Frontend:
cd frontend && npm run dev

# 4. Open in je browser:
# http://localhost:5173
```

---

## 📁 Projectstructuur

```
zzp-boekhouding/
├── backend/
│   ├── server.js          # Express API server (poort 3001)
│   ├── database/db.js     # SQLite database setup
│   ├── routes/            # API endpoints
│   │   ├── settings.js    # Bedrijfsinstellingen + logo upload
│   │   ├── klanten.js     # Klantenbeheer
│   │   ├── facturen.js    # Facturen + PDF generatie
│   │   ├── offertes.js    # Offertes + naar factuur
│   │   ├── uitgaven.js    # Uitgaven + bijlagen
│   │   └── rapporten.js   # BTW aangifte + jaaroverzicht
│   └── data/
│       ├── boekhouding.db # ← AL JE DATA STAAT HIER (maak backups!)
│       └── uploads/       # Logo's en bonnetjes
│
└── frontend/
    └── src/
        ├── pages/         # Alle pagina's
        └── utils/api.js   # API communicatie
```

---

## 💾 Back-up

Al je data staat in één bestand:
```
backend/data/boekhouding.db
```

Kopieer dit bestand regelmatig naar een veilige locatie (externe schijf, Dropbox, etc.).

---

## 🔒 Privacy & Veiligheid

- Draait **volledig lokaal** — geen data gaat naar het internet
- Geen accounts, geen abonnementen, geen tracking
- Je data blijft op jouw computer

---

## 📋 BTW Aangifte

Het systeem berekent automatisch per kwartaal:
- Verschuldigde BTW (over je omzet)
- Aftrekbare voorbelasting (over je kosten)
- Te betalen of terug te vragen bedrag
- Stap-voor-stap invulinstructies voor mijnbelastingdienst.nl

---

## ⚖️ Disclaimer

Dit systeem is een hulpmiddel. Raadpleeg een belastingadviseur voor je definitieve aangiften.
De berekeningen zijn indicatief en houden geen rekening met individuele aftrekposten zoals
zelfstandigenaftrek, startersaftrek, etc.
