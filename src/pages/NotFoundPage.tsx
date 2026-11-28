import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found | Folio';
  }, []);

  return (
    <section className="shell-panel">
      <h1>Page not found</h1>
      <p className="shell-panel-desc">
        The route you requested does not exist in Folio. Choose one of the main spaces
        below to continue.
      </p>
      <div className="btn-row" style={{ marginTop: '1.25rem' }}>
        <Link className="btn btn-primary" to="/">
          Go to Overview
        </Link>
        <Link className="btn btn-secondary" to="/workspace">
          Designer Workspace
        </Link>
        <Link className="btn btn-secondary" to="/portal">
          Client Portal
        </Link>
      </div>
    </section>
  );
}
