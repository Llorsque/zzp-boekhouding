// Formatters
export function formatEuro(amount) {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(amount || 0)
}
export function formatDatum(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
export function statusLabel(status) {
  const labels = { concept: 'Concept', verzonden: 'Verzonden', betaald: 'Betaald', te_laat: 'Te laat', geannuleerd: 'Geannuleerd', geaccepteerd: 'Geaccepteerd', afgewezen: 'Afgewezen', verlopen: 'Verlopen' }
  return labels[status] || status
}

// PDF generator (client-side met jsPDF)
export async function genereerFactuurPDF(factuur, settings) {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const klant = factuur.klant_snapshot || {}
  const blauw = [30, 64, 175]
  const lichtgrijs = [243, 244, 246]

  // Header balk
  doc.setFillColor(...blauw)
  doc.rect(0, 0, 210, 35, 'F')

  // Bedrijfsnaam
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text(settings.bedrijfsnaam || 'Uw Bedrijf', 15, 14)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text(`${settings.adres || ''} | ${settings.postcode || ''} ${settings.stad || ''}`, 15, 20)
  doc.text(`${settings.email || ''} | KvK: ${settings.kvk || ''} | BTW: ${settings.btw_nummer || ''}`, 15, 25)
  doc.text(`IBAN: ${settings.iban || ''}`, 15, 30)

  // FACTUUR rechts
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('FACTUUR', 195, 14, { align: 'right' })
  doc.setFontSize(10)
  doc.text(factuur.factuurnummer, 195, 21, { align: 'right' })

  // Klantgegevens
  doc.setTextColor(0, 0, 0)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('FACTUUR AAN', 15, 45)
  doc.setFont('helvetica', 'normal')
  let cy = 51
  if (klant.bedrijfsnaam) { doc.setFont('helvetica', 'bold'); doc.text(klant.bedrijfsnaam, 15, cy); cy += 5; doc.setFont('helvetica', 'normal') }
  if (klant.contactpersoon) { doc.text(klant.contactpersoon, 15, cy); cy += 5 }
  if (klant.adres) { doc.text(klant.adres, 15, cy); cy += 5 }
  if (klant.postcode || klant.stad) { doc.text(`${klant.postcode || ''} ${klant.stad || ''}`, 15, cy); cy += 5 }
  if (klant.btw_nummer) { doc.text(`BTW: ${klant.btw_nummer}`, 15, cy) }

  // Factuurinfo rechts
  const infoItems = [
    ['Factuurnummer:', factuur.factuurnummer],
    ['Datum:', formatDatum(factuur.datum)],
    ['Vervaldatum:', formatDatum(factuur.vervaldatum)],
    ['Status:', statusLabel(factuur.status)],
  ]
  let ry = 45
  for (const [label, value] of infoItems) {
    doc.setFont('helvetica', 'bold'); doc.setTextColor(100, 100, 100)
    doc.text(label, 120, ry)
    doc.setFont('helvetica', 'normal'); doc.setTextColor(0, 0, 0)
    doc.text(value, 165, ry)
    ry += 6
  }

  // Regels tabel
  const tableY = Math.max(cy + 10, ry + 5)
  autoTable(doc, {
    startY: tableY,
    head: [['Omschrijving', 'Eenheid', 'Aantal', 'Prijs (excl.)', 'BTW%', 'Bedrag']],
    body: (factuur.regels || []).map(r => [
      r.omschrijving || '',
      r.eenheid || 'uur',
      r.aantal,
      formatEuro(r.prijs_per_eenheid),
      `${r.btw_percentage}%`,
      formatEuro(r.aantal * r.prijs_per_eenheid),
    ]),
    headStyles: { fillColor: blauw, textColor: 255, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: lichtgrijs },
    columnStyles: { 0: { cellWidth: 60 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
    margin: { left: 15, right: 15 },
  })

  // Totalen
  const afterTable = doc.lastAutoTable.finalY + 5
  const tx = 130
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 100, 100)
  doc.text('Subtotaal:', tx, afterTable); doc.setTextColor(0,0,0); doc.text(formatEuro(factuur.subtotaal), 195, afterTable, { align: 'right' })
  doc.setTextColor(100, 100, 100)
  doc.text('BTW:', tx, afterTable + 6); doc.setTextColor(0,0,0); doc.text(formatEuro(factuur.btw_bedrag), 195, afterTable + 6, { align: 'right' })

  doc.setFillColor(...blauw)
  doc.rect(tx - 3, afterTable + 9, 195 - tx + 3 + 15, 9, 'F')
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10)
  doc.text('TOTAAL', tx, afterTable + 15); doc.text(formatEuro(factuur.totaal), 195, afterTable + 15, { align: 'right' })

  // Voettekst
  if (factuur.voettekst) {
    doc.setTextColor(100, 100, 100); doc.setFontSize(8); doc.setFont('helvetica', 'normal')
    doc.text(factuur.voettekst, 105, 280, { align: 'center', maxWidth: 180 })
  }
  doc.setFillColor(243, 244, 246)
  doc.rect(0, 285, 210, 12, 'F')
  doc.setTextColor(120, 120, 120); doc.setFontSize(7)
  doc.text(`${settings.bedrijfsnaam} | KvK: ${settings.kvk} | BTW: ${settings.btw_nummer} | IBAN: ${settings.iban}`, 105, 292, { align: 'center' })

  doc.save(`factuur-${factuur.factuurnummer}.pdf`)
}
