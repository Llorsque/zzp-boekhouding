import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../utils/api'
import toast from 'react-hot-toast'

function KlantModal({ klant, onSave, onClose }) {
  const [form, setForm] = useState(klant || {
    bedrijfsnaam: '', contactpersoon: '', email: '', telefoon: '',
    adres: '', postcode: '', stad: '', land: 'Nederland', kvk: '', btw_nummer: '', notities: ''
  })
  const [opslaan, setOpslaan] = useState(false)

  const sla = async () => {
    setOpslaan(true)
    try {
      if (klant?.id) await api.put(`/klanten/${klant.id}`, form)
      else await api.post('/klanten', form)
      toast.success(klant ? 'Klant bijgewerkt' : 'Klant aangemaakt')
      onSave()
    } catch (e) { toast.error(e.message) }
    finally { setOpslaan(false) }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{klant ? 'Klant bewerken' : 'Nieuwe klant'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Bedrijfsnaam</label>
            <input className="input" value={form.bedrijfsnaam} onChange={e => set('bedrijfsnaam', e.target.value)} /></div>
          <div><label className="label">Contactpersoon</label>
            <input className="input" value={form.contactpersoon} onChange={e => set('contactpersoon', e.target.value)} /></div>
          <div><label className="label">E-mail</label>
            <input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} /></div>
          <div><label className="label">Telefoon</label>
            <input className="input" value={form.telefoon} onChange={e => set('telefoon', e.target.value)} /></div>
          <div><label className="label">KvK-nummer</label>
            <input className="input" value={form.kvk} onChange={e => set('kvk', e.target.value)} /></div>
          <div className="col-span-2"><label className="label">Adres</label>
            <input className="input" value={form.adres} onChange={e => set('adres', e.target.value)} /></div>
          <div><label className="label">Postcode</label>
            <input className="input" value={form.postcode} onChange={e => set('postcode', e.target.value)} /></div>
          <div><label className="label">Stad</label>
            <input className="input" value={form.stad} onChange={e => set('stad', e.target.value)} /></div>
          <div><label className="label">Land</label>
            <input className="input" value={form.land} onChange={e => set('land', e.target.value)} /></div>
          <div><label className="label">BTW-nummer</label>
            <input className="input" value={form.btw_nummer} onChange={e => set('btw_nummer', e.target.value)} /></div>
          <div className="col-span-2"><label className="label">Notities</label>
            <textarea className="input resize-none" rows={2} value={form.notities} onChange={e => set('notities', e.target.value)} /></div>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-secondary">Annuleren</button>
          <button onClick={sla} disabled={opslaan} className="btn-primary">Opslaan</button>
        </div>
      </div>
    </div>
  )
}

export default function Klanten() {
  const [klanten, setKlanten] = useState([])
  const [zoek, setZoek] = useState('')
  const [modal, setModal] = useState(null) // null | 'nieuw' | klant-object

  const laad = () => api.get('/klanten').then(setKlanten)
  useEffect(() => { laad() }, [])

  const verwijder = async (k) => {
    if (!confirm(`${k.bedrijfsnaam || k.contactpersoon} verwijderen?`)) return
    try { await api.delete(`/klanten/${k.id}`); toast.success('Klant verwijderd'); laad() }
    catch (e) { toast.error(e.message) }
  }

  const gefilterd = klanten.filter(k =>
    !zoek || [k.bedrijfsnaam, k.contactpersoon, k.email, k.stad].some(v => v?.toLowerCase().includes(zoek.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Klanten</h1>
        <button onClick={() => setModal('nieuw')} className="btn-primary">+ Nieuwe klant</button>
      </div>

      <input type="text" placeholder="Zoek op naam, email of stad..." value={zoek}
        onChange={e => setZoek(e.target.value)} className="input max-w-sm" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {gefilterd.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">👥</p>
            <p>Nog geen klanten. Voeg je eerste klant toe!</p>
          </div>
        )}
        {gefilterd.map(k => (
          <div key={k.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{k.bedrijfsnaam || k.contactpersoon}</h3>
                {k.bedrijfsnaam && k.contactpersoon && (
                  <p className="text-sm text-gray-500">{k.contactpersoon}</p>
                )}
                {k.email && <p className="text-sm text-primary-600 mt-1">✉️ {k.email}</p>}
                {k.telefoon && <p className="text-sm text-gray-500">📞 {k.telefoon}</p>}
                {(k.stad || k.postcode) && <p className="text-sm text-gray-500">📍 {k.postcode} {k.stad}</p>}
                {k.kvk && <p className="text-xs text-gray-400 mt-1">KvK: {k.kvk}</p>}
              </div>
              <div className="flex gap-1 ml-2 shrink-0">
                <button onClick={() => setModal(k)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded">✏️</button>
                <button onClick={() => verwijder(k)} className="p-1.5 text-red-400 hover:bg-red-50 rounded">🗑️</button>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100">
              <Link to={`/facturen/nieuw?klant=${k.id}`} className="text-xs text-primary-600 hover:underline">+ Factuur aanmaken</Link>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <KlantModal
          klant={modal === 'nieuw' ? null : modal}
          onSave={() => { setModal(null); laad() }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  )
}
