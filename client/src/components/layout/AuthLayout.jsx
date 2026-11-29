import { Link, Outlet } from 'react-router-dom';
import Icon from '../ui/Icon.jsx';
import { Logo } from './Header.jsx';
import { container } from '../ui/styles.js';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-line bg-white">
        <div className={`${container} flex h-18 items-center justify-between gap-4`}>
          <Logo />
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold no-underline">
            <Icon name="chevronLeft" size={18} />
            Back to store
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-110 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <Outlet />
        </div>
      </main>

      <footer className="px-4 pb-8 text-center text-[13px] text-muted">
        © {new Date().getFullYear()} Storefront ·{' '}
        <a href="#" className="text-muted">Privacy</a> ·{' '}
        <a href="#" className="text-muted">Terms</a>
      </footer>
    </div>
  );
}
