import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusPill } from '../components/StatusPill';
import { formatTimestamp } from '../lib/format';
import { folioStore } from '../lib/storage';
import type {
  Project,
  ReviewRequest,
  ReviewStatus,
  UpdateVersion,
} from '../types/folio';

type InboxFilter = 'all' | ReviewStatus | 'feedback';

interface InboxEntry {
  id: string;
  kind: ReviewStatus | 'feedback';
  title: string;
  detail: string;
  timestamp: string;
  projectId: string;
  projectTitle: string;
  versionId: string;
  versionLabel: string;
  status: ReviewStatus;
}

export function InboxPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [updates, setUpdates] = useState<UpdateVersion[]>([]);
  const [reviews, setReviews] = useState<ReviewRequest[]>([]);
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.title = 'Inbox — Designer Workspace | Folio';
  }, []);

  useEffect(() => {
    async function loadInbox() {
      const [loadedProjects, loadedUpdates, loadedReviews] = await Promise.all([
        folioStore.listProjects(),
        folioStore.listAllUpdates(),
        folioStore.listAllReviews(),
      ]);
      setProjects(loadedProjects);
      setUpdates(loadedUpdates);
      setReviews(loadedReviews);
      setIsLoading(false);
    }

    void loadInbox();
  }, []);

  const entries: InboxEntry[] = useMemo(() => {
    const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));
    const updateMap = Object.fromEntries(updates.map((u) => [u.id, u]));

    const reviewEntries: InboxEntry[] = reviews.map((review) => {
      const project = projectMap[review.projectId];
      const update = updateMap[review.versionId];
      return {
        id: `rev-${review.id}`,
        kind: review.status,
        title: update?.title ?? 'Submitted Version',
        detail:
          review.status === 'pending'
            ? 'Pending Client Review'
            : review.status === 'changes_requested'
              ? 'Client requested changes'
              : 'Approved by client',
        timestamp: review.decidedAt ?? review.submittedAt,
        projectId: review.projectId,
        projectTitle: project?.title ?? 'Project',
        versionId: review.versionId,
        versionLabel: update?.versionLabel ?? 'v?',
        status: review.status,
      };
    });

    const feedbackEntries: InboxEntry[] = reviews.flatMap((review) => {
      const project = projectMap[review.projectId];
      const update = updateMap[review.versionId];
      return review.feedback.map((item) => ({
        id: `fb-${item.id}`,
        kind: 'feedback' as const,
        title: `${item.authorName}: "${item.body}"`,
        detail: `Feedback on ${update?.title ?? 'Version'}`,
        timestamp: item.createdAt,
        projectId: review.projectId,
        projectTitle: project?.title ?? 'Project',
        versionId: review.versionId,
        versionLabel: update?.versionLabel ?? 'v?',
        status: review.status,
      }));
    });

    return [...feedbackEntries, ...reviewEntries]
      .filter((entry) => filter === 'all' || entry.kind === filter)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [projects, updates, reviews, filter]);

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Inbox</h1>
          <p className="shell-subtitle">
            New feedback, change requests, approvals, and pending reviews—each item
            opens the linked Project and Version.
          </p>
        </div>
      </div>

      <div className="filter-bar workspace-section">
        <div className="filter-group">
          <label className="form-label" htmlFor="inbox-filter-select">
            Filter activity
          </label>
          <select
            id="inbox-filter-select"
            className="select-control"
            value={filter}
            onChange={(e) => setFilter(e.target.value as InboxFilter)}
          >
            <option value="all">All activity</option>
            <option value="pending">Pending Reviews</option>
            <option value="changes_requested">Changes Requested</option>
            <option value="approved">Approved</option>
            <option value="feedback">Feedback comments</option>
          </select>
        </div>
      </div>

      <section className="workspace-section" aria-label="Inbox items">
        {isLoading ? (
          <p className="shell-subtitle">Loading inbox…</p>
        ) : entries.length === 0 ? (
          <div className="empty-state-box">
            <h2>Inbox is clear</h2>
            <p>
              When you submit a Version for review or receive client Feedback, Request
              Changes, or Approval, each item will appear here with a direct link to
              that Project and Version.
            </p>
          </div>
        ) : (
          <div className="inbox-list">
            {entries.map((entry) => (
              <Link
                key={entry.id}
                to={`/workspace/projects?project=${entry.projectId}&version=${entry.versionId}`}
                className="inbox-item"
              >
                <div style={{ minWidth: 0 }}>
                  <div className="update-title-row">
                    <span className="version-pill tabular-nums">
                      {entry.versionLabel}
                    </span>
                    <strong>{entry.title}</strong>
                  </div>
                  <div className="update-timestamp" style={{ marginTop: '0.25rem' }}>
                    {entry.projectTitle} · {entry.detail} ·{' '}
                    {formatTimestamp(entry.timestamp)}
                  </div>
                </div>
                <StatusPill status={entry.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
