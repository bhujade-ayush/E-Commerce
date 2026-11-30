import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

// Real authentication through the backend (/api/auth/*).
// The login token lives in an httpOnly cookie set by the server, so this file
// never sees or stores it. It only keeps the user's name and email for the UI.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true); // true until we know whether someone is signed in

  // When the site opens, ask the server who (if anyone) is signed in.
  useEffect(() => {
    let cancelled = false;
    api('/api/auth/me')
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        /* server unreachable: treat as signed out */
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
          setUser(null); // sign out in the UI even if the request fails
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
