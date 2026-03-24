import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { offertesStore, klantenStore, settingsStore } from '../store/db'
import { formatEuro, formatDatum, statusLabel } from '../utils/helpers'
import toast from 'react-hot-toast'

export function Offertes() {
  const [offertes, setOffertes] = useState([])
  const navigate = useNavigate()
  const laad = () => setOffertes(offertesStore.getAll())
  useEffect(() => { laad() }, [])

  const naarFactuur = (o) => {
    if (!confirm(`Offerte ${o.offertenummer} omzetten naar factuur?`)) return
    try { const f = offertesStore.naarFactuur(o.id); toast.success('Factuur aangemaakt!'); navigate(`/facturen/${f.id}/bewerken`) }
    catch(e) { toast.error(e.message) }
  }

  const verwijder = (o) => {
    if (!confirm('Verwijderen?')) return
    offertesStore.delete(o.id); toast.success('Verwijderd'); laad()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Offertes</h1>
        <Link to="/offertes/nieuw" className="btn-primary">+ Nieuwe offerte</Link>
      </div>
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Nummer</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Klant</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Datum</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Geldig tot</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
            <th className="px-4 py-3 text-right font-medium text-gray-500">Bedrag</th>
            <th className="px-4 py-3 text-right font-medium text-gray-500">Acties</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {offertes.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">Nog geen offertes</td></tr>}
            {offertes.map(o => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono font-medium text-primary-700">{o.offertenummer}</td>
                <td className="px-4 py-3">{o.klant_snapshot?.bedrijfsnaam || o.klant_snapshot?.contactpersoon || 'Onbekend'}</td>
                <td className="px-4 py-3 text-gray-500">{formatDatum(o.datum)}</td>
                <td className="px-4 py-3 text-gray-500">{formatDatum(o.geldig_tot)}</td>
                <td className="px-4 py-3"><span className={`badge badge-${o.status}`}>{statusLabel(o.status)}</span></td>
                <td className="px-4 py-3 text-right font-semibold">{formatEuro(o.totaal)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    {o.status !== 'geaccepteerd' && <button onClick={() => naarFactuur(o)} className="px-2 py-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 rounded" title="Naar factuur">🧾</button>}
                    <Link to={`/offertes/${o.id}/bewerken`} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded">✏️</Link>
                    <button onClick={() => verwijder(o)} className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded">🗑️</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const legeRegel = () => ({ id: Date.now() + Math.random(), omschrijving: '', aantal: 1, eenheid: 'uur', prijs_per_eenheid: 0, btw_percentage: 21 })

export function OfferteForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNieuw = !id
  const [klanten, setKlanten] = useState([])
  const [form, setForm] = useState({ klant_id: '', datum: vandaag(), geldig_tot: addDagen(30), status: 'concept', regels: [legeRegel()], notities: '', voettekst: '' })

  useEffect(() => {
    setKlanten(klantenStore.getAll())
    if (!isNieuw) {
      const o = offertesStore.get(id)
      if (o) setForm({ klant_id: o.klant_id || '', datum: o.datum, geldig_tot: o.geldig_tot, status: o.status, regels: o.regels?.length > 0 ? o.regels : [legeRegel()], notities: o.notities || '', voettekst: o.voettekst || '' })
    }
  }, [id])

  const setRegel = (idx, key, val) => setForm(f => {
    const regels = [...f.regels]
    regels[idx] = { ...regels[idx], [key]: key === 'omschrijving' || key === 'eenheid' ? val : parseFloat(val) || 0 }
    return { ...f, regels }
  })

  const totalen = form.regels.reduce((acc, r) => { const b = r.aantal * r.prijs_per_eenheid; acc.subtotaal += b; acc.btw += b * (r.btw_percentage / 100); return acc }, { subtotaal: 0, btw: 0 })

  const sla = () => {
    try {
      const klant = form.klant_id ? klantenStore.get(form.klant_id) : null
      const data = { ...form, klant_snapshot: klant || {} }
      if (isNieuw) { const o = offertesStore.create(data); toast.success('Aangemaakt!'); navigate(`/offertes/${o.id}/bewerken`) }
      else { offertesStore.update(id, data); toast.success('Opgeslagen!') }
    } catch(e) { toast.error(e.message) }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{isNieuw ? 'Nieuwe offerte' : 'Offerte bewerken'}</h1>
        <div className="flex gap-2">
          <button onClick={() => navigate('/offertes')} className="btn-secondary">Annuleren</button>
          <button onClick={sla} className="btn-primary">💾 Opslaan</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h2 className="font-semibold">Offertegegevens</h2>
          <div><label className="label">Klant</label>
            <select value={form.klant_id} onChange={e => setForm(f => ({ ...f, klant_id: e.target.value }))} className="input">
              <option value="">— Selecteer klant —</option>
              {klanten.map(k => <option key={k.id} value={k.id}>{k.bedrijfsnaam || k.contactpersoon}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Datum</label><input type="date" value={form.datum} onChange={e => setForm(f => ({ ...f, datum: e.target.value }))} className="input" /></div>
            <div><label className="label">Geldig tot</label><input type="date" value={form.geldig_tot} onChange={e => setForm(f => ({ ...f, geldig_tot: e.target.value }))} className="input" /></div>
          </div>
          <div><label className="label">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="input">
              <option value="concept">Concept</option><option value="verzonden">Verzonden</option>
              <option value="geaccepteerd">Geaccepteerd</option><option value="afgewezen">Afgewezen</option><option value="verlopen">Verlopen</option>
            </select></div>
        </div>
        <div className="card space-y-4">
          <h2 className="font-semibold">Extra</h2>
          <div><label className="label">Notities</label><textarea value={form.notities} onChange={e => setForm(f => ({ ...f, notities: e.target.value }))} rows={3} className="input resize-none" /></div>
          <div><label className="label">Voettekst</label><textarea value={form.voettekst} onChange={e => setForm(f => ({ ...f, voettekst: e.target.value }))} rows={3} className="input resize-none" /></div>
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold mb-4">Regelitems</h2>
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-1">
            <div className="col-span-4">Omschrijving</div><div className="col-span-1">Eenheid</div><div className="col-span-1 text-right">Aantal</div><div className="col-span-2 text-right">Prijs p/e</div><div className="col-span-1 text-right">BTW%</div><div className="col-span-2 text-right">Bedrag</div><div className="col-span-1"/>
          </div>
          {form.regels.map((r, i) => (
            <div key={r.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg px-2 py-2">
              <div className="col-span-4"><input value={r.omschrijving} onChange={e => setRegel(i,'omschrijving',e.target.value)} className="input bg-white" placeholder="Omschrijving" /></div>
              <div className="col-span-1"><select value={r.eenheid} onChange={e => setRegel(i,'eenheid',e.target.value)} className="input bg-white text-xs"><option>uur</option><option>dag</option><option>stuk</option><option>vast</option></select></div>
              <div className="col-span-1"><input type="number" min="0" step="0.5" value={r.aantal} onChange={e => setRegel(i,'aantal',e.target.value)} className="input bg-white text-right" /></div>
              <div className="col-span-2"><input type="number" min="0" step="0.01" value={r.prijs_per_eenheid} onChange={e => setRegel(i,'prijs_per_eenheid',e.target.value)} className="input bg-white text-right" /></div>
              <div className="col-span-1"><select value={r.btw_percentage} onChange={e => setRegel(i,'btw_percentage',parseFloat(e.target.value))} className="input bg-white text-xs"><option value={21}>21%</option><option value={9}>9%</option><option value={0}>0%</option></select></div>
              <div className="col-span-2 text-right text-sm font-medium">{formatEuro(r.aantal * r.prijs_per_eenheid)}</div>
              <div className="col-span-1 text-right"><button onClick={() => setForm(f => ({ ...f, regels: f.regels.filter((_,j) => j !== i) }))} disabled={form.regels.length === 1} className="text-red-400 hover:text-red-600 disabled:opacity-30 text-xl">×</button></div>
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

export default Offertes

function vandaag() { return new Date().toISOString().split('T')[0] }
function addDagen(n) { return new Date(Date.now() + n * 86400000).toISOString().split('T')[0] }
