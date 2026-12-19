const base = '/api';
export const img = f => (f ? `/uploads/${f}` : '');
export const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
export const utoken = { get: () => localStorage.getItem('userToken'), set: t => localStorage.setItem('userToken', t), clear: () => localStorage.removeItem('userToken') };
export const token = { get: () => localStorage.getItem('adminToken'), set: t => localStorage.setItem('adminToken', t), clear: () => localStorage.removeItem('adminToken') };

async function req(method, path, body, auth) {
  const tk = auth === 'user' ? utoken.get() : auth ? token.get() : null;
  const headers = {};
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  if (tk) headers.Authorization = 'Bearer ' + tk;
  const res = await fetch(base + path, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong.'); e.status = res.status; throw e; }
  return data;
}
export const api = {
  get: p => req('GET', p), post: (p, b) => req('POST', p, b),
  uget: p => req('GET', p, undefined, 'user'), upost: (p, b) => req('POST', p, b, 'user'), uput: (p, b) => req('PUT', p, b, 'user'),
  aget: p => req('GET', p, undefined, true), apost: (p, b) => req('POST', p, b, true),
  aput: (p, b) => req('PUT', p, b, true), adel: p => req('DELETE', p, undefined, true)
};
