import React, { useEffect, useState } from 'react';
import api, { msg, downloadCSV } from './api.js'; import { useApp } from './ctx.jsx';

const show = (v) => (v && typeof v === 'object' ? v.fullName || v.name || v.title || v._id : v ?? '');
export const Avatar = ({ src, name, size = 36 }) => src
  ? <img className="avatar" style={{ width: size, height: size }} src={src} alt={name || ''} />
  : <span className="avatar ph" style={{ width: size, height: size, fontSize: size / 2.4 }}>{(name || '?').trim().charAt(0).toUpperCase()}</span>;
const fmt = (v, c) => (c.type === 'date' && v ? String(v).slice(0, 10) : show(v));

export default function DataPage({ title, endpoint, columns, canWrite, extra, filterBy }) {
  const { t, lang, user } = useApp();
  const [rows, setRows] = useState([]); const [q, setQ] = useState(''); const [form, setForm] = useState(null);
  const [refs, setRefs] = useState({}); const [err, setErr] = useState('');
  const L = (c) => (c.label ? c.label[lang === 'am' ? 1 : 0] : c.key);
  const load = () => api.get(endpoint).then((r) => setRows(r.data)).catch((e) => setErr(msg(e)));
  useEffect(() => { load(); columns.filter((c) => c.type === 'ref').forEach((c) => api.get(c.ref).then((r) => setRefs((p) => ({ ...p, [c.key]: r.data })))); }, [endpoint]);

  const open = (row) => {
    const f = {}; columns.filter((c) => c.type !== 'photo').forEach((c) => { const v = row?.[c.key]; f[c.key] = c.type === 'ref' ? v?._id || v || '' : c.type === 'date' ? (v || '').toString().slice(0, 10) : v ?? ''; });
    setForm({ id: row?._id, ...f }); setErr('');
  };
  const submit = async (e) => {
    e.preventDefault(); const { id, ...body } = form;
    if (id && !body.password) delete body.password;
    try { id ? await api.put(`${endpoint}/${id}`, body) : await api.post(endpoint, body); setForm(null); load(); } catch (x) { setErr(msg(x)); }
  };
  const del = async (r) => { if (confirm('Delete this record?')) { await api.delete(`${endpoint}/${r._id}`).catch((x) => alert(msg(x))); load(); } };
  const shown = rows.filter((r) => JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase()) && (!filterBy || filterBy(r)));

  return (<section>
    <header className="bar"><h1>{title}</h1>
      <input className="search" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn ghost" onClick={() => { const cs = columns.filter((c) => c.type !== 'password'); downloadCSV(title, cs.filter((c) => c.type !== 'photo').map(L), shown.map((r) => cs.filter((c) => c.type !== 'photo').map((c) => fmt(r[c.key], c)))); }}>{t('export')}</button>
      {canWrite && <button className="btn" onClick={() => open(null)}>+ {t('add')}</button>}</header>
    {err && !form && <p className="err">{err}</p>}
    <div className="tablewrap"><table>
      <thead><tr>{columns.filter((c) => c.type !== 'password').map((c) => <th key={c.key}>{L(c)}</th>)}<th /></tr></thead>
      <tbody>{shown.map((r) => <tr key={r._id}>
        {columns.filter((c) => c.type !== 'password').map((c) => <td key={c.key}>{c.type === 'photo' ? <Avatar src={r[c.key]} name={r.fullName || r.name} /> : fmt(r[c.key], c)}</td>)}
        <td className="act">{extra?.(r, load)}{canWrite && <><button className="link" onClick={() => open(r)}>{t('edit')}</button>
          {user.role === 'admin' && <button className="link danger" onClick={() => del(r)}>{t('delete')}</button>}</>}</td></tr>)}</tbody>
    </table>{!shown.length && <p className="empty">{t('empty')}</p>}</div>
    {form && <div className="modal" onClick={() => setForm(null)}><form className="card" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
      <h2>{form.id ? t('edit') : t('add')} — {title}</h2>
      <div className="grid2">{columns.filter((c) => c.type !== 'photo').map((c) => <label key={c.key}>{L(c)}
        {c.type === 'select' ? <select value={form[c.key]} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}><option value="" />{c.options.map((o) => <option key={o}>{o}</option>)}</select>
          : c.type === 'ref' ? <select required value={form[c.key]} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}><option value="" />{(refs[c.key] || []).map((o) => <option key={o._id} value={o._id}>{show(o)}</option>)}</select>
          : <input type={c.type || 'text'} required={c.required} value={form[c.key]} onChange={(e) => setForm({ ...form, [c.key]: e.target.value })} />}</label>)}</div>
      {err && <p className="err">{err}</p>}
      <div className="row"><button type="button" className="btn ghost" onClick={() => setForm(null)}>{t('cancel')}</button><button className="btn">{t('save')}</button></div>
    </form></div>}
  </section>);
}
