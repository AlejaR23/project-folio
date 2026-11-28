import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircleIcon, FolioMarkIcon, FolderIcon } from '../components/Icons';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Organize a Project',
    description:
      'Create a dedicated Project inside your Workspace and grant access to authorized Project Members.',
  },
  {
    step: '02',
    title: 'Prepare an Update & Version',
    description:
      'Bundle deliverables and creative context into an Update with an identifiable Version.',
  },
  {
    step: '03',
    title: 'Submit for Review',
    description:
      'Start a formal Review Request tied to that specific Version so the client knows exactly what to inspect.',
  },
  {
    step: '04',
    title: 'Client Review, Feedback & Approval',
    description:
      'Clients inspect the submission in the Client Portal, leave Feedback, and record Request Changes or Approve.',
  },
];

export function HomePage() {
  useEffect(() => {
    document.title = 'Folio — Creative Project Repository & Client Review';
  }, []);

  return (
    <div className="entry-page">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="entry-topbar">
        <Link className="brand-link" to="/" translate="no">
          <span className="brand-mark">
            <FolioMarkIcon />
          </span>
          <span>Folio</span>
        </Link>
      </div>

      <main id="main-content" className="entry-main">
        <section className="hero-section">
          <h1 className="hero-title">
            Structured creative delivery and clear client approvals.
          </h1>
          <p className="hero-lead">
            Choose a space to enter. Folio separates the studio workspace where
            designers prepare Updates and Versions from the private Client Portal where
            clients review deliverables and record decisions.
          </p>
        </section>

        <section className="spaces-split" aria-label="Choose a Folio space">
          <article className="space-panel">
            <div>
              <div className="space-panel-header">
                <span className="space-icon">
                  <FolderIcon />
                </span>
                <h2>Designer Workspace</h2>
              </div>
              <p>
                Organize client Projects, attach creative files to versioned Updates,
                and trigger Submit for Review.
              </p>
            </div>
            <div className="btn-row">
              <Link className="btn btn-primary" to="/workspace">
                Enter Designer Workspace
              </Link>
            </div>
          </article>

          <article className="space-panel">
            <div>
              <div className="space-panel-header">
                <span className="space-icon">
                  <CheckCircleIcon />
                </span>
                <h2>Client Portal</h2>
              </div>
              <p>
                Inspect submitted Versions for authorized Projects, share Feedback, and
                record Request Changes or Approve.
              </p>
            </div>
            <div className="btn-row">
              <Link className="btn btn-secondary" to="/portal">
                Enter Client Portal
              </Link>
            </div>
          </article>
        </section>

        <section className="workflow-section" aria-labelledby="workflow-heading">
          <h2 id="workflow-heading" className="workflow-heading">
            How the creative review cycle works
          </h2>
          <ol className="workflow-list">
            {WORKFLOW_STEPS.map((item) => (
              <li key={item.step} className="workflow-item">
                <span className="workflow-step-num tabular-nums">{item.step}</span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>
            <strong translate="no">Folio</strong> — Local-First Creative Repository
          </span>
          <span>Stage 3 · Select a space to begin</span>
        </div>
      </footer>
    </div>
  );
}
