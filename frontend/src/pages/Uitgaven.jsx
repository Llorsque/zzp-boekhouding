import { useState, useEffect } from 'react'
import { api, formatEuro, formatDatum } from '../utils/api'
import toast from 'react-hot-toast'

const CATEGORIE_LABELS = {
  kantoorbenodigdheden: 'Kantoor', software_abonnementen: 'Software', hardware: 'Hardware',
  transport_reiskosten: 'Transport', marketing_reclame: 'Marketing', opleiding_cursus: 'Opleiding',
  telefoon_internet: 'Telefoon/Internet', bank_verzekering: 'Bank/Verzekering',
  inhuur_freelance: 'Inhuur', overig: 'Overig'
}

function UitgaafModal({ uitgaaf, onSave, onClose }) {
  const [form, setForm] = useState(uitgaaf ? {
    datum: uitgaaf.datum, omschrijving: uitgaaf.omschrijving, leverancier: uitgaaf.leverancier || '',
    categorie: uitgaaf.categorie, bedrag_excl_btw: uitgaaf.bedrag_excl_btw,
    btw_percentage: uitgaaf.btw_percentage, btw_aftrekbaar: uitgaaf.btw_aftrekbaar === 1, notities: uitgaaf.notities || ''
  } : {
    datum: new Date().toISOString().split('T')[0], omschrijving: '', leverancier: '',
    categorie: 'overig', bedrag_excl_btw: '', btw_percentage: 21, btw_aftrekbaar: true, notities: ''
  })
  const [bestand, setBestand] = useState(null)
  const [opslaan, setOpslaan] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const btwBedrag = (parseFloat(form.bedrag_excl_btw) || 0) * (form.btw_percentage / 100)
  const totaal = (parseFloat(form.bedrag_excl_btw) || 0) + btwBedrag

  const sla = async () => {
    if (!form.omschrijving || !form.bedrag_excl_btw) { toast.error('Vul omschrijving en bedrag in'); return }
    setOpslaan(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (bestand) fd.append('bijlage', bestand)
      if (uitgaaf?.id) await api.put(`/uitgaven/${uitgaaf.id}`, fd, true)
      else await api.post('/uitgaven', fd, true)
      toast.success(uitgaaf ? 'Uitgave bijgewerkt' : 'Uitgave toegevoegd')
      onSave()
    } catch (e) { toast.error(e.message) }
    finally { setOpslaan(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{uitgaaf ? 'Uitgave bewerken' : 'Uitgave toevoegen'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Datum</label>
              <input type="date" className="input" value={form.datum} onChange={e => set('datum', e.target.value)} /></div>
            <div><label className="label">Categorie</label>
              <select className="input" value={form.categorie} onChange={e => set('categorie', e.target.value)}>
                {Object.entries(CATEGORIE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
          </div>
          <div><label className="label">Omschrijving *</label>
            <input className="input" value={form.omschrijving} onChange={e => set('omschrijving', e.target.value)} placeholder="Wat is de uitgave?" /></div>
          <div><label className="label">Leverancier</label>
            <input className="input" value={form.leverancier} onChange={e => set('leverancier', e.target.value)} placeholder="Naam leverancier" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">Bedrag excl. BTW *</label>
              <input type="number" min="0" step="0.01" className="input" value={form.bedrag_excl_btw} onChange={e => set('bedrag_excl_btw', e.target.value)} /></div>
            <div><label className="label">BTW%</label>
              <select className="input" value={form.btw_percentage} onChange={e => set('btw_percentage', parseFloat(e.target.value))}>
                <option value={21}>21%</option><option value={9}>9%</option><option value={0}>0%</option>
              </select></div>
            <div><label className="label">Totaal incl. BTW</label>
              <input className="input bg-gray-50" readOnly value={totaal.toFixed(2)} /></div>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="aftrekbaar" checked={form.btw_aftrekbaar} onChange={e => set('btw_aftrekbaar', e.target.checked)} className="rounded" />
            <label htmlFor="aftrekbaar" className="text-sm text-gray-700">BTW is aftrekbaar</label>
          </div>
          <div><label className="label">Bijlage (bon/factuur)</label>
            <input type="file" accept="image/*,.pdf" onChange={e => setBestand(e.target.files[0])} className="input" />
            {uitgaaf?.bijlage_path && <p className="text-xs text-green-600 mt-1">✅ Bijlage aanwezig</p>}
          </div>
          <div><label className="label">Notities</label>
            <textarea rows={2} className="input resize-none" value={form.notities} onChange={e => set('notities', e.target.value)} /></div>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-secondary">Annuleren</button>
          <button onClick={sla} disabled={opslaan} className="btn-primary">Opslaan</button>
        </div>
      </div>
    </div>
  )
}

export default function Uitgaven() {
  const [uitgaven, setUitgaven] = useState([])
  const [modal, setModal] = useState(null)
  const [filter, setFilter] = useState('')

  const laad = () => {
    const params = filter ? `?categorie=${filter}` : ''
    api.get(`/uitgaven${params}`).then(setUitgaven)
  }

  useEffect(() => { laad() }, [filter])

  const verwijder = async (u) => {
    if (!confirm('Uitgave verwijderen?')) return
    try { await api.delete(`/uitgaven/${u.id}`); toast.success('Verwijderd'); laad() }
    catch (e) { toast.error(e.message) }
  }

  const totalen = uitgaven.reduce((a, u) => ({ excl: a.excl + u.bedrag_excl_btw, btw: a.btw + u.btw_bedrag, incl: a.incl + u.bedrag_incl_btw }), { excl: 0, btw: 0, incl: 0 })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Uitgaven</h1>
        <button onClick={() => setModal('nieuw')} className="btn-primary">+ Uitgave toevoegen</button>
      </div>

      {/* Totalen */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center"><p className="text-xs text-gray-500">Totaal excl. BTW</p><p className="text-xl font-bold text-red-600">{formatEuro(totalen.excl)}</p></div>
        <div className="card text-center"><p className="text-xs text-gray-500">Aftrekbare BTW</p><p className="text-xl font-bold text-orange-500">{formatEuro(totalen.btw)}</p></div>
        <div className="card text-center"><p className="text-xs text-gray-500">Totaal incl. BTW</p><p className="text-xl font-bold text-gray-900">{formatEuro(totalen.incl)}</p></div>
      </div>

      {/* Categorie filter */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setFilter('')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${!filter ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>Alle</button>
        {Object.entries(CATEGORIE_LABELS).map(([k, v]) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === k ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}>{v}</button>
        ))}
      </div>

      {/* Tabel */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Datum</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Omschrijving</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Leverancier</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Categorie</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Excl. BTW</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">BTW</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Incl. BTW</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {uitgaven.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-gray-400">Geen uitgaven gevonden</td></tr>}
            {uitgaven.map(u => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-500">{formatDatum(u.datum)}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{u.omschrijving}</td>
                <td className="px-4 py-3 text-gray-500">{u.leverancier || '-'}</td>
                <td className="px-4 py-3"><span className="badge bg-gray-100 text-gray-700">{CATEGORIE_LABELS[u.categorie] || u.categorie}</span></td>
                <td className="px-4 py-3 text-right">{formatEuro(u.bedrag_excl_btw)}</td>
                <td className="px-4 py-3 text-right text-gray-500">{formatEuro(u.btw_bedrag)} {!u.btw_aftrekbaar && <span className="text-xs text-red-400">(n.a.)</span>}</td>
                <td className="px-4 py-3 text-right font-medium">{formatEuro(u.bedrag_incl_btw)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    {u.bijlage_path && <a href={u.bijlage_path} target="_blank" className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded" title="Bijlage">📎</a>}
                    <button onClick={() => setModal(u)} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded">✏️</button>
                    <button onClick={() => verwijder(u)} className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded">🗑️</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && <UitgaafModal uitgaaf={modal === 'nieuw' ? null : modal} onSave={() => { setModal(null); laad() }} onClose={() => setModal(null)} />}
    </div>
  )
}
