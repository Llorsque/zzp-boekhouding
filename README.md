# 💼 ZZP Boekhouding — Online versie (GitHub Pages)

Volledig client-side boekhoud- en factuurbeheersysteem voor ZZP'ers. Draait direct in de browser, geen server nodig.

## 🚀 Deployen naar GitHub Pages

### Stap 1 — Maak een GitHub repo aan
1. Ga naar [github.com/new](https://github.com/new)
2. Naam: `zzp-boekhouding` (of een andere naam)
3. Kies **Public** (vereist voor gratis GitHub Pages)
4. Klik **Create repository**

### Stap 2 — Upload de bestanden
```bash
# In de map van dit project:
git init
git add .
git commit -m "🚀 ZZP Boekhouding initiële versie"
git branch -M main
git remote add origin https://github.com/JOUW-NAAM/zzp-boekhouding.git
git push -u origin main
```

### Stap 3 — Zet GitHub Pages aan
1. Ga naar je repo → **Settings** → **Pages**
2. Onder **Source**: kies **GitHub Actions**
3. De eerste deploy start automatisch na je push

### Stap 4 — Pas de base URL aan
In `vite.config.js` staat:
```js
base: '/zzp-boekhouding/'
```
Verander `zzp-boekhouding` naar de naam van **jouw** repo als die anders is.

### Stap 5 — Je app is live!
Na ~2 minuten is je app beschikbaar op:
`https://JOUW-NAAM.github.io/zzp-boekhouding/`

---

## 💻 Lokaal draaien (voor ontwikkeling)

```bash
npm install
npm run dev
# Open: http://localhost:5173
```

---

## 💾 Data opslag

Data wordt opgeslagen in **localStorage** van de browser:
- ✅ Blijft bewaard na afsluiten
- ✅ Werkt volledig offline na eerste laden
- ⚠️ Verdwijnt als je browserdata wist → gebruik de **back-up functie** in Instellingen!

### Back-up maken
Ga naar **Instellingen** → klik **Back-up downloaden**. Sla dit JSON-bestand veilig op.

---

## ✨ Functies
- 🧾 Facturen aanmaken, bewerken, PDF exporteren
- 📋 Offertes → omzetten naar factuur
- 👥 Klantenbeheer
- 💸 Uitgaven registreren per categorie
- 🏛️ BTW aangifte per kwartaal met invulinstructies
- 📈 Jaaroverzicht winst/verlies + IB aangifte info
- 📊 Dashboard met live overzicht
