import { useState, useEffect } from 'react'
import { settingsStore } from '../store/db'
import toast from 'react-hot-toast'

export default function Instellingen() {
  const [form, setForm] = useState(null)
  useEffect(() => { setForm(settingsStore.get()) }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const slaOp = () => {
    settingsStore.save(form)
    toast.success('Instellingen opgeslagen!')
  }

  if (!form) return null

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Instellingen</h1>
        <button onClick={slaOp} className="btn-primary">💾 Opslaan</button>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4">Bedrijfsgegevens</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Bedrijfsnaam *</label><input className="input" value={form.bedrijfsnaam||''} onChange={e => set('bedrijfsnaam', e.target.value)} /></div>
          <div><label className="label">Naam eigenaar</label><input className="input" value={form.naam||''} onChange={e => set('naam', e.target.value)} /></div>
          <div><label className="label">E-mail</label><input type="email" className="input" value={form.email||''} onChange={e => set('email', e.target.value)} /></div>
          <div className="col-span-2"><label className="label">Adres</label><input className="input" value={form.adres||''} onChange={e => set('adres', e.target.value)} /></div>
          <div><label className="label">Postcode</label><input className="input" value={form.postcode||''} onChange={e => set('postcode', e.target.value)} /></div>
          <div><label className="label">Stad</label><input className="input" value={form.stad||''} onChange={e => set('stad', e.target.value)} /></div>
          <div><label className="label">Telefoon</label><input className="input" value={form.telefoon||''} onChange={e => set('telefoon', e.target.value)} /></div>
          <div><label className="label">KvK-nummer</label><input className="input" value={form.kvk||''} onChange={e => set('kvk', e.target.value)} /></div>
          <div><label className="label">BTW-nummer</label><input className="input" value={form.btw_nummer||''} onChange={e => set('btw_nummer', e.target.value)} placeholder="NL000000000B01" /></div>
          <div><label className="label">IBAN</label><input className="input" value={form.iban||''} onChange={e => set('iban', e.target.value)} placeholder="NL00 BANK 0000 0000 00" /></div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4">Factuurinstellingen</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Factuur prefix</label>
            <input className="input" value={form.factuur_prefix||'F'} onChange={e => set('factuur_prefix', e.target.value)} placeholder="F" />
            <p className="text-xs text-gray-400 mt-1">Bijv. "F" → F0001, F0002…</p>
          </div>
          <div>
            <label className="label">Offerte prefix</label>
            <input className="input" value={form.offerte_prefix||'O'} onChange={e => set('offerte_prefix', e.target.value)} placeholder="O" />
          </div>
          <div>
            <label className="label">Betalingstermijn (dagen)</label>
            <input type="number" min="1" className="input" value={form.betalingstermijn||30} onChange={e => set('betalingstermijn', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Standaard BTW%</label>
            <select className="input" value={form.standaard_btw_percentage||21} onChange={e => set('standaard_btw_percentage', parseFloat(e.target.value))}>
              <option value={21}>21%</option><option value={9}>9%</option><option value={0}>0%</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Standaard voettekst factuur</label>
            <textarea rows={3} className="input resize-none" value={form.factuur_voettekst||''} onChange={e => set('factuur_voettekst', e.target.value)} placeholder="Gebruik {termijn} voor het aantal betaaldagen" />
            <p className="text-xs text-gray-400 mt-1">Tip: gebruik {'{termijn}'} als placeholder voor de betalingstermijn</p>
          </div>
        </div>
      </div>

      <div className="card border-blue-200 bg-blue-50">
        <h2 className="font-semibold text-blue-900 mb-2">💾 Data opslag</h2>
        <p className="text-sm text-blue-700 mb-3">Al je data wordt opgeslagen in de <strong>localStorage</strong> van je browser. Dit betekent:</p>
        <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
          <li>Data blijft bewaard als je de pagina sluit</li>
          <li>Data is alleen zichtbaar in deze browser</li>
          <li>Data verdwijnt als je browserdata wist</li>
        </ul>
        <div className="mt-4 flex gap-2">
          <button onClick={() => {
            const data = { settings: settingsStore.get(), klanten: JSON.parse(localStorage.getItem('klanten')||'[]'), facturen: JSON.parse(localStorage.getItem('facturen')||'[]'), offertes: JSON.parse(localStorage.getItem('offertes')||'[]'), uitgaven: JSON.parse(localStorage.getItem('uitgaven')||'[]') }
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `zzp-backup-${new Date().toISOString().split('T')[0]}.json`; a.click()
            toast.success('Back-up gedownload!')
          }} className="btn-secondary text-sm">📥 Back-up downloaden</button>
          <label className="btn-secondary text-sm cursor-pointer">
            📤 Back-up terugzetten
            <input type="file" accept=".json" className="hidden" onChange={e => {
              const file = e.target.files[0]; if (!file) return
              const reader = new FileReader()
              reader.onload = (ev) => {
                try {
                  const data = JSON.parse(ev.target.result)
                  if (data.settings) localStorage.setItem('settings', JSON.stringify(data.settings))
                  if (data.klanten) localStorage.setItem('klanten', JSON.stringify(data.klanten))
                  if (data.facturen) localStorage.setItem('facturen', JSON.stringify(data.facturen))
                  if (data.offertes) localStorage.setItem('offertes', JSON.stringify(data.offertes))
                  if (data.uitgaven) localStorage.setItem('uitgaven', JSON.stringify(data.uitgaven))
                  toast.success('Back-up teruggezet! Pagina herladen…')
                  setTimeout(() => window.location.reload(), 1500)
                } catch { toast.error('Ongeldig back-up bestand') }
              }
              reader.readAsText(file)
            }} />
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={slaOp} className="btn-primary">💾 Instellingen opslaan</button>
      </div>
    </div>
  )
}
