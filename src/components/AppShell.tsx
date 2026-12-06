import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { folioStore } from '../lib/storage';
import { useTheme } from '../lib/useTheme';
import {
  CalendarIcon,
  CheckCircleIcon,
  CloseIcon,
  FolioMarkIcon,
  FolderIcon,
  InboxIcon,
  LayoutGridIcon,
  MenuIcon,
  MessageSquareIcon,
  MoonIcon,
  PanelLeftCollapseIcon,
  PanelLeftExpandIcon,
  SettingsIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from './Icons';
import { SettingsModal } from './SettingsModal';

export type ShellMode = 'designer' | 'client';

interface AppShellProps {
  mode: ShellMode;
  children: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType;
  isActive: (pathname: string, search: string) => boolean;
}

const DESIGNER_NAV_ITEMS: NavItem[] = [
  {
    to: '/workspace',
    label: 'Overview',
    icon: LayoutGridIcon,
    isActive: (pathname) => pathname === '/workspace',
  },
  {
    to: '/workspace/projects',
    label: 'Projects',
    icon: FolderIcon,
    isActive: (pathname) => pathname === '/workspace/projects',
  },
  {
    to: '/workspace/calendar',
    label: 'Calendar',
    icon: CalendarIcon,
    isActive: (pathname) => pathname === '/workspace/calendar',
  },
  {
    to: '/workspace/clients',
    label: 'Clients',
    icon: UsersIcon,
    isActive: (pathname) => pathname === '/workspace/clients',
  },
  {
    to: '/workspace/inbox',
    label: 'Inbox',
    icon: InboxIcon,
    isActive: (pathname) => pathname === '/workspace/inbox',
  },
];

const CLIENT_NAV_ITEMS: NavItem[] = [
  {
    to: '/portal?tab=assigned',
    label: 'Assigned Projects',
    icon: FolderIcon,
    isActive: (pathname, search) => {
      if (pathname !== '/portal') return false;
      const tab = new URLSearchParams(search).get('tab');
      return !tab || tab === 'assigned';
    },
  },
  {
    to: '/portal?tab=pending',
    label: 'Pending Reviews',
    icon: MessageSquareIcon,
    isActive: (pathname, search) =>
      pathname === '/portal' && new URLSearchParams(search).get('tab') === 'pending',
  },
  {
    to: '/portal?tab=history',
    label: 'Decision History',
    icon: CheckCircleIcon,
    isActive: (pathname, search) =>
      pathname === '/portal' && new URLSearchParams(search).get('tab') === 'history',
  },
];

export function AppShell({ mode, children }: AppShellProps) {
  const { pathname, search } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingInboxCount, setPendingInboxCount] = useState(0);
  const isDark = theme === 'dark';

  const basePath = mode === 'designer' ? '/workspace' : '/portal';
  const spaceLabel = mode === 'designer' ? 'Designer Workspace' : 'Client Portal';
  const primaryItems = mode === 'designer' ? DESIGNER_NAV_ITEMS : CLIENT_NAV_ITEMS;
  const activePrimaryIndex = primaryItems.findIndex((item) =>
    item.isActive(pathname, search),
  );

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (mode !== 'designer') {
      return;
    }
    let cancelled = false;
    void folioStore.listAllReviews().then((reviews) => {
      if (cancelled) return;
      const count = reviews.filter((r) => r.status === 'pending').length;
      setPendingInboxCount(count);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'app-shell--collapsed' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {/* Mobile drawer trigger bar (hidden on desktop) */}
      <div className="mobile-topbar">
        <Link className="brand-link" to={basePath} translate="no">
          <span className="brand-mark">
            <FolioMarkIcon />
          </span>
          <span>Folio</span>
        </Link>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-expanded={mobileMenuOpen}
          aria-controls="app-sidebar"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          <span>Menu</span>
        </button>
      </div>

      {mobileMenuOpen ? (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      <aside
        id="app-sidebar"
        className={`app-sidebar ${mobileMenuOpen ? 'app-sidebar--open' : ''} ${sidebarCollapsed ? 'app-sidebar--collapsed' : ''}`}
        aria-label={`${spaceLabel} sidebar`}
      >
        <div>
          <div className="sidebar-brand-row">
            <Link
              className="brand-link"
              to={basePath}
              translate="no"
              aria-label={sidebarCollapsed ? 'Folio' : undefined}
              data-tooltip={sidebarCollapsed ? 'Folio' : undefined}
            >
              <span className="brand-mark">
                <FolioMarkIcon />
              </span>
              <span>Folio</span>
            </Link>
            <div className="sidebar-context-label">{spaceLabel}</div>
          </div>

          <nav
            className="sidebar-nav sidebar-nav--primary"
            aria-label={`${spaceLabel} navigation`}
          >
            <span
              className="sidebar-active-pill"
              aria-hidden="true"
              style={{
                transform: `translateY(${Math.max(activePrimaryIndex, 0) * 48}px)`,
                opacity: activePrimaryIndex >= 0 ? 1 : 0,
              }}
            />
            {primaryItems.map((item) => {
              const Icon = item.icon;
              const isCurrent = item.isActive(pathname, search);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="sidebar-link"
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={sidebarCollapsed ? item.label : undefined}
                  data-tooltip={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon />
                  <span>{item.label}</span>
                  {item.to === '/workspace/inbox' && pendingInboxCount > 0 ? (
                    <span
                      className="sidebar-count-pill tabular-nums"
                      aria-hidden="true"
                    >
                      {pendingInboxCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <nav className="sidebar-nav" aria-label="Account and preferences">
            <Link
              to={`${basePath}/profile`}
              className="sidebar-link"
              aria-current={pathname === `${basePath}/profile` ? 'page' : undefined}
              aria-label={sidebarCollapsed ? 'Profile' : undefined}
              data-tooltip={sidebarCollapsed ? 'Profile' : undefined}
            >
              <UserIcon />
              <span>Profile</span>
            </Link>

            <button
              type="button"
              className="sidebar-link sidebar-action-btn"
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              aria-label={sidebarCollapsed ? 'Settings' : undefined}
              data-tooltip={sidebarCollapsed ? 'Settings' : undefined}
              onClick={() => {
                setMobileMenuOpen(false);
                setSettingsOpen(true);
              }}
            >
              <SettingsIcon />
              <span>Settings</span>
            </button>
          </nav>

          <button
            type="button"
            className="sidebar-theme-btn"
            onClick={toggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            data-tooltip={
              sidebarCollapsed ? (isDark ? 'Light mode' : 'Dark mode') : undefined
            }
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
            <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
          </button>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            data-tooltip={sidebarCollapsed ? 'Expand sidebar' : undefined}
          >
            {sidebarCollapsed ? <PanelLeftExpandIcon /> : <PanelLeftCollapseIcon />}
            <span>Collapse sidebar</span>
          </button>
        </div>
      </aside>

      <div className="main-column">
        <main id="main-content" className="main-content">
          {children}
        </main>

        <footer className="site-footer">
          <div className="site-footer-inner">
            <span>
              <strong translate="no">Folio</strong> — {spaceLabel}
            </span>
            <span>Stage 3 · Stored locally in your browser (IndexedDB)</span>
          </div>
        </footer>
      </div>

      {settingsOpen ? <SettingsModal onClose={() => setSettingsOpen(false)} /> : null}
    </div>
  );
}
