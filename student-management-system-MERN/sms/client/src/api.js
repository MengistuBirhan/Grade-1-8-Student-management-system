import axios from 'axios';
const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use((c) => { const t = localStorage.getItem('token'); if (t) c.headers.Authorization = 'Bearer ' + t; return c; });
api.interceptors.response.use((r) => r, (e) => { if (e.response?.status === 401 && !location.pathname.includes('login')) { localStorage.clear(); location.href = '/login'; } return Promise.reject(e); });
export const msg = (e) => e.response?.data?.message || e.message;
export default api;

// Excel-friendly CSV (UTF-8 BOM so Amharic displays correctly)
export function downloadCSV(name, headers, rows) {
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const csv = '\ufeff' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const l = document.createElement('a'); l.href = url; l.download = name + '.csv'; l.click(); URL.revokeObjectURL(url);
}
