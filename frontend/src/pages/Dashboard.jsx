import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api, formatEuro, formatDatum, statusLabel } from '../utils/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

function StatCard({ label, value, sub, color = 'blue', icon }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
  }
  return (
    <div className={`card border ${colors[color]}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-75">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {sub && <p className="text-xs mt-1 opacity-60">{sub}</p>}
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/rapporten/dashboard').then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Laden...</div>
  if (!data) return null

  const kwartaal = Math.ceil((new Date().getMonth() + 1) / 3)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">{new Date().toLocaleDateString('nl-NL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/facturen/nieuw" className="btn-primary">+ Nieuwe factuur</Link>
          <Link to="/offertes/nieuw" className="btn-secondary">+ Nieuwe offerte</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Omzet dit jaar" value={formatEuro(data.omzet_dit_jaar)} icon="💰" color="blue" />
        <StatCard label="Winst dit jaar" value={formatEuro(data.winst_dit_jaar)} icon="📈" color="green" />
        <StatCard
          label="Openstaande facturen"
          value={formatEuro(data.openstaande_facturen.totaal)}
          sub={`${data.openstaande_facturen.aantal} facturen`}
          icon="⏳" color="orange"
        />
        <StatCard
          label="Te late betalingen"
          value={data.te_laat}
          sub="facturen over vervaldatum"
          icon="⚠️" color={data.te_laat > 0 ? 'red' : 'green'}
        />
      </div>

      {/* BTW alert */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="font-semibold text-blue-800">🏛️ BTW aangifte Q{kwartaal}</p>
          <p className="text-sm text-blue-600 mt-0.5">
            Geschatte BTW dit kwartaal: <strong>{formatEuro(data.btw_huidig_kwartaal)}</strong>
          </p>
        </div>
        <Link to="/btw-aangifte" className="btn-primary text-sm">Bekijk aangifte →</Link>
      </div>

      {/* Recente facturen */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Recente facturen</h2>
          <Link to="/facturen" className="text-sm text-primary-600 hover:underline">Alle facturen →</Link>
        </div>
        <div className="space-y-2">
          {data.recente_facturen.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-4">Nog geen facturen</p>
          )}
          {data.recente_facturen.map(f => (
            <div key={f.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div className="flex items-center gap-3">
                <span className={`badge badge-${f.status}`}>{statusLabel(f.status)}</span>
                <div>
                  <p className="text-sm font-medium">{f.factuurnummer}</p>
                  <p className="text-xs text-gray-400">{f.klant_naam || f.klant_snapshot?.bedrijfsnaam || 'Onbekend'} · {formatDatum(f.datum)}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatEuro(f.totaal)}</p>
                <Link to={`/facturen/${f.id}/bewerken`} className="text-xs text-primary-600 hover:underline">Bekijken</Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kosten vs omzet */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Financieel overzicht</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-green-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Omzet</p>
            <p className="text-lg font-bold text-green-700">{formatEuro(data.omzet_dit_jaar)}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Kosten</p>
            <p className="text-lg font-bold text-red-700">{formatEuro(data.kosten_dit_jaar)}</p>
          </div>
          <div className={`${data.winst_dit_jaar >= 0 ? 'bg-blue-50' : 'bg-orange-50'} rounded-lg p-3`}>
            <p className="text-xs text-gray-500">Winst</p>
            <p className={`text-lg font-bold ${data.winst_dit_jaar >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>{formatEuro(data.winst_dit_jaar)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
