import { useState, useEffect } from 'react'
import { api, formatEuro } from '../utils/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'

const CATEGORIE_LABELS = {
  kantoorbenodigdheden: 'Kantoor', software_abonnementen: 'Software', hardware: 'Hardware',
  transport_reiskosten: 'Transport', marketing_reclame: 'Marketing', opleiding_cursus: 'Opleiding',
  telefoon_internet: 'Telefoon/Internet', bank_verzekering: 'Bank/Verzekering',
  inhuur_freelance: 'Inhuur', overig: 'Overig'
}

export default function JaarOverzicht() {
  const [jaar, setJaar] = useState(new Date().getFullYear())
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get(`/rapporten/jaar/${jaar}`).then(setData).finally(() => setLoading(false))
  }, [jaar])

  const jaren = [new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2]

  const kwartaalData = data ? [1,2,3,4].map(q => {
    const kd = data.per_kwartaal.find(k => k.kwartaal === q) || {}
    return { naam: `Q${q}`, Omzet: Math.round(kd.omzet || 0), BTW: Math.round(kd.btw || 0) }
  }) : []

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Jaaroverzicht</h1>
        <select value={jaar} onChange={e => setJaar(parseInt(e.target.value))} className="input w-auto">
          {jaren.map(j => <option key={j} value={j}>{j}</option>)}
        </select>
      </div>

      {loading && <div className="text-center py-12 text-gray-400">Berekenen...</div>}

      {data && !loading && (
        <>
          {/* Kerncijfers */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card text-center">
              <p className="text-xs text-gray-500">Omzet</p>
              <p className="text-xl font-bold text-green-700">{formatEuro(data.omzet.excl_btw)}</p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-500">Kosten</p>
              <p className="text-xl font-bold text-red-600">{formatEuro(data.kosten.excl_btw)}</p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-500">Bruto winst</p>
              <p className={`text-xl font-bold ${data.winst_verlies.bruto_winst >= 0 ? 'text-blue-700' : 'text-orange-600'}`}>
                {formatEuro(data.winst_verlies.bruto_winst)}
              </p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-500">Belastbare winst*</p>
              <p className="text-xl font-bold text-primary-700">{formatEuro(data.winst_verlies.belastbare_winst)}</p>
            </div>
          </div>

          {/* Grafiek per kwartaal */}
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Omzet per kwartaal</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={kwartaalData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="naam" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `€${v.toLocaleString('nl-NL')}`} />
                <Tooltip formatter={v => formatEuro(v)} />
                <Legend />
                <Bar dataKey="Omzet" fill="#3b82f6" radius={[4,4,0,0]} />
                <Bar dataKey="BTW" fill="#93c5fd" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Winst & verlies */}
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">Winst & verlies rekening</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Omzet (excl. BTW)</span>
                <span className="font-medium text-green-700">+ {formatEuro(data.omzet.excl_btw)}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Totale kosten (excl. BTW)</span>
                <span className="font-medium text-red-600">- {formatEuro(data.kosten.excl_btw)}</span>
              </div>
              <div className="flex justify-between py-2 border-b font-semibold text-base">
                <span>Bruto winst</span>
                <span className={data.winst_verlies.bruto_winst >= 0 ? 'text-blue-700' : 'text-orange-600'}>
                  {formatEuro(data.winst_verlies.bruto_winst)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b text-gray-500">
                <span>MKB-winstvrijstelling (14%)</span>
                <span>- {formatEuro(data.winst_verlies.mkb_winstvrijstelling)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-base">
                <span>Belastbare winst</span>
                <span className="text-primary-700">{formatEuro(data.winst_verlies.belastbare_winst)}</span>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">* Exclusief zelfstandigenaftrek, startersaftrek en overige aftrekposten. Raadpleeg een belastingadviseur.</p>
          </div>

          {/* Kosten per categorie */}
          {data.kosten.per_categorie.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4">Kosten per categorie</h2>
              <div className="space-y-2">
                {data.kosten.per_categorie.map(c => {
                  const pct = data.kosten.excl_btw > 0 ? (c.bedrag / data.kosten.excl_btw * 100) : 0
                  return (
                    <div key={c.categorie}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{CATEGORIE_LABELS[c.categorie] || c.categorie}</span>
                        <span className="font-medium">{formatEuro(c.bedrag)}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* IB instructies */}
          <div className="card border-primary-200 bg-primary-50">
            <h2 className="font-semibold text-primary-900 mb-3">📋 Inkomstenbelasting aangifte</h2>
            <ul className="space-y-2">
              {data.inkomstenbelasting_info.stappen.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm text-primary-800">
                  <span className="shrink-0 font-bold">{i + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-primary-600 mt-3 italic">{data.inkomstenbelasting_info.bericht}</p>
          </div>
        </>
      )}
    </div>
  )
}
