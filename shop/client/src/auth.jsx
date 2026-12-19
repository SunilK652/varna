import { createContext, useContext, useEffect, useState } from 'react';
import { api, utoken } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!utoken.get());
  useEffect(() => {
    if (!utoken.get()) return;
    api.uget('/me').then(setUser).catch(() => utoken.clear()).finally(() => setReady(true));
  }, []);
  const login = (token, u) => { utoken.set(token); setUser(u); };
  const logout = () => { utoken.clear(); setUser(null); };
  return <Ctx.Provider value={{ user, setUser, ready, login, logout }}>{children}</Ctx.Provider>;
}
