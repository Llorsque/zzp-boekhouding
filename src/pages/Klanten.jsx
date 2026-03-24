// Klanten.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { klantenStore } from '../store/db'
import toast from 'react-hot-toast'

function KlantModal({ klant, onSave, onClose }) {
  const [form, setForm] = useState(klant || { bedrijfsnaam:'', contactpersoon:'', email:'', telefoon:'', adres:'', postcode:'', stad:'', land:'Nederland', kvk:'', btw_nummer:'', notities:'' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const sla = () => {
    try {
      if (klant?.id) klantenStore.update(klant.id, form)
      else klantenStore.create(form)
      toast.success(klant ? 'Bijgewerkt' : 'Aangemaakt'); onSave()
    } catch(e) { toast.error(e.message) }
  }
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{klant ? 'Klant bewerken' : 'Nieuwe klant'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>
        <div className="p-6 grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Bedrijfsnaam</label><input className="input" value={form.bedrijfsnaam} onChange={e => set('bedrijfsnaam', e.target.value)} /></div>
          <div><label className="label">Contactpersoon</label><input className="input" value={form.contactpersoon} onChange={e => set('contactpersoon', e.target.value)} /></div>
          <div><label className="label">E-mail</label><input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} /></div>
          <div><label className="label">Telefoon</label><input className="input" value={form.telefoon} onChange={e => set('telefoon', e.target.value)} /></div>
          <div><label className="label">KvK-nummer</label><input className="input" value={form.kvk} onChange={e => set('kvk', e.target.value)} /></div>
          <div className="col-span-2"><label className="label">Adres</label><input className="input" value={form.adres} onChange={e => set('adres', e.target.value)} /></div>
          <div><label className="label">Postcode</label><input className="input" value={form.postcode} onChange={e => set('postcode', e.target.value)} /></div>
          <div><label className="label">Stad</label><input className="input" value={form.stad} onChange={e => set('stad', e.target.value)} /></div>
          <div><label className="label">BTW-nummer</label><input className="input" value={form.btw_nummer} onChange={e => set('btw_nummer', e.target.value)} /></div>
          <div className="col-span-2"><label className="label">Notities</label><textarea className="input resize-none" rows={2} value={form.notities} onChange={e => set('notities', e.target.value)} /></div>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-secondary">Annuleren</button>
          <button onClick={sla} className="btn-primary">Opslaan</button>
        </div>
      </div>
    </div>
  )
}

export function Klanten() {
  const [klanten, setKlanten] = useState([])
  const [zoek, setZoek] = useState('')
  const [modal, setModal] = useState(null)
  const laad = () => setKlanten(klantenStore.getAll(zoek))
  useEffect(() => { laad() }, [zoek])

  const verwijder = (k) => {
    if (!confirm(`${k.bedrijfsnaam || k.contactpersoon} verwijderen?`)) return
    klantenStore.delete(k.id); toast.success('Verwijderd'); laad()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Klanten</h1>
        <button onClick={() => setModal('nieuw')} className="btn-primary">+ Nieuwe klant</button>
      </div>
      <input type="text" placeholder="Zoeken..." value={zoek} onChange={e => setZoek(e.target.value)} className="input max-w-sm" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {klanten.length === 0 && <div className="col-span-3 text-center py-12 text-gray-400"><p className="text-4xl mb-2">👥</p><p>Nog geen klanten</p></div>}
        {klanten.map(k => (
          <div key={k.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{k.bedrijfsnaam || k.contactpersoon}</h3>
                {k.bedrijfsnaam && k.contactpersoon && <p className="text-sm text-gray-500">{k.contactpersoon}</p>}
                {k.email && <p className="text-sm text-primary-600 mt-1">✉️ {k.email}</p>}
                {k.telefoon && <p className="text-sm text-gray-500">📞 {k.telefoon}</p>}
                {(k.stad || k.postcode) && <p className="text-sm text-gray-500">📍 {k.postcode} {k.stad}</p>}
              </div>
              <div className="flex gap-1 ml-2">
                <button onClick={() => setModal(k)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded">✏️</button>
                <button onClick={() => verwijder(k)} className="p-1.5 text-red-400 hover:bg-red-50 rounded">🗑️</button>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100">
              <Link to={`/facturen/nieuw`} className="text-xs text-primary-600 hover:underline">+ Factuur aanmaken</Link>
            </div>
          </div>
        ))}
      </div>
      {modal && <KlantModal klant={modal === 'nieuw' ? null : modal} onSave={() => { setModal(null); laad() }} onClose={() => setModal(null)} />}
    </div>
  )
}

export default Klanten
