import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircleIcon, FolderIcon } from '../components/Icons';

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
    <>
      <section className="hero-section">
        <h1 className="hero-title">
          Structured creative delivery and clear client approvals.
        </h1>
        <p className="hero-lead">
          Folio brings projects, versioned updates, review requests, client feedback,
          and approval decisions into one organized repository—separating the studio
          workflow from scattered chats and ad-hoc file transfers.
        </p>

        <div className="btn-row">
          <Link className="btn btn-primary" to="/workspace">
            Open Designer Workspace
          </Link>
          <Link className="btn btn-secondary" to="/portal">
            Open Client Portal
          </Link>
        </div>
      </section>

      <section className="spaces-split" aria-label="Product spaces">
        <article className="space-panel">
          <div>
            <div className="space-panel-header">
              <span className="space-icon">
                <FolderIcon />
              </span>
              <h2>Designer Workspace</h2>
            </div>
            <p>
              Organize active client Projects, upload Updates with identifiable
              Versions, manage Project Members, and trigger Submit for Review.
            </p>
          </div>
          <div className="btn-row">
            <Link className="btn btn-secondary" to="/workspace">
              Enter Workspace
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
              Access authorized Projects only, inspect submitted Versions, leave
              contextual Feedback, and record Request Changes or Approve decisions.
            </p>
          </div>
          <div className="btn-row">
            <Link className="btn btn-secondary" to="/portal">
              Enter Portal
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
    </>
  );
}
