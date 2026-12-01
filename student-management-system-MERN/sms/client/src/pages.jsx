import React, { useEffect, useState } from 'react';
import api, { msg, downloadCSV } from './api.js'; import { useApp } from './ctx.jsx'; import DataPage, { Avatar } from './DataPage.jsx';
const ROLES = ['admin', 'teacher', 'student', 'parent'];
const staff = (u) => ['admin', 'teacher'].includes(u.role);
const c = (key, en, am, extra = {}) => ({ key, label: [en, am], ...extra });
function PhotoBtn({ r, load }) {
  const { lang } = useApp(); const ref = React.useRef(); const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return alert('Only JPG, PNG or WEBP images are allowed');
    if (f.size > 2 * 1024 * 1024) return alert('Image is too large (max 2 MB)');
    const fd = new FormData(); fd.append('photo', f); setBusy(true);
    try { await api.post(`/students/${r._id}/photo`, fd); load(); } catch (x) { alert(msg(x)); } setBusy(false);
  };
  const remove = async () => { if (confirm('Remove photo?')) { await api.delete(`/students/${r._id}/photo`).catch((x) => alert(msg(x))); load(); } };
  return <><input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
    <button className="link" disabled={busy} onClick={() => ref.current.click()}>{busy ? '…' : r.photo ? (lang === 'am' ? 'ፎቶ ቀይር' : 'Change photo') : (lang === 'am' ? 'ፎቶ ጫን' : 'Upload photo')}</button>
    {r.photo && <button className="link danger" onClick={remove}>✕</button>}</>;
}
const GRADES = Array.from({ length: 12 }, (_, i) => 'Grade ' + (i + 1));

export const Students = () => { const { t, user } = useApp(); return <DataPage title={t('students')} endpoint="/students" canWrite={user.role === 'admin'} extra={user.role === 'admin' ? (r, load) => <PhotoBtn r={r} load={load} /> : undefined} columns={[
  c('photo', 'Photo', 'ፎቶ', { type: 'photo' }), c('studentId', 'Student ID', 'የተማሪ መታወቂያ', { required: true }), c('fullName', 'Full name', 'ሙሉ ስም', { required: true }),
  c('gender', 'Gender', 'ፆታ', { type: 'select', options: ['Male', 'Female'] }), c('birthDate', 'Birth date', 'የትውልድ ዘመን', { type: 'date' }),
  c('address', 'Address', 'አድራሻ'), c('shift', 'Shift', 'ፈረቃ', { type: 'select', options: ['Morning', 'Afternoon'] }),
  c('class', 'Class', 'ክፍል', { type: 'select', options: GRADES }), c('section', 'Section', 'ሴክሽን'),
  c('parentName', 'Parent name', 'የወላጅ ስም'), c('parentPhone', 'Parent phone', 'የወላጅ ስልክ')]} />; };

export const Users = () => { const { t } = useApp(); return <DataPage title={t('users')} endpoint="/users" canWrite columns={[
  c('name', 'Name', 'ስም', { required: true }), c('email', 'Email', 'ኢሜይል', { type: 'email', required: true }),
  c('role', 'Role', 'ሚና', { type: 'select', options: ROLES }), c('phone', 'Phone', 'ስልክ'), c('subject', 'Subject (teacher)', 'የሚያስተምረው ትምህርት'),
  c('student', 'Linked student (student/parent)', 'የተያያዘ ተማሪ', { type: 'ref', ref: '/students' }), c('password', 'Password (blank = Pass@1234)', 'የይለፍ ቃል', { type: 'password' })]} />; };

