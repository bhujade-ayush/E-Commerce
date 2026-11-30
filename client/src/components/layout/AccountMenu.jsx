import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { btn } from '../ui/styles.js';
import { useAuth } from '../../context/AuthContext.jsx';

const rowClass =
  'flex min-h-11 w-full items-center rounded-lg px-3 text-left text-[15px] text-ink no-underline hover:bg-surface hover:text-ink';

/**
 * Header account button (desktop).
 * Signed out: person icon → /login (remembers the page you were on).
 * Signed in:  initial in a circle → small dropdown with name, links and "Log out".
 */
export default function AccountMenu() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        to="/login"
        state={{ from: location.pathname + location.search }}
        aria-label="Sign in"
        className={`${btn.icon} hidden md:inline-flex`}
      >
        <Icon name="user" size={22} />
      </Link>
    );
  }

  const initial = user.name?.charAt(0).toUpperCase() || '?';

  return (
    <div ref={wrapRef} className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Account: ${user.name}`}
        className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface"
      >
        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
          {initial}
        </span>
      </button>

      {open && (
        <div
          id="account-menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-xl border border-line bg-white p-2 shadow-[0_12px_32px_rgba(22,24,29,0.14)]"
        >
          <div className="px-3 pb-2 pt-1.5">
            <p className="m-0 font-semibold">{user.name}</p>
            <p className="m-0 truncate text-sm text-muted">{user.email}</p>
          </div>
          <div className="my-1 border-t border-line" />
          <Link to="/orders" className={rowClass}>My orders</Link>
          <a href="#" className={rowClass}>Wishlist</a>
          <a href="#" className={rowClass}>Account settings</a>
          <div className="my-1 border-t border-line" />
          <button type="button" onClick={logout} className={`${rowClass} text-sale hover:text-sale`}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** Account links for the phone menu in the header. */
export function MobileAccountLinks() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const linkClass = 'flex min-h-12 items-center border-b border-line text-base font-medium text-ink no-underline last:border-0';

  if (!user) {
    return (
      <>
        <Link to="/login" state={{ from: location.pathname + location.search }} className={linkClass}>
          Sign in
        </Link>
        <Link to="/signup" state={{ from: location.pathname + location.search }} className={linkClass}>
          Create account
        </Link>
      </>
    );
  }
  return (
    <>
      <span className="flex min-h-12 items-center border-b border-line text-sm text-muted">Signed in as {user.name}</span>
      <button type="button" onClick={logout} className={`${linkClass} w-full text-left text-sale`}>
        Log out
      </button>
    </>
  );
}
