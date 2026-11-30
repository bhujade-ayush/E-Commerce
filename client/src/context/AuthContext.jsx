import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';


const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true); 

  useEffect(() => {
    let cancelled = false;
    api('/api/auth/me')
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {

      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoggedIn: Boolean(user),
      checking,

      async login({ email, password, remember = true }) {
        const data = await api('/api/auth/login', { method: 'POST', body: { email, password, remember } });
        setUser(data.user);
      },

      async signup({ name, email, phone, password }) {
        const data = await api('/api/auth/signup', { method: 'POST', body: { name, email, phone, password } });
        setUser(data.user);
      },

      async logout() {
        try {
          await api('/api/auth/logout', { method: 'POST' });
        } finally {
          setUser(null); 
        }
      },
    }),
    [user, checking],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
