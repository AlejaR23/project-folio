import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolioMarkIcon } from '../components/Icons';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found | Folio';
  }, []);

  return (
    <div className="entry-page">
      <div className="entry-topbar">
        <Link className="brand-link" to="/" translate="no">
          <span className="brand-mark">
            <FolioMarkIcon />
          </span>
          <span>Folio</span>
        </Link>
      </div>

      <main id="main-content" className="entry-main">
        <section className="panel-card">
          <h1>Page not found</h1>
          <p className="shell-subtitle">
            The route you requested does not exist in Folio. Return to the entrance to
            choose your space.
          </p>
          <div className="btn-row" style={{ marginTop: '1.25rem' }}>
            <Link className="btn btn-primary" to="/">
              Back to Folio Entry
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
