const BASE = '/api';

async function request(method, path, body, isFormData = false) {
  const opts = { method, headers: {} };
  if (body) {
    if (isFormData) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Verzoek mislukt');
  }
  return res.json();
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body, isFormData) => request('POST', path, body, isFormData),
  put: (path, body, isFormData) => request('PUT', path, body, isFormData),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),

  // Factuur PDF downloaden
  downloadFactuurPdf: (id, nummer) => {
    const a = document.createElement('a');
    a.href = `/api/facturen/${id}/pdf`;
    a.download = `factuur-${nummer}.pdf`;
    a.click();
  }
};

export function formatEuro(amount) {
  return new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(amount || 0);
}

export function formatDatum(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function statusLabel(status) {
  const labels = { concept: 'Concept', verzonden: 'Verzonden', betaald: 'Betaald', te_laat: 'Te laat', geannuleerd: 'Geannuleerd', geaccepteerd: 'Geaccepteerd', afgewezen: 'Afgewezen', verlopen: 'Verlopen' };
  return labels[status] || status;
}