export const Grades = () => { const { t, user } = useApp(); return <DataPage title={t('grades')} endpoint="/grades" canWrite={staff(user)} columns={[
  c('student', 'Student', 'ተማሪ', { type: 'ref', ref: '/students' }), c('subject', 'Subject', 'ትምህርት', { required: true }),
  c('year', 'Year', 'ዓመት', { required: true }), c('semester', 'Semester', 'ሴሚስተር', { type: 'select', options: ['1', '2'] }),
  c('test', 'Test /20', 'ፈተና /20', { type: 'number' }), c('mid', 'Mid /30', 'ሚድ /30', { type: 'number' }), c('final', 'Final /50', 'ፍጻሜ /50', { type: 'number' }),
  c('creditHour', 'Credit hr', 'ክሬዲት', { type: 'number' }), c('total', 'Total', 'ድምር', { type: 'number', readonly: true })]} />; };

export const Fees = () => { const { t, user } = useApp(); return <DataPage title={t('fees')} endpoint="/fees" canWrite={user.role === 'admin'} columns={[
  c('student', 'Student', 'ተማሪ', { type: 'ref', ref: '/students' }), c('type', 'Type', 'ዓይነት', { type: 'select', options: ['Tuition', 'Registration', 'Exam', 'Other'] }),
  c('amount', 'Amount (ETB)', 'መጠን (ብር)', { type: 'number', required: true }), c('paidDate', 'Date', 'ቀን', { type: 'date' }),
  c('method', 'Method', 'መንገድ', { type: 'select', options: ['Cash', 'Bank', 'Telebirr', 'CBE Birr'] }), c('receiptNo', 'Receipt', 'ደረሰኝ')]}
  extra={(r) => <button className="link" onClick={() => printReceipt(r)}>Receipt</button>} />; };
const printReceipt = (r) => { const w = window.open('', '_blank'); w.document.write(`<body style="font-family:sans-serif;padding:40px;max-width:420px"><h2>Fee Receipt / የክፍያ ደረሰኝ</h2><p>No: <b>${r.receiptNo}</b></p><p>Student: ${r.student?.fullName}</p><p>Type: ${r.type} (${r.method})</p><p>Date: ${String(r.paidDate).slice(0, 10)}</p><h1>${r.amount} ETB</h1></body>`); w.document.close(); w.print(); };

export const Payroll = () => { const { t } = useApp(); return <DataPage title={t('payroll')} endpoint="/payroll" canWrite columns={[
  c('teacher', 'Teacher', 'መምህር', { type: 'ref', ref: '/users?role=teacher' }), c('month', 'Month (YYYY-MM)', 'ወር', { required: true }),
  c('amount', 'Amount (ETB)', 'መጠን', { type: 'number', required: true }), c('status', 'Status', 'ሁኔታ', { type: 'select', options: ['Pending', 'Paid'] })]} />; };

export const Timetable = () => { const { t, user } = useApp(); return <DataPage title={t('timetable')} endpoint="/timetable" canWrite={user.role === 'admin'} columns={[
  c('kind', 'Type', 'ዓይነት', { type: 'select', options: ['Class', 'Exam', 'Calendar'] }), c('title', 'Title / event', 'ርዕስ'), c('class', 'Class', 'ክፍል', { type: 'select', options: GRADES }),
  c('day', 'Day', 'ቀን', { type: 'select', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }), c('date', 'Date', 'ቀን', { type: 'date' }),
  c('time', 'Time', 'ሰዓት'), c('subject', 'Subject', 'ትምህርት'), c('teacher', 'Teacher', 'መምህር'), c('room', 'Room', 'ክፍል ቁጥር')]} />; };

export const Notifications = () => { const { t, user } = useApp(); return <DataPage title={t('notifications')} endpoint="/notifications" canWrite={staff(user)} columns={[
  c('title', 'Title', 'ርዕስ', { required: true }), c('message', 'Message', 'መልዕክት'), c('audience', 'Audience', 'ለማን', { type: 'select', options: ['all', 'teacher', 'student', 'parent'] }),
  c('createdAt', 'Sent', 'የተላከበት', { type: 'date', readonly: true })]} />; };

