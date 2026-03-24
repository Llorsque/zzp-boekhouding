import { useState, useEffect } from 'react'
import { rapportenStore } from '../store/db'
import { formatEuro } from '../utils/helpers'

export default function BTWAangifte() {
  const huidigJaar = new Date().getFullYear()
  const huidigKwartaal = Math.ceil((new Date().getMonth() + 1) / 3)
  const [jaar, setJaar] = useState(huidigJaar)
  const [kwartaal, setKwartaal] = useState(huidigKwartaal)
  const [data, setData] = useState(null)

  useEffect(() => { setData(rapportenStore.btwAangifte(String(jaar), kwartaal)) }, [jaar, kwartaal])

  const jaren = [huidigJaar, huidigJaar - 1, huidigJaar - 2]

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">BTW Aangifte</h1>
        <div className="flex gap-2">
          <select value={jaar} onChange={e => setJaar(parseInt(e.target.value))} className="input w-auto">
            {jaren.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
          <select value={kwartaal} onChange={e => setKwartaal(parseInt(e.target.value))} className="input w-auto">
            <option value={1}>Q1 (jan–mrt)</option>
            <option value={2}>Q2 (apr–jun)</option>
            <option value={3}>Q3 (jul–sep)</option>
            <option value={4}>Q4 (okt–dec)</option>
          </select>
        </div>
      </div>

      {data && <>
        <div className="grid grid-cols-3 gap-4">
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Omzet (excl. BTW)</p>
            <p className="text-2xl font-bold text-green-700">{formatEuro(data.omzet.excl_btw)}</p>
            <p className="text-xs text-gray-400">{data.omzet.aantal_facturen} facturen</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Verschuldigde BTW</p>
            <p className="text-2xl font-bold text-blue-700">{formatEuro(data.btw_samenvatting.verschuldigde_btw)}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-gray-500 mb-1">Aftrekbare voorbelasting</p>
            <p className="text-2xl font-bold text-orange-600">{formatEuro(data.btw_samenvatting.aftrekbare_voorbelasting)}</p>
            <p className="text-xs text-gray-400">{data.kosten.aantal_uitgaven} uitgaven</p>
          </div>
        </div>

        <div className={`rounded-2xl p-6 ${data.btw_samenvatting.te_betalen ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">
                {data.btw_samenvatting.te_betalen ? '⚠️ Te betalen aan Belastingdienst' : '✅ Terug te vragen van Belastingdienst'}
              </p>
              <p className={`text-4xl font-bold mt-1 ${data.btw_samenvatting.te_betalen ? 'text-red-700' : 'text-green-700'}`}>
                {formatEuro(Math.abs(data.btw_samenvatting.te_betalen_of_terugvragen))}
              </p>
            </div>
            <p className="text-sm text-gray-500 text-right">Periode:<br/>{data.periode}</p>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">📋 Stap-voor-stap: invullen op belastingdienst.nl</h2>
          <div className="space-y-4">
            {data.invulinstructies.map(stap => (
              <div key={stap.stap} className="flex gap-4">
                <div className="shrink-0 w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center text-sm font-bold">{stap.stap}</div>
                <div>
                  <p className="font-medium text-gray-900">{stap.titel}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{stap.beschrijving}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">💡 <strong>Tip:</strong> Bewaar alle bonnetjes en facturen minstens 7 jaar.</p>
          </div>
          <div className="mt-4">
            <a href="https://mijn.belastingdienst.nl" target="_blank" rel="noopener noreferrer" className="btn-primary inline-block">
              🏛️ Ga naar Mijn Belastingdienst →
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-medium mb-3">Omzet details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Omzet excl. BTW</span><span className="font-medium">{formatEuro(data.omzet.excl_btw)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">BTW 21%</span><span className="font-medium">{formatEuro(data.btw_samenvatting.verschuldigde_btw)}</span></div>
              <div className="flex justify-between border-t pt-2"><span className="font-medium">Totaal incl. BTW</span><span className="font-bold">{formatEuro(data.omzet.incl_btw)}</span></div>
            </div>
          </div>
          <div className="card">
            <h3 className="font-medium mb-3">Kosten details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Kosten excl. BTW</span><span className="font-medium">{formatEuro(data.kosten.excl_btw)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Aftrekbare BTW</span><span className="font-medium">{formatEuro(data.btw_samenvatting.aftrekbare_voorbelasting)}</span></div>
              <div className="flex justify-between border-t pt-2"><span className="font-medium">Totaal incl. BTW</span><span className="font-bold">{formatEuro(data.kosten.incl_btw)}</span></div>
            </div>
          </div>
        </div>
      </>}
    </div>
  )
}
