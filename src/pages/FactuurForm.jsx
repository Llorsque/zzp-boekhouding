import { useState, useEffect } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { facturenStore, klantenStore, settingsStore } from '../store/db'
import { formatEuro, genereerFactuurPDF } from '../utils/helpers'
import toast from 'react-hot-toast'

const legeRegel = () => ({ id: Date.now() + Math.random(), omschrijving: '', aantal: 1, eenheid: 'uur', prijs_per_eenheid: 0, btw_percentage: 21 })

export default function FactuurForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNieuw = !id
  const [klanten, setKlanten] = useState([])
  const [opslaan, setOpslaan] = useState(false)
  const [form, setForm] = useState({
    klant_id: '', datum: vandaag(), vervaldatum: addDagen(30),
    status: 'concept', regels: [legeRegel()], notities: '', voettekst: ''
  })

  useEffect(() => {
    setKlanten(klantenStore.getAll())
    const s = settingsStore.get()
    setForm(f => ({ ...f, vervaldatum: addDagen(s.betalingstermijn || 30), voettekst: (s.factuur_voettekst || '').replace('{termijn}', s.betalingstermijn) }))
    if (!isNieuw) {
      const f = facturenStore.get(id)
      if (f) setForm({ klant_id: f.klant_id || '', datum: f.datum, vervaldatum: f.vervaldatum, status: f.status, regels: f.regels?.length > 0 ? f.regels : [legeRegel()], notities: f.notities || '', voettekst: f.voettekst || '' })
    }
  }, [id])

  const setRegel = (idx, key, val) => setForm(f => {
    const regels = [...f.regels]
    regels[idx] = { ...regels[idx], [key]: key === 'omschrijving' || key === 'eenheid' ? val : parseFloat(val) || 0 }
    return { ...f, regels }
  })

  const totalen = form.regels.reduce((acc, r) => {
    const b = r.aantal * r.prijs_per_eenheid
    acc.subtotaal += b; acc.btw += b * (r.btw_percentage / 100)
    return acc
  }, { subtotaal: 0, btw: 0 })

  const getKlantSnapshot = () => {
    if (form.klant_id) { const k = klantenStore.get(form.klant_id); if (k) return k }
    return {}
  }

  const sla = (statusOverride) => {
    setOpslaan(true)
    try {
      const data = { ...form, status: statusOverride || form.status, klant_snapshot: getKlantSnapshot() }
      if (isNieuw) { const f = facturenStore.create(data); toast.success('Factuur aangemaakt!'); navigate(`/facturen/${f.id}/bewerken`) }
      else { facturenStore.update(id, data); toast.success('Opgeslagen!') }
    } catch (e) { toast.error(e.message) }
    finally { setOpslaan(false) }
  }

  const downloadPDF = async () => {
    const factuur = isNieuw ? null : facturenStore.get(id)
    if (!factuur) { toast.error('Sla eerst op'); return }
    await genereerFactuurPDF({ ...factuur, klant_snapshot: getKlantSnapshot() }, settingsStore.get())
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{isNieuw ? 'Nieuwe factuur' : 'Factuur bewerken'}</h1>
        <div className="flex gap-2">
          <button onClick={() => navigate('/facturen')} className="btn-secondary">Annuleren</button>
          <button onClick={() => sla()} disabled={opslaan} className="btn-secondary">💾 Concept</button>
          <button onClick={() => sla('verzonden')} disabled={opslaan} className="btn-primary">📤 Verzenden</button>
          {!isNieuw && <button onClick={downloadPDF} className="btn-secondary">📄 PDF</button>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h2 className="font-semibold">Factuurgegevens</h2>
          <div>
            <label className="label">Klant</label>
            <select value={form.klant_id} onChange={e => setForm(f => ({ ...f, klant_id: e.target.value }))} className="input">
              <option value="">— Selecteer klant —</option>
              {klanten.map(k => <option key={k.id} value={k.id}>{k.bedrijfsnaam || k.contactpersoon}</option>)}
            </select>
            <Link to="/klanten" className="text-xs text-primary-600 hover:underline mt-1 inline-block">+ Nieuwe klant aanmaken</Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Factuurdatum</label><input type="date" value={form.datum} onChange={e => setForm(f => ({ ...f, datum: e.target.value }))} className="input" /></div>
            <div><label className="label">Vervaldatum</label><input type="date" value={form.vervaldatum} onChange={e => setForm(f => ({ ...f, vervaldatum: e.target.value }))} className="input" /></div>
          </div>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="input">
              <option value="concept">Concept</option><option value="verzonden">Verzonden</option>
              <option value="betaald">Betaald</option><option value="geannuleerd">Geannuleerd</option>
            </select>
          </div>
        </div>
        <div className="card space-y-4">
          <h2 className="font-semibold">Extra</h2>
          <div><label className="label">Notities</label><textarea value={form.notities} onChange={e => setForm(f => ({ ...f, notities: e.target.value }))} rows={3} className="input resize-none" /></div>
          <div><label className="label">Voettekst</label><textarea value={form.voettekst} onChange={e => setForm(f => ({ ...f, voettekst: e.target.value }))} rows={3} className="input resize-none" /></div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4">Factuurregels</h2>
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-1">
            <div className="col-span-4">Omschrijving</div><div className="col-span-1">Eenheid</div>
            <div className="col-span-1 text-right">Aantal</div><div className="col-span-2 text-right">Prijs p/e</div>
            <div className="col-span-1 text-right">BTW%</div><div className="col-span-2 text-right">Bedrag</div><div className="col-span-1"/>
          </div>
          {form.regels.map((r, i) => (
            <div key={r.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg px-2 py-2">
              <div className="col-span-4"><input value={r.omschrijving} onChange={e => setRegel(i, 'omschrijving', e.target.value)} className="input bg-white" placeholder="Omschrijving" /></div>
              <div className="col-span-1"><select value={r.eenheid} onChange={e => setRegel(i, 'eenheid', e.target.value)} className="input bg-white text-xs"><option>uur</option><option>dag</option><option>stuk</option><option>vast</option><option>km</option></select></div>
              <div className="col-span-1"><input type="number" min="0" step="0.5" value={r.aantal} onChange={e => setRegel(i, 'aantal', e.target.value)} className="input bg-white text-right" /></div>
              <div className="col-span-2"><input type="number" min="0" step="0.01" value={r.prijs_per_eenheid} onChange={e => setRegel(i, 'prijs_per_eenheid', e.target.value)} className="input bg-white text-right" /></div>
              <div className="col-span-1"><select value={r.btw_percentage} onChange={e => setRegel(i, 'btw_percentage', parseFloat(e.target.value))} className="input bg-white text-xs"><option value={21}>21%</option><option value={9}>9%</option><option value={0}>0%</option></select></div>
              <div className="col-span-2 text-right font-medium text-sm">{formatEuro(r.aantal * r.prijs_per_eenheid)}</div>
              <div className="col-span-1 text-right"><button onClick={() => setForm(f => ({ ...f, regels: f.regels.filter((_,j) => j !== i) }))} disabled={form.regels.length === 1} className="text-red-400 hover:text-red-600 disabled:opacity-30 text-xl leading-none">×</button></div>
            </div>
          ))}
        </div>
        <button onClick={() => setForm(f => ({ ...f, regels: [...f.regels, legeRegel()] }))} className="mt-3 text-sm text-primary-600 font-medium">+ Regel toevoegen</button>
        <div className="mt-4 pt-4 border-t flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600"><span>Subtotaal</span><span>{formatEuro(totalen.subtotaal)}</span></div>
            <div className="flex justify-between text-gray-600"><span>BTW</span><span>{formatEuro(totalen.btw)}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-2"><span>Totaal</span><span>{formatEuro(totalen.subtotaal + totalen.btw)}</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}

function vandaag() { return new Date().toISOString().split('T')[0] }
function addDagen(n) { return new Date(Date.now() + n * 86400000).toISOString().split('T')[0] }