export function Library() {
  const { t, user, lang } = useApp(); const [students, setStudents] = useState([]); const [loans, setLoans] = useState([]); const [books, setBooks] = useState([]);
  const [sel, setSel] = useState({ book: '', student: '' }); const [err, setErr] = useState('');
  const load = () => { api.get('/loans').then((r) => setLoans(r.data)); api.get('/books').then((r) => setBooks(r.data)); };
  useEffect(() => { load(); if (user.role === 'admin') api.get('/students').then((r) => setStudents(r.data)); }, []);
  const issue = async (e) => { e.preventDefault(); try { await api.post('/loans/issue', sel); setErr(''); load(); } catch (x) { setErr(msg(x)); } };
  return (<>
    <DataPage key={loans.length} title={t('library')} endpoint="/books" canWrite={user.role === 'admin'} columns={[
      c('title', 'Title', 'የመጽሐፍ ርዕስ', { required: true }), c('author', 'Author', 'ደራሲ'), c('isbn', 'ISBN', 'ISBN'), c('copies', 'Copies', 'ብዛት', { type: 'number' }), c('available', 'Available', 'ያሉ', { type: 'number' })]} />
    <section><header className="bar"><h2>{lang === 'am' ? 'የተሰጡ መጽሐፍት' : 'Loans'}</h2></header>
      {user.role === 'admin' && <form className="bar" onSubmit={issue}>
        <select required value={sel.book} onChange={(e) => setSel({ ...sel, book: e.target.value })}><option value="">Book</option>{books.map((b) => <option key={b._id} value={b._id}>{b.title} ({b.available})</option>)}</select>
        <select required value={sel.student} onChange={(e) => setSel({ ...sel, student: e.target.value })}><option value="">Student</option>{students.map((s) => <option key={s._id} value={s._id}>{s.fullName}</option>)}</select>
        <button className="btn">{t('issue')}</button>{err && <span className="err">{err}</span>}</form>}
      <div className="tablewrap"><table><thead><tr><th>Book</th><th>Student</th><th>Issued</th><th>Due</th><th>Status</th><th /></tr></thead>
        <tbody>{loans.map((l) => { const late = !l.returnedAt && new Date(l.dueDate) < new Date(); return <tr key={l._id}><td>{l.book?.title}</td><td>{l.student?.fullName}</td><td>{String(l.issuedAt).slice(0, 10)}</td><td>{String(l.dueDate).slice(0, 10)}</td>
          <td><span className={'tag ' + (l.returnedAt ? 'ok' : late ? 'bad' : '')}>{l.returnedAt ? 'Returned' : late ? 'Overdue' : 'Out'}</span></td>
          <td className="act">{user.role === 'admin' && !l.returnedAt && <button className="link" onClick={async () => { await api.post(`/loans/${l._id}/return`); load(); }}>{t('ret')}</button>}</td></tr>; })}</tbody></table></div></section></>);
}

export function Attendance() {
  const { t, user } = useApp(); const [cls, setCls] = useState('Grade 9'); const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [roster, setRoster] = useState([]); const [st, setSt] = useState({}); const [note, setNote] = useState('');
  const load = async () => {
    const [s, a] = await Promise.all([api.get('/students'), api.get('/attendance', { params: { date } })]);
    const list = user.role === 'student' || user.role === 'parent' ? s.data : s.data.filter((x) => x.class === cls);
    const m = {}; list.forEach((x) => (m[x._id] = a.data.find((r) => r.student?._id === x._id)?.status || 'Present')); setRoster(list); setSt(m); setNote('');
  };
  useEffect(() => { load(); }, [cls, date]);
  const save = async () => { await api.post('/attendance/bulk', { date, class: cls, records: Object.entries(st).map(([student, status]) => ({ student, status })) }); setNote('Saved. Parents of absent students were notified.'); };
  return (<section><header className="bar"><h1>{t('attendance')}</h1>
    {staff(user) && <select value={cls} onChange={(e) => setCls(e.target.value)}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select>}
    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
    {staff(user) && <button className="btn" onClick={save}>{t('save')}</button>}</header>
    {note && <p className="ok">{note}</p>}
    <div className="tablewrap"><table><thead><tr><th>Student</th><th>Status</th></tr></thead><tbody>{roster.map((s) => <tr key={s._id}><td>{s.fullName}</td>
      <td className="seg">{['Present', 'Absent', 'Late'].map((v) => <button key={v} disabled={!staff(user)} className={'chip ' + v + (st[s._id] === v ? ' on' : '')} onClick={() => setSt({ ...st, [s._id]: v })}>{t(v.toLowerCase())}</button>)}</td></tr>)}</tbody></table>
      {!roster.length && <p className="empty">{t('empty')}</p>}</div></section>);
}

