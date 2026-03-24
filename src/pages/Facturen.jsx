import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { facturenStore, klantenStore, settingsStore } from '../store/db'
import { formatEuro, formatDatum, statusLabel, genereerFactuurPDF } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function Facturen() {
  const [facturen, setFacturen] = useState([])
  const [filter, setFilter] = useState('')
  const [zoek, setZoek] = useState('')

  const laad = () => setFacturen(facturenStore.getAll(filter ? { status: filter } : {}))
  useEffect(() => { laad() }, [filter])

  const markeerBetaald = (f) => {
    if (!confirm(`Factuur ${f.factuurnummer} markeren als betaald?`)) return
    facturenStore.markeerBetaald(f.id)
    toast.success('Gemarkeerd als betaald!'); laad()
  }

  const verwijder = (f) => {
    if (!confirm(`Factuur ${f.factuurnummer} verwijderen?`)) return
    facturenStore.delete(f.id); toast.success('Verwijderd'); laad()
  }

  const downloadPDF = async (f) => {
    const settings = settingsStore.get()
    await genereerFactuurPDF(f, settings)
  }

  const gefilterd = facturen.filter(f => {
    if (!zoek) return true
    const q = zoek.toLowerCase()
    return f.factuurnummer?.toLowerCase().includes(q) || (f.klant_snapshot?.bedrijfsnaam || '').toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Facturen</h1>
        <Link to="/facturen/nieuw" className="btn-primary">+ Nieuwe factuur</Link>
      </div>
      <div className="flex gap-3 flex-wrap">
        <input type="text" placeholder="Zoeken..." value={zoek} onChange={e => setZoek(e.target.value)} className="input max-w-xs" />
        <div className="flex gap-1 flex-wrap">
          {['', 'concept', 'verzonden', 'betaald', 'te_laat', 'geannuleerd'].map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === s ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
              {s ? statusLabel(s) : 'Alle'}
            </button>
          ))}
        </div>
      </div>
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Nummer</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Klant</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Datum</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Vervaldatum</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Bedrag</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {gefilterd.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">Geen facturen</td></tr>}
            {gefilterd.map(f => {
              const isLaat = f.status === 'verzonden' && f.vervaldatum < new Date().toISOString().split('T')[0]
              const klantNaam = f.klant_snapshot?.bedrijfsnaam || f.klant_snapshot?.contactpersoon || 'Onbekend'
              return (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono font-medium text-primary-700">{f.factuurnummer}</td>
                  <td className="px-4 py-3 text-gray-700">{klantNaam}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDatum(f.datum)}</td>
                  <td className={`px-4 py-3 ${isLaat ? 'text-red-600 font-medium' : 'text-gray-500'}`}>{formatDatum(f.vervaldatum)}{isLaat && ' ⚠️'}</td>
                  <td className="px-4 py-3"><span className={`badge badge-${isLaat ? 'te_laat' : f.status}`}>{isLaat ? 'Te laat' : statusLabel(f.status)}</span></td>
                  <td className="px-4 py-3 text-right font-semibold">{formatEuro(f.totaal)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => downloadPDF(f)} className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded" title="PDF">📄</button>
                      {(f.status === 'verzonden' || isLaat) && <button onClick={() => markeerBetaald(f)} className="px-2 py-1 text-xs bg-green-100 hover:bg-green-200 text-green-700 rounded" title="Betaald">✅</button>}
                      <Link to={`/facturen/${f.id}/bewerken`} className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 rounded">✏️</Link>
                      <button onClick={() => verwijder(f)} className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded">🗑️</button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
          {gefilterd.length > 0 && (
            <tfoot className="bg-gray-50 border-t"><tr>
              <td colSpan={5} className="px-4 py-3 text-sm text-gray-500">{gefilterd.length} facturen</td>
              <td className="px-4 py-3 text-right font-bold">{formatEuro(gefilterd.reduce((s, f) => s + f.totaal, 0))}</td>
              <td />
            </tr></tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
