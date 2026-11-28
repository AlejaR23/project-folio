import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FolioMarkIcon } from './Icons';

interface AppShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Overview' },
  { to: '/workspace', label: 'Designer Workspace' },
  { to: '/portal', label: 'Client Portal' },
];

export function AppShell({ children }: AppShellProps) {
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand-link" to="/" translate="no">
            <span className="brand-mark">
              <FolioMarkIcon />
            </span>
            <span>Folio</span>
          </Link>

          <nav className="main-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isCurrent = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="nav-link"
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main id="main-content" className="main-content">
        {children}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>
            <strong translate="no">Folio</strong> — Application Foundation Shell
          </span>
          <span>Stage 2 · Backend &amp; Supabase auth scheduled in Stage 3</span>
        </div>
      </footer>
    </div>
  );
}
