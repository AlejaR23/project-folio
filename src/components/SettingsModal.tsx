import { useEffect, useRef, useState } from 'react';
import { folioStore } from '../lib/storage';
import { useTheme } from '../lib/useTheme';
import { CloseIcon, MoonIcon, SunIcon } from './Icons';

interface SettingsModalProps {
  onClose: () => void;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const { theme, toggleTheme } = useTheme();
  const [counts, setCounts] = useState<{ projects: number; reviews: number } | null>(
    null,
  );
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    async function loadStats() {
      const [projects, reviews] = await Promise.all([
        folioStore.listProjects(),
        folioStore.listAllReviews(),
      ]);
      if (!cancelled) {
        setCounts({ projects: projects.length, reviews: reviews.length });
      }
    }
    void loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const isDark = theme === 'dark';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="settings-modal-dialog">
        <div className="preview-dialog-header">
          <div>
            <h2 id="settings-modal-title" style={{ fontSize: '1.1875rem' }}>
              Settings
            </h2>
            <p className="update-timestamp">
              Appearance and local browser storage preferences
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close settings"
            onClick={onClose}
          >
            <CloseIcon />
            <span>Close</span>
          </button>
        </div>

        <div className="settings-modal-body">
          <section className="form-card">
            <h3 style={{ fontSize: '1rem' }}>Appearance</h3>
            <p className="update-timestamp">
              Switch between <strong>Light Gallery</strong> and{' '}
              <strong>Dark Studio</strong> modes. Saved locally in your browser.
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

          <section
            className="form-card"
            style={{
              paddingTop: '1rem',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            <h3 style={{ fontSize: '1rem' }}>Local Storage (IndexedDB)</h3>
            <p className="update-timestamp">
              Folio runs in local-first mode. Projects, Updates, Versions, Review
              Requests, Calendar items, and files stay in this browser’s{' '}
              <code>IndexedDB</code>.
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
      </div>
    </div>
  );
}
