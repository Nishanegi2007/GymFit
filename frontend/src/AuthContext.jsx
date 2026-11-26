import { createContext, useContext, useMemo, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gymfit-session')) || null; } catch { return null; }
  });
  const save = value => { setSession(value); value ? localStorage.setItem('gymfit-session', JSON.stringify(value)) : localStorage.removeItem('gymfit-session'); };
  const signIn = async (path, body) => save(await api(`/auth/${path}`, { method: 'POST', body: JSON.stringify(body) }));
  const logout = async () => {
    if (session?.accessToken) await api('/auth/logout', { method: 'POST', token: session.accessToken }).catch(() => {});
    save(null);
  };
  const value = useMemo(() => ({ session, signIn, logout }), [session]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
