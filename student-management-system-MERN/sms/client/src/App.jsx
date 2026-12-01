import React, { useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { useApp } from './ctx.jsx'; import { msg } from './api.js';
import { Dashboard, Students, Users, Grades, Report, Attendance, Fees, Payroll, Timetable, Library, Notifications, SchoolReport } from './pages.jsx';

const NAV = [ // [path, key, roles, element]
  ['/', 'dashboard', ['admin', 'teacher', 'student', 'parent'], <Dashboard />],
  ['/students', 'students', ['admin', 'teacher'], <Students />],
  ['/users', 'users', ['admin'], <Users />],
  ['/grades', 'grades', ['admin', 'teacher', 'student', 'parent'], <Grades />],
  ['/report', 'report', ['admin', 'teacher', 'student', 'parent'], <Report />],
  ['/attendance', 'attendance', ['admin', 'teacher', 'student', 'parent'], <Attendance />],
  ['/school-report', 'schoolreport', ['admin', 'teacher'], <SchoolReport />],
  ['/fees', 'fees', ['admin', 'student', 'parent'], <Fees />],
  ['/payroll', 'payroll', ['admin'], <Payroll />],
  ['/timetable', 'timetable', ['admin', 'teacher', 'student', 'parent'], <Timetable />],
  ['/library', 'library', ['admin', 'teacher', 'student', 'parent'], <Library />],
  ['/notifications', 'notifications', ['admin', 'teacher', 'student', 'parent'], <Notifications />],
];

function Login() {
  const { login, t, lang, setLang } = useApp(); const [email, setEmail] = useState('admin@school.et'); const [password, setPassword] = useState('Pass@1234'); const [err, setErr] = useState('');
  const go = async (e) => { e.preventDefault(); try { await login(email, password); } catch (x) { setErr(msg(x)); } };
  return (<div className="login"><div className="login-art"><h1>{t('welcome')}</h1><p>Students · Grades · Attendance · Fees · Library</p></div>
    <form onSubmit={go} className="login-form"><button type="button" className="link" onClick={() => setLang(lang === 'en' ? 'am' : 'en')}>{lang === 'en' ? 'አማርኛ' : 'English'}</button>
      <h2>{t('signin')}</h2><label>{t('email')}<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>{t('password')}<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}<button className="btn">{t('signin')}</button></form></div>);
}

export default function App() {
  const { user, logout, t, lang, setLang } = useApp();
  if (!user) return <Routes><Route path="*" element={<Login />} /></Routes>;
  const items = NAV.filter((n) => n[2].includes(user.role));
  return (<div className="shell"><aside className="side no-print"><div className="brand">SMS<small>{user.role}</small></div>
    <nav>{items.map(([p, k]) => <NavLink key={p} to={p} end={p === '/'}>{t(k)}</NavLink>)}</nav>
    <div className="foot"><button className="link" onClick={() => setLang(lang === 'en' ? 'am' : 'en')}>{lang === 'en' ? 'አማርኛ' : 'English'}</button><button className="link" onClick={logout}>{t('signout')}</button></div></aside>
    <main><Routes>{items.map(([p, , , el]) => <Route key={p} path={p} element={el} />)}<Route path="*" element={<Navigate to="/" />} /></Routes></main></div>);
}
