import { useState, useEffect, useRef } from 'react'
import { api } from '../utils/api'
import toast from 'react-hot-toast'

export default function Instellingen() {
  const [form, setForm] = useState(null)
  const [logo, setLogo] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [opslaan, setOpslaan] = useState(false)
  const fileRef = useRef()

  useEffect(() => {
    api.get('/settings').then(s => {
      setForm(s)
      if (s.logo_path) setLogoPreview(s.logo_path)
    })
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const slaOp = async () => {
    setOpslaan(true)
    try {
      // Upload logo eerst als aanwezig
      if (logo) {
        const fd = new FormData()
        fd.append('logo', logo)
        await api.post('/settings/logo', fd, true)
      }
      await api.put('/settings', form)
      toast.success('Instellingen opgeslagen!')
    } catch (e) { toast.error(e.message) }
    finally { setOpslaan(false) }
  }

  const handleLogo = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setLogo(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  if (!form) return <div className="text-center py-12 text-gray-400">Laden...</div>

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Instellingen</h1>
        <button onClick={slaOp} disabled={opslaan} className="btn-primary">
          {opslaan ? 'Opslaan...' : '💾 Opslaan'}
        </button>
      </div>

      {/* Logo */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Bedrijfslogo</h2>
        <div className="flex items-center gap-4">
          {logoPreview ? (
            <img src={logoPreview} alt="Logo" className="h-16 object-contain rounded border border-gray-200 p-1" />
          ) : (
            <div className="h-16 w-32 bg-gray-100 rounded border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-sm">Geen logo</div>
          )}
          <div>
            <button onClick={() => fileRef.current.click()} className="btn-secondary text-sm">📁 Logo uploaden</button>
            <p className="text-xs text-gray-400 mt-1">PNG, JPG, SVG — max 5MB</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleLogo} className="hidden" />
        </div>
      </div>

      {/* Bedrijfsgegevens */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Bedrijfsgegevens</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Bedrijfsnaam *</label>
            <input className="input" value={form.bedrijfsnaam || ''} onChange={e => set('bedrijfsnaam', e.target.value)} />
          </div>
          <div>
            <label className="label">Naam eigenaar</label>
            <input className="input" value={form.naam || ''} onChange={e => set('naam', e.target.value)} />
          </div>
          <div>
            <label className="label">E-mail</label>
            <input type="email" className="input" value={form.email || ''} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="label">Adres</label>
            <input className="input" value={form.adres || ''} onChange={e => set('adres', e.target.value)} />
          </div>
          <div>
            <label className="label">Postcode</label>
            <input className="input" value={form.postcode || ''} onChange={e => set('postcode', e.target.value)} />
          </div>
          <div>
            <label className="label">Stad</label>
            <input className="input" value={form.stad || ''} onChange={e => set('stad', e.target.value)} />
          </div>
          <div>
            <label className="label">Telefoon</label>
            <input className="input" value={form.telefoon || ''} onChange={e => set('telefoon', e.target.value)} />
          </div>
          <div>
            <label className="label">KvK-nummer</label>
            <input className="input" value={form.kvk || ''} onChange={e => set('kvk', e.target.value)} />
          </div>
          <div>
            <label className="label">BTW-nummer</label>
            <input className="input" value={form.btw_nummer || ''} onChange={e => set('btw_nummer', e.target.value)} placeholder="NL000000000B01" />
          </div>
          <div>
            <label className="label">IBAN</label>
            <input className="input" value={form.iban || ''} onChange={e => set('iban', e.target.value)} placeholder="NL00 BANK 0000 0000 00" />
          </div>
        </div>
      </div>

      {/* Factuurinstellingen */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Factuurinstellingen</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Factuur prefix</label>
            <input className="input" value={form.factuur_prefix || ''} onChange={e => set('factuur_prefix', e.target.value)} placeholder="F" />
            <p className="text-xs text-gray-400 mt-1">Bijv. "F" → F0001, F0002...</p>
          </div>
          <div>
            <label className="label">Offerte prefix</label>
            <input className="input" value={form.offerte_prefix || ''} onChange={e => set('offerte_prefix', e.target.value)} placeholder="O" />
          </div>
          <div>
            <label className="label">Betalingstermijn (dagen)</label>
            <input type="number" min="1" className="input" value={form.betalingstermijn || 30} onChange={e => set('betalingstermijn', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Standaard BTW%</label>
            <select className="input" value={form.standaard_btw_percentage || 21} onChange={e => set('standaard_btw_percentage', parseFloat(e.target.value))}>
              <option value={21}>21%</option>
              <option value={9}>9%</option>
              <option value={0}>0%</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Standaard voettekst factuur</label>
            <textarea rows={3} className="input resize-none" value={form.factuur_voettekst || ''}
              onChange={e => set('factuur_voettekst', e.target.value)}
              placeholder="Gebruik {termijn} voor het aantal betaaldagen" />
            <p className="text-xs text-gray-400 mt-1">Tip: gebruik {'{termijn}'} als placeholder voor de betalingstermijn</p>
          </div>
        </div>
      </div>

      {/* Data beheer */}
      <div className="card border-orange-200 bg-orange-50">
        <h2 className="font-semibold text-orange-900 mb-2">💾 Data back-up</h2>
        <p className="text-sm text-orange-700 mb-3">
          Al je data staat in één bestand: <code className="bg-orange-100 px-1 rounded">backend/data/boekhouding.db</code>
        </p>
        <p className="text-sm text-orange-700">
          Maak regelmatig een kopie van dit bestand voor back-up doeleinden. Je kunt het op een externe schijf of in een cloudopslag zetten.
        </p>
      </div>

      <div className="flex justify-end">
        <button onClick={slaOp} disabled={opslaan} className="btn-primary">
          {opslaan ? 'Opslaan...' : '💾 Instellingen opslaan'}
        </button>
      </div>
    </div>
  )
}
