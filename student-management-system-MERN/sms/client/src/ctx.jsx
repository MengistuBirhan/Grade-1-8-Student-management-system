import React, { createContext, useContext, useState, useEffect } from 'react';
import api from './api.js'; import { dict } from './i18n.js';
const Ctx = createContext();
export const useApp = () => useContext(Ctx);
export function AppProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');
  useEffect(() => { localStorage.setItem('lang', lang); document.documentElement.lang = lang; }, [lang]);
  const t = (k) => dict[k]?.[lang] || k;
  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user)); setUser(data.user); };
  const logout = () => { localStorage.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, lang, setLang, t, login, logout }}>{children}</Ctx.Provider>;
}
