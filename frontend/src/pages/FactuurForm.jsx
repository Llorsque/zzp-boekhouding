import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, formatEuro } from '../utils/api'
import toast from 'react-hot-toast'

const legeRegel = () => ({ id: Date.now(), omschrijving: '', aantal: 1, eenheid: 'uur', prijs_per_eenheid: 0, btw_percentage: 21 })

export default function FactuurForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNieuw = !id

  const [klanten, setKlanten] = useState([])
  const [settings, setSettings] = useState(null)
  const [opslaan, setOpslaan] = useState(false)

  const [form, setForm] = useState({
    klant_id: '',
    datum: new Date().toISOString().split('T')[0],
    vervaldatum: '',
    status: 'concept',
    regels: [legeRegel()],
    notities: '',
    voettekst: '',
  })

  useEffect(() => {
    api.get('/klanten').then(setKlanten)
    api.get('/settings').then(s => {
      setSettings(s)
      const verval = new Date(Date.now() + (s.betalingstermijn || 30) * 86400000).toISOString().split('T')[0]
      setForm(f => ({ ...f, vervaldatum: verval, voettekst: (s.factuur_voettekst || '').replace('{termijn}', s.betalingstermijn) }))
    })
    if (!isNieuw) {
      api.get(`/facturen/${id}`).then(f => {
        setForm({
          klant_id: f.klant_id || '',
          datum: f.datum,
          vervaldatum: f.vervaldatum,
          status: f.status,
          regels: f.regels.length > 0 ? f.regels : [legeRegel()],
          notities: f.notities || '',
          voettekst: f.voettekst || '',
        })
      })
    }
  }, [id])

  const setRegel = (idx, key, val) => {
    setForm(f => {
      const regels = [...f.regels]
      regels[idx] = { ...regels[idx], [key]: key === 'omschrijving' || key === 'eenheid' ? val : parseFloat(val) || 0 }
      return { ...f, regels }
    })
  }

  const voegRegelToe = () => setForm(f => ({ ...f, regels: [...f.regels, legeRegel()] }))
  const verwijderRegel = (idx) => setForm(f => ({ ...f, regels: f.regels.filter((_, i) => i !== idx) }))

  const totalen = form.regels.reduce((acc, r) => {
    const bedrag = r.aantal * r.prijs_per_eenheid
    const btw = bedrag * (r.btw_percentage / 100)
    acc.subtotaal += bedrag
    acc.btw += btw
    return acc
  }, { subtotaal: 0, btw: 0 })

  const sla = async (statusOverride) => {
    setOpslaan(true)
    try {
      const data = { ...form, status: statusOverride || form.status }
      if (isNieuw) {
        const f = await api.post('/facturen', data)
        toast.success('Factuur aangemaakt!')
        navigate(`/facturen/${f.id}/bewerken`)
      } else {
        await api.put(`/facturen/${id}`, data)
        toast.success('Factuur opgeslagen!')
      }
    } catch (e) { toast.error(e.message) }
    finally { setOpslaan(false) }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isNieuw ? 'Nieuwe factuur' : 'Factuur bewerken'}</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/facturen')} className="btn-secondary">Annuleren</button>
          <button onClick={() => sla()} disabled={opslaan} className="btn-secondary">💾 Opslaan als concept</button>
          <button onClick={() => sla('verzonden')} disabled={opslaan} className="btn-primary">📤 Verzenden</button>
          {!isNieuw && (
            <button onClick={() => api.downloadFactuurPdf(id, 'factuur')} className="btn-secondary">📄 PDF</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Links: klant + datums */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900">Factuurgegevens</h2>

          <div>
            <label className="label">Klant</label>
            <select value={form.klant_id} onChange={e => setForm(f => ({ ...f, klant_id: e.target.value }))} className="input">
              <option value="">— Selecteer klant —</option>
              {klanten.map(k => (
                <option key={k.id} value={k.id}>{k.bedrijfsnaam || k.contactpersoon}</option>
              ))}
            </select>
            <Link to="/klanten" target="_blank" className="text-xs text-primary-600 hover:underline mt-1 inline-block">+ Nieuwe klant aanmaken</Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Factuurdatum</label>
              <input type="date" value={form.datum} onChange={e => setForm(f => ({ ...f, datum: e.target.value }))} className="input" />
            </div>
            <div>
              <label className="label">Vervaldatum</label>
              <input type="date" value={form.vervaldatum} onChange={e => setForm(f => ({ ...f, vervaldatum: e.target.value }))} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="input">
              <option value="concept">Concept</option>
              <option value="verzonden">Verzonden</option>
              <option value="betaald">Betaald</option>
              <option value="geannuleerd">Geannuleerd</option>
            </select>
          </div>
        </div>

        {/* Rechts: notities + voettekst */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-gray-900">Extra informatie</h2>
          <div>
            <label className="label">Notities (intern / op factuur)</label>
            <textarea value={form.notities} onChange={e => setForm(f => ({ ...f, notities: e.target.value }))}
              rows={3} className="input resize-none" placeholder="Optionele notities..." />
          </div>
          <div>
            <label className="label">Voettekst</label>
            <textarea value={form.voettekst} onChange={e => setForm(f => ({ ...f, voettekst: e.target.value }))}
              rows={3} className="input resize-none" placeholder="Betalingsvoorwaarden..." />
          </div>
        </div>
      </div>

      {/* Regelinvoer */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Factuurregels</h2>
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-1">
            <div className="col-span-4">Omschrijving</div>
            <div className="col-span-1">Eenheid</div>
            <div className="col-span-1 text-right">Aantal</div>
            <div className="col-span-2 text-right">Prijs p/e (excl. BTW)</div>
            <div className="col-span-1 text-right">BTW%</div>
            <div className="col-span-2 text-right">Bedrag</div>
            <div className="col-span-1" />
          </div>

          {form.regels.map((r, i) => (
            <div key={r.id} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg px-2 py-2">
              <div className="col-span-4">
                <input value={r.omschrijving} onChange={e => setRegel(i, 'omschrijving', e.target.value)}
                  className="input bg-white" placeholder="Omschrijving dienst/product" />
              </div>
              <div className="col-span-1">
                <select value={r.eenheid} onChange={e => setRegel(i, 'eenheid', e.target.value)} className="input bg-white text-xs">
                  <option value="uur">uur</option>
                  <option value="dag">dag</option>
                  <option value="stuk">stuk</option>
                  <option value="m²">m²</option>
                  <option value="km">km</option>
                  <option value="vast">vast</option>
                </select>
              </div>
              <div className="col-span-1">
                <input type="number" min="0" step="0.5" value={r.aantal} onChange={e => setRegel(i, 'aantal', e.target.value)}
                  className="input bg-white text-right" />
              </div>
              <div className="col-span-2">
                <input type="number" min="0" step="0.01" value={r.prijs_per_eenheid} onChange={e => setRegel(i, 'prijs_per_eenheid', e.target.value)}
                  className="input bg-white text-right" />
              </div>
              <div className="col-span-1">
                <select value={r.btw_percentage} onChange={e => setRegel(i, 'btw_percentage', e.target.value)} className="input bg-white text-xs">
                  <option value={21}>21%</option>
                  <option value={9}>9%</option>
                  <option value={0}>0%</option>
                </select>
              </div>
              <div className="col-span-2 text-right font-medium text-gray-700 text-sm">
                {formatEuro(r.aantal * r.prijs_per_eenheid)}
              </div>
              <div className="col-span-1 text-right">
                <button onClick={() => verwijderRegel(i)} disabled={form.regels.length === 1}
                  className="text-red-400 hover:text-red-600 disabled:opacity-30 text-lg leading-none">×</button>
              </div>
            </div>
          ))}
        </div>

        <button onClick={voegRegelToe} className="mt-3 text-sm text-primary-600 hover:text-primary-800 font-medium">
          + Regel toevoegen
        </button>

        {/* Totalen */}
        <div className="mt-4 pt-4 border-t border-gray-200 flex justify-end">
          <div className="w-64 space-y-1.5">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotaal</span><span>{formatEuro(totalen.subtotaal)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>BTW</span><span>{formatEuro(totalen.btw)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
              <span>Totaal</span><span>{formatEuro(totalen.subtotaal + totalen.btw)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Fix missing import
import { Link } from 'react-router-dom'
