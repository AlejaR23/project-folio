import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusPill } from '../components/StatusPill';
import { formatTimestamp } from '../lib/format';
import { folioStore } from '../lib/storage';
import type {
  CalendarEvent,
  Project,
  ReviewRequest,
  UpdateVersion,
} from '../types/folio';

interface UpcomingItem {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  to: string;
}

export function WorkspaceOverviewPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [updates, setUpdates] = useState<UpdateVersion[]>([]);
  const [reviews, setReviews] = useState<ReviewRequest[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    document.title = 'Overview — Designer Workspace | Folio';
  }, []);

  useEffect(() => {
    async function loadOverview() {
      const [loadedProjects, loadedUpdates, loadedReviews, loadedEvents] =
        await Promise.all([
          folioStore.listProjects(),
          folioStore.listAllUpdates(),
          folioStore.listAllReviews(),
          folioStore.listCalendarEvents(),
        ]);

      setProjects(loadedProjects);
      setUpdates(loadedUpdates);
      setReviews(loadedReviews);
      setEvents(loadedEvents);
      setIsLoading(false);
    }

    void loadOverview();
  }, []);

  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const updateMap = Object.fromEntries(updates.map((u) => [u.id, u]));

  const pendingReviews = reviews.filter((r) => r.status === 'pending');

  const recentFeedback = reviews
    .flatMap((review) =>
      review.feedback.map((item) => ({
        ...item,
        reviewId: review.id,
        projectId: review.projectId,
        versionId: review.versionId,
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const upcomingDeliveries: UpcomingItem[] = [
    ...projects
      .filter((p) => Boolean(p.dueDate))
      .map((p) => ({
        id: `due-${p.id}`,
        date: p.dueDate!,
        title: `${p.title} — Target Delivery`,
        subtitle: p.clientName,
        to: `/workspace/projects?project=${p.id}`,
      })),
    ...events.map((ev) => ({
      id: ev.id,
      date: ev.date,
      title: ev.title,
      subtitle: ev.projectId
        ? (projectMap[ev.projectId]?.title ?? 'Linked project')
        : 'Studio schedule',
      to: ev.projectId
        ? `/workspace/projects?project=${ev.projectId}`
        : '/workspace/calendar',
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Overview</h1>
          <p className="shell-subtitle">
            Summary of active Projects, upcoming deliveries, Versions pending review,
            and recent client Feedback.
          </p>
        </div>

        <Link className="btn btn-primary btn-sm" to="/workspace/projects">
          Go to Projects
        </Link>
      </div>

      {isLoading ? (
        <p className="shell-subtitle" style={{ marginTop: '1.5rem' }}>
          Loading workspace summary…
        </p>
      ) : (
        <>
          <section
            className="overview-metrics-grid"
            aria-label="Workspace summary metrics"
          >
            <div className="metric-box">
              <span className="metric-label">Active Projects</span>
              <strong className="metric-value tabular-nums">{projects.length}</strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Upcoming Deliveries</span>
              <strong className="metric-value tabular-nums">
                {upcomingDeliveries.length}
              </strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Pending Review</span>
              <strong className="metric-value tabular-nums">
                {pendingReviews.length}
              </strong>
            </div>
            <div className="metric-box">
              <span className="metric-label">Recent Feedback</span>
              <strong className="metric-value tabular-nums">
                {recentFeedback.length}
              </strong>
            </div>
          </section>

          <div className="overview-columns">
            <section className="panel-card">
              <div className="timeline-header">
                <h2>Pending Versions in Review</h2>
                <Link className="file-action-link" to="/workspace/inbox">
                  Open Inbox
                </Link>
              </div>

              {pendingReviews.length === 0 ? (
                <div className="empty-state-box">
                  <p>No Versions are currently awaiting Client Review.</p>
                </div>
              ) : (
                <div className="portal-review-list">
                  {pendingReviews.slice(0, 5).map((review) => {
                    const project = projectMap[review.projectId];
                    const update = updateMap[review.versionId];
                    return (
                      <Link
                        key={review.id}
                        to={`/workspace/projects?project=${review.projectId}&version=${review.versionId}`}
                        className="overview-row-link"
                      >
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
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="panel-card">
              <div className="timeline-header">
                <h2>Upcoming Deliveries &amp; Dates</h2>
                <Link className="file-action-link" to="/workspace/calendar">
                  Open Calendar
                </Link>
              </div>

              {upcomingDeliveries.length === 0 ? (
                <div className="empty-state-box">
                  <p>
                    No upcoming deadlines or milestones scheduled. Add a target date to
                    a Project or schedule an event in Calendar.
                  </p>
                </div>
              ) : (
                <div className="portal-review-list">
                  {upcomingDeliveries.map((item) => (
                    <Link key={item.id} to={item.to} className="overview-row-link">
                      <div>
                        <strong>{item.title}</strong>
                        <div className="update-timestamp">{item.subtitle}</div>
                      </div>
                      <span className="version-pill tabular-nums">{item.date}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="panel-card" style={{ marginTop: '1.25rem' }}>
            <div className="timeline-header">
              <h2>Recent Feedback &amp; Active Projects</h2>
              <Link className="file-action-link" to="/workspace/projects">
                View all Projects
              </Link>
            </div>

            {recentFeedback.length > 0 ? (
              <div className="portal-review-list">
                {recentFeedback.map((item) => {
                  const project = projectMap[item.projectId];
                  const update = updateMap[item.versionId];
                  return (
                    <Link
                      key={item.id}
                      to={`/workspace/projects?project=${item.projectId}&version=${item.versionId}`}
                      className="overview-row-link"
                    >
                      <div>
                        <strong>
                          {item.authorName} on {project?.title ?? 'Project'}{' '}
                          {update ? `(${update.versionLabel})` : ''}
                        </strong>
                        <div className="update-timestamp">{item.body}</div>
                      </div>
                      <span className="update-timestamp">
                        {formatTimestamp(item.createdAt)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : projects.length > 0 ? (
              <div className="portal-review-list">
                {projects.slice(0, 4).map((project) => (
                  <Link
                    key={project.id}
                    to={`/workspace/projects?project=${project.id}`}
                    className="overview-row-link"
                  >
                    <div>
                      <strong>{project.title}</strong>
                      <div className="update-timestamp">
                        Client: {project.clientName}
                      </div>
                    </div>
                    <span className="update-timestamp">
                      Updated {formatTimestamp(project.updatedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty-state-box">
                <p>
                  No recent feedback or projects yet. Head to <strong>Projects</strong>{' '}
                  to create your first Project.
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
