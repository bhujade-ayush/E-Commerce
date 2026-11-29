import { createContext, useContext, useMemo, useState } from 'react';

// ─────────────────────────────────────────────────────────────
// MOCK authentication — frontend only.
// Replace the bodies of login() and signup() with calls to your
// backend (e.g. POST /api/login). Never check passwords in the browser.
//
// For demos:
//   • any valid email + password signs in
//   • an email ending in "@fail.test" shows the "wrong password" error
//   • "taken@example.com" shows the "account already exists" error on sign-up
// ─────────────────────────────────────────────────────────────

const AuthContext = createContext(null);
const STORAGE_KEY = 'storefront-user';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function loadUser() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

/** "Remember me" → localStorage (survives closing the browser); otherwise sessionStorage (this tab only). */
function saveUser(user, remember) {
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (user) (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable — user stays signed in for this visit only */
  }
}

function nameFromEmail(email) {
  const first = email.split('@')[0].split(/[._-]/)[0] || 'Shopper';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const value = useMemo(
    () => ({
      user,
      isLoggedIn: Boolean(user),

      async login({ email, password, remember = true }) {
        await wait(700); // simulated network delay
        if (email.toLowerCase().endsWith('@fail.test')) {
          throw new Error('Incorrect email or password.');
        }
        if (!email || !password) throw new Error('Enter your email and password.');
        const next = { name: nameFromEmail(email), email };
        saveUser(next, remember);
        setUser(next);
      },

      async signup({ name, email, phone }) {
        await wait(900);
        if (email.toLowerCase() === 'taken@example.com') {
          throw new Error('An account with this email already exists.');
        }
        const next = { name: name.trim(), email, phone: phone || undefined };
        saveUser(next, true);
        setUser(next);
      },

      logout() {
        saveUser(null);
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