export function Report() {
  const { t, user } = useApp(); const [students, setStudents] = useState([]); const [sid, setSid] = useState(user.student || '');
  const [year, setYear] = useState('2018'); const [sem, setSem] = useState('1'); const [rep, setRep] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { if (staff(user)) api.get('/students').then((r) => setStudents(r.data)); }, []);
  const go = async () => { try { setErr(''); setRep((await api.get('/reports/' + sid, { params: { year, semester: sem } })).data); } catch (e) { setErr(msg(e)); } };
  useEffect(() => { if (sid) go(); }, []);
  return (<section><header className="bar no-print"><h1>{t('report')}</h1>
    {staff(user) && <select value={sid} onChange={(e) => setSid(e.target.value)}><option value="">Student</option>{students.map((s) => <option key={s._id} value={s._id}>{s.fullName}</option>)}</select>}
    <input value={year} onChange={(e) => setYear(e.target.value)} size="5" /><select value={sem} onChange={(e) => setSem(e.target.value)}><option>1</option><option>2</option></select>
    <button className="btn" onClick={go}>{t('load')}</button>{rep && <button className="btn ghost" onClick={() => window.print()}>{t('print')}</button>}</header>
    {err && <p className="err">{err}</p>}
    {rep && <article className="paper"><div style={{ float: 'right' }}><Avatar src={rep.student.photo} name={rep.student.fullName} size={90} /></div><h2>{t('welcome')}</h2><h3>{t('report')} — {rep.year} / Semester {rep.semester}</h3>
      <p><b>{rep.student.fullName}</b> · {rep.student.studentId} · {rep.student.class} {rep.student.section} · {rep.student.shift}</p>
      <table><thead><tr><th>Subject</th><th>Test</th><th>Mid</th><th>Final</th><th>Total</th><th>Grade</th></tr></thead>
        <tbody>{rep.rows.map((r) => <tr key={r.subject}><td>{r.subject}</td><td>{r.test}</td><td>{r.mid}</td><td>{r.final}</td><td><b>{r.total}</b></td><td>{r.letter}</td></tr>)}</tbody></table>
      <div className="kpis"><div><small>Average</small><b>{rep.average}</b></div><div><small>GPA</small><b>{rep.gpa}</b></div><div><small>CGPA</small><b>{rep.cgpa}</b></div>
        <div><small>Present / Late / Absent</small><b>{rep.attendance.present} / {rep.attendance.late} / {rep.attendance.absent}</b></div></div></article>}
  </section>);
}

