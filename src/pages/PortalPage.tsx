import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { StatusPill } from '../components/StatusPill';
import { formatTimestamp } from '../lib/format';
import { folioStore } from '../lib/storage';
import type { Project, ReviewRequest, UpdateVersion } from '../types/folio';

type PortalTab = 'assigned' | 'pending' | 'history';

interface PortalTabConfig {
  id: PortalTab;
  label: string;
  heading: string;
  description: string;
}

const PORTAL_TABS: PortalTabConfig[] = [
  {
    id: 'assigned',
    label: 'Assigned Projects',
    heading: 'Assigned Projects',
    description: 'Creative Projects shared with you for Client Review in Folio.',
  },
  {
    id: 'pending',
    label: 'Pending Reviews',
    heading: 'Pending Review Requests',
    description:
      'Submitted Versions awaiting Client Review. Interactive Feedback, Request Changes, and Approve actions arrive next.',
  },
  {
    id: 'history',
    label: 'Decision History',
    heading: 'Approval & Revision History',
    description:
      'Chronological record of Review Requests and decisions tied to each Version.',
  },
];

function isPortalTab(value: string | null): value is PortalTab {
  return value === 'assigned' || value === 'pending' || value === 'history';
}

export function PortalPage() {
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [reviews, setReviews] = useState<ReviewRequest[]>([]);
  const [updatesById, setUpdatesById] = useState<Record<string, UpdateVersion>>({});

  const rawTab = searchParams.get('tab');
  const activeId: PortalTab = isPortalTab(rawTab) ? rawTab : 'assigned';
  const activeTab = PORTAL_TABS.find((tab) => tab.id === activeId) ?? PORTAL_TABS[0];

  useEffect(() => {
    document.title = `Client Portal — ${activeTab.label} | Folio`;
  }, [activeTab.label]);

  useEffect(() => {
    async function loadPortalData() {
      const [loadedProjects, loadedReviews] = await Promise.all([
        folioStore.listProjects(),
        folioStore.listAllReviews(),
      ]);

      const updateEntries: Array<[string, UpdateVersion]> = [];
      for (const project of loadedProjects) {
        const projectUpdates = await folioStore.listProjectUpdates(project.id);
        for (const update of projectUpdates) {
          updateEntries.push([update.id, update]);
        }
      }

      setProjects(loadedProjects);
      setReviews(loadedReviews);
      setUpdatesById(Object.fromEntries(updateEntries));
    }

    void loadPortalData();
  }, []);

  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const pendingReviews = reviews.filter((r) => r.status === 'pending');
  const decidedReviews = reviews.filter((r) => r.status !== 'pending');

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Client Portal</h1>
          <p className="shell-subtitle">
            Review submitted creative Versions, inspect deliverables, and track
            decisions.
          </p>
        </div>
      </div>

      <section className="panel-card" style={{ marginTop: '1.5rem' }}>
        <h2>{activeTab.heading}</h2>
        <p className="shell-subtitle">{activeTab.description}</p>

        {activeTab.id === 'assigned' ? (
          projects.length === 0 ? (
            <div className="empty-state-box" style={{ marginTop: '1.25rem' }}>
              <h3>No projects assigned yet</h3>
              <p>
                Projects shared with you for Client Review will appear here once a
                designer creates a Project and submits work for review.
              </p>
            </div>
          ) : (
            <div className="portal-review-list">
              {projects.map((project) => (
                <div key={project.id} className="portal-review-item">
                  <div>
                    <strong>{project.title}</strong>
                    <div className="update-timestamp">Client: {project.clientName}</div>
                  </div>
                  <StatusPill status="draft" />
                </div>
              ))}
            </div>
          )
        ) : null}

        {activeTab.id === 'pending' ? (
          pendingReviews.length === 0 ? (
            <div className="empty-state-box" style={{ marginTop: '1.25rem' }}>
              <h3>No pending Review Requests</h3>
              <p>
                Submitted Versions awaiting Client Review will appear here as soon as a
                Review Request is opened.
              </p>
            </div>
          ) : (
            <div className="portal-review-list">
              {pendingReviews.map((review) => {
                const project = projectMap[review.projectId];
                const update = updatesById[review.versionId];
                return (
                  <div key={review.id} className="portal-review-item">
                    <div>
                      <div className="update-title-row">
                        {update ? (
                          <span className="version-pill tabular-nums">
                            {update.versionLabel}
                          </span>
                        ) : null}
                        <strong>{update?.title ?? 'Submitted Version'}</strong>
                      </div>
                      <div className="update-timestamp">
                        {project?.title ?? 'Project'} · Submitted{' '}
                        {formatTimestamp(review.submittedAt)}
                      </div>
                    </div>
                    <StatusPill status={review.status} />
                  </div>
                );
              })}
            </div>
          )
        ) : null}

        {activeTab.id === 'history' ? (
          decidedReviews.length === 0 ? (
            <div className="empty-state-box" style={{ marginTop: '1.25rem' }}>
              <h3>No completed decisions yet</h3>
              <p>
                Interactive Client Review actions (Feedback, Request Changes, and
                Approve) will populate this timeline in the next increment.
              </p>
            </div>
          ) : (
            <div className="portal-review-list">
              {decidedReviews.map((review) => {
                const project = projectMap[review.projectId];
                const update = updatesById[review.versionId];
                return (
                  <div key={review.id} className="portal-review-item">
                    <div>
                      <strong>
                        {project?.title} — {update?.versionLabel}
                      </strong>
                      <div className="update-timestamp">
                        {formatTimestamp(review.submittedAt)}
                      </div>
                    </div>
                    <StatusPill status={review.status} />
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </section>
    </>
  );
}
