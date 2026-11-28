import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from '../components/Icons';
import { folioStore } from '../lib/storage';
import { useTheme } from '../lib/useTheme';

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [counts, setCounts] = useState<{ projects: number; reviews: number } | null>(
    null,
  );

  useEffect(() => {
    document.title = 'Settings | Folio';
  }, []);

  useEffect(() => {
    async function loadStats() {
      const [projects, reviews] = await Promise.all([
        folioStore.listProjects(),
        folioStore.listAllReviews(),
      ]);
      setCounts({ projects: projects.length, reviews: reviews.length });
    }
    void loadStats();
  }, []);

  const isDark = theme === 'dark';

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Settings</h1>
          <p className="shell-subtitle">
            Manage appearance preferences and inspect local-first browser storage.
          </p>
        </div>
      </div>

      <div className="settings-stack">
        <section className="panel-card form-card">
          <h2>Appearance</h2>
          <p className="shell-panel-desc">
            Switch between <strong>Light</strong> (gallery paper) and{' '}
            <strong>Dark</strong> (studio slate) modes. Your preference is saved
            locally.
          </p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={toggleTheme}
              aria-pressed={isDark}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
              <span>
                Current theme: {isDark ? 'Dark Studio' : 'Light Gallery'} (Switch)
              </span>
            </button>
          </div>
        </section>

        <section className="panel-card form-card">
          <h2>Local Storage (IndexedDB)</h2>
          <p className="shell-panel-desc">
            Folio is running in local-first mode. Projects, Updates, Versions, Review
            Requests, and deliverable files stay in this browser’s{' '}
            <code>IndexedDB</code> without sending data to any external server.
          </p>
          <div className="settings-metrics">
            <div className="metric-box">
              <span className="metric-label">Stored Projects</span>
              <strong className="metric-value tabular-nums">
                {counts ? counts.projects : '—'}
              </strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Submitted Review Requests</span>
              <strong className="metric-value tabular-nums">
                {counts ? counts.reviews : '—'}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