export function Dashboard() {
  const { t, user } = useApp(); const [d, setD] = useState(null); const [me, setMe] = useState(null); const [n, setN] = useState([]);
  useEffect(() => { if (staff(user)) api.get('/dashboard').then((r) => setD(r.data)); else api.get('/me/student').then((r) => setMe(r.data)); api.get('/notifications').then((r) => setN(r.data.slice(0, 5))); }, []);
  const max = Math.max(1, ...(d?.byClass || []).map((x) => x.n));
  return (<section><h1>{t('welcome')}</h1><p className="muted">Hello, {user.name}</p>
    {d && <><div className="kpis big"><div><small>{t('students')}</small><b>{d.students}</b></div><div><small>Teachers</small><b>{d.teachers}</b></div><div><small>Books</small><b>{d.books}</b></div>
      <div><small>Fees collected (ETB)</small><b>{d.feesTotal.toLocaleString()}</b></div></div>
      <div className="two"><div className="card"><h3>Today's attendance</h3><p><span className="tag ok">{d.today.present} present</span> <span className="tag bad">{d.today.absent} absent</span> <span className="tag">{d.today.late} late</span></p></div>
        <div className="card"><h3>Students per class</h3>{d.byClass.map((x) => <div key={x._id} className="bar2"><span>{x._id || '—'}</span><i style={{ width: (x.n / max) * 100 + '%' }} /><b>{x.n}</b></div>)}</div></div></>}
    {me && <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center' }}><Avatar src={me.photo} name={me.fullName} size={72} /><div><h3>{me.fullName}</h3><p>{me.studentId} · {me.class} {me.section} · {me.shift}</p></div></div>}
    <div className="card"><h3>{t('notifications')}</h3>{n.map((x) => <p key={x._id}><b>{x.title}</b> — {x.message}</p>)}{!n.length && <p className="muted">—</p>}</div></section>);
}

export function SchoolReport() {
  const { t, lang } = useApp(); const [year, setYear] = useState('2018'); const [sem, setSem] = useState('1'); const [r, setR] = useState(null); const [err, setErr] = useState('');
  const go = async () => { try { setErr(''); setR((await api.get('/school-report', { params: { year, semester: sem } })).data); } catch (e) { setErr(msg(e)); } };
  useEffect(() => { go(); }, []);
  const pc = (v) => (v === null || v === undefined ? '—' : v + '%');
  const exportAll = () => {
    downloadCSV(`class-summary-${year}-S${sem}`, ['Class', 'Students', 'Average', 'Pass rate %', 'Attendance %', 'Fees collected (ETB)'], r.classes.map((c) => [c.class, c.students, c.average, c.passRate, c.attendanceRate, c.feesCollected]));
    downloadCSV(`student-ranking-${year}-S${sem}`, ['Rank', 'Student ID', 'Name', 'Class', 'Average', 'GPA', 'Absent days'], r.ranking.map((x) => [x.rank, x.studentId, x.fullName, x.class, x.average, x.gpa, x.absent]));
  };
  return (<section><header className="bar no-print"><h1>{t('schoolreport')}</h1>
    <input value={year} onChange={(e) => setYear(e.target.value)} size="5" /><select value={sem} onChange={(e) => setSem(e.target.value)}><option>1</option><option>2</option></select>
    <button className="btn" onClick={go}>{t('load')}</button>{r && <><button className="btn ghost" onClick={exportAll}>{t('export')}</button><button className="btn ghost" onClick={() => window.print()}>{t('print')}</button></>}</header>
    {err && <p className="err">{err}</p>}
    {r && <><h2 style={{ margin: '8px 0' }}>{lang === 'am' ? 'የክፍል ማጠቃለያ' : 'Class summary'} — {r.year} / S{r.semester}</h2>
      <div className="tablewrap"><table><thead><tr><th>Class</th><th>Students</th><th>Average</th><th>Pass rate</th><th>Attendance</th><th>Fees (ETB)</th></tr></thead>
        <tbody>{r.classes.map((c) => <tr key={c.class}><td>{c.class}</td><td>{c.students}</td><td>{c.average ?? '—'}</td><td>{pc(c.passRate)}</td><td>{pc(c.attendanceRate)}</td><td>{c.feesCollected.toLocaleString()}</td></tr>)}</tbody></table></div>
      <h2 style={{ margin: '8px 0' }}>{lang === 'am' ? 'የተማሪዎች ደረጃ' : 'Student ranking'}</h2>
      <div className="tablewrap"><table><thead><tr><th>#</th><th>ID</th><th>Name</th><th>Class</th><th>Average</th><th>GPA</th><th>Absent</th></tr></thead>
        <tbody>{r.ranking.map((x) => <tr key={x._id}><td><b>{x.rank}</b></td><td>{x.studentId}</td><td>{x.fullName}</td><td>{x.class}</td><td>{x.average}</td><td>{x.gpa}</td><td>{x.absent}</td></tr>)}</tbody></table>
        {!r.ranking.length && <p className="empty">{t('empty')}</p>}</div></>}</section>);
}
