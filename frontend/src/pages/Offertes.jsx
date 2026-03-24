import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api, formatEuro, formatDatum, statusLabel } from '../utils/api'
import toast from 'react-hot-toast'

export default function Offertes() {
  const [offertes, setOffertes] = useState([])
  const [loading, setLoading] = useState(true)

  const laad = () => api.get('/offertes').then(setOffertes).finally(() => setLoading(false))
  useEffect(() => { laad() }, [])

  const naarFactuur = async (o) => {
    if (!confirm(`Offerte ${o.offertenummer} omzetten naar factuur?`)) return
    try {
      const f = await api.post(`/offertes/${o.id}/naar-factuur`, {})
      toast.success('Factuur aangemaakt!')
      window.location.href = `/facturen/${f.id}/bewerken`
    } catch (e) { toast.error(e.message) }
  }

  const verwijder = async (o) => {
    if (!confirm('Offerte verwijderen?')) return
    try { await api.delete(`/offertes/${o.id}`); toast.success('Verwijderd'); laad() }
    catch (e) { toast.error(e.message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Offertes</h1>
        <Link to="/offertes/nieuw" className="btn-primary">+ Nieuwe offerte</Link>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Nummer</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Klant</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Datum</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Geldig tot</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Bedrag</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && <tr><td colSpan={7} className="text-center py-8 text-gray-400">Laden...</td></tr>}
            {!loading && offertes.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">Nog geen offertes</td></tr>}
            {offertes.map(o => {
              const klantNaam = o.klant_naam || o.klant_snapshot?.bedrijfsnaam || o.klant_snapshot?.contactpersoon || 'Onbekend'
              return (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono font-medium text-primary-700">{o.offertenummer}</td>
                  <td className="px-4 py-3 text-gray-700">{klantNaam}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDatum(o.datum)}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDatum(o.geldig_tot)}</td>
                  <td className="px-4 py-3"><span className={`badge badge-${o.status}`}>{statusLabel(o.status)}</span></td>
                  <td className="px-4 py-3 text-right font-semibold">{formatEuro(o.totaal)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      {o.status !== 'geaccepteerd' && (
                        <button onClick={() => naarFactuur(o)} className="px-2 py-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 rounded" title="Naar factuur">🧾</button>
                      )}
                      <Link to={`/offertes/${o.id}/bewerken`} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded">✏️</Link>
                      <button onClick={() => verwijder(o)} className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded">🗑️</button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
