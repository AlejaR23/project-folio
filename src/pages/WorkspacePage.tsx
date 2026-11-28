import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DeliverableGallery } from '../components/DeliverableGallery';
import { ArrowLeftIcon, PlusIcon, SearchIcon } from '../components/Icons';
import { ProjectForm } from '../components/ProjectForm';
import { StatusPill } from '../components/StatusPill';
import { UpdateComposer } from '../components/UpdateComposer';
import { formatTimestamp } from '../lib/format';
import { folioStore } from '../lib/storage';
import type {
  CreateProjectInput,
  CreateUpdateInput,
  Project,
  ProjectBadgeStatus,
  ReviewRequest,
  UpdateVersion,
} from '../types/folio';

interface ProjectSummaryMeta {
  latestVersionLabel: string | null;
  status: ProjectBadgeStatus;
}

type DateSortOrder = 'newest' | 'oldest' | 'due_soon';

export function WorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [allReviews, setAllReviews] = useState<ReviewRequest[]>([]);
  const [updatesByProject, setUpdatesByProject] = useState<
    Record<string, UpdateVersion[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectBadgeStatus>('all');
  const [dateSort, setDateSort] = useState<DateSortOrder>('newest');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isComposingUpdate, setIsComposingUpdate] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const selectedProjectId = searchParams.get('project');
  const highlightedVersionId = searchParams.get('version');
  const clientFilter = searchParams.get('client') ?? 'all';

  const refreshWorkspace = useCallback(async () => {
    const [loadedProjects, loadedReviews] = await Promise.all([
      folioStore.listProjects(),
      folioStore.listAllReviews(),
    ]);

    const updateEntries = await Promise.all(
      loadedProjects.map(async (project) => {
        const updates = await folioStore.listProjectUpdates(project.id);
        return [project.id, updates] as const;
      }),
    );

    setProjects(loadedProjects);
    setAllReviews(loadedReviews);
    setUpdatesByProject(Object.fromEntries(updateEntries));
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const activeProject = useMemo(() => {
    if (!selectedProjectId) {
      return null;
    }
    return projects.find((project) => project.id === selectedProjectId) ?? null;
  }, [projects, selectedProjectId]);

  useEffect(() => {
    document.title = activeProject
      ? `${activeProject.title} — Projects | Folio`
      : 'Projects — Designer Workspace | Folio';
  }, [activeProject]);

  const uniqueClients = useMemo(() => {
    const names = new Set<string>();
    for (const p of projects) {
      names.add(p.clientName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const metaByProjectId = useMemo(() => {
    const map: Record<string, ProjectSummaryMeta> = {};
    for (const project of projects) {
      const updates = updatesByProject[project.id] ?? [];
      const latestUpdate = updates[0];
      const projectReviews = allReviews.filter((r) => r.projectId === project.id);
      const latestReview = projectReviews[0];

      map[project.id] = {
        latestVersionLabel: latestUpdate?.versionLabel ?? null,
        status: latestReview ? latestReview.status : 'draft',
      };
    }
    return map;
  }, [projects, updatesByProject, allReviews]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = projects.filter((project) => {
      if (q) {
        const matchesQuery =
          project.title.toLowerCase().includes(q) ||
          project.clientName.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (
        clientFilter !== 'all' &&
        project.clientName.toLowerCase() !== clientFilter.toLowerCase()
      ) {
        return false;
      }

      if (statusFilter !== 'all') {
        const meta = metaByProjectId[project.id];
        if ((meta?.status ?? 'draft') !== statusFilter) {
          return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (dateSort === 'oldest') {
        return a.updatedAt.localeCompare(b.updatedAt);
      }
      if (dateSort === 'due_soon') {
        if (!a.dueDate && !b.dueDate) {
          return b.updatedAt.localeCompare(a.updatedAt);
        }
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [projects, searchQuery, clientFilter, statusFilter, dateSort, metaByProjectId]);

  const activeUpdates = useMemo(() => {
    if (!activeProject) {
      return [];
    }
    return updatesByProject[activeProject.id] ?? [];
  }, [activeProject, updatesByProject]);

  const activeReviewsByVersionId = useMemo(() => {
    const map = new Map<string, ReviewRequest>();
    if (!activeProject) {
      return map;
    }
    for (const review of allReviews) {
      if (review.projectId === activeProject.id) {
        map.set(review.versionId, review);
      }
    }
    return map;
  }, [activeProject, allReviews]);

  function handleSelectProject(projectId: string) {
    setIsCreatingProject(false);
    setIsComposingUpdate(false);
    setConfirmingDeleteId(null);
    setSearchParams({ project: projectId });
  }

  function handleBackToGrid() {
    setIsCreatingProject(false);
    setIsComposingUpdate(false);
    setConfirmingDeleteId(null);
    setSearchParams({});
  }

  function handleClientFilterChange(nextClient: string) {
    if (nextClient === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ client: nextClient });
    }
  }

  async function handleCreateProject(input: CreateProjectInput) {
    const created = await folioStore.createProject(input);
    await refreshWorkspace();
    setIsCreatingProject(false);
    setIsComposingUpdate(false);
    setSearchParams({ project: created.id });
  }

  async function handleDeleteProject(projectId: string) {
    await folioStore.deleteProject(projectId);
    setConfirmingDeleteId(null);
    setIsComposingUpdate(false);
    setSearchParams({});
    await refreshWorkspace();
  }

  async function handleCreateUpdate(input: CreateUpdateInput) {
    await folioStore.createUpdate(input);
    await refreshWorkspace();
    setIsComposingUpdate(false);
  }

  async function handleSubmitForReview(projectId: string, versionId: string) {
    await folioStore.submitForReview(projectId, versionId);
    await refreshWorkspace();
  }

  const nextVersionNumber =
    activeUpdates.reduce((max, u) => Math.max(max, u.versionNumber), 0) + 1;

  const isShowingGrid = !isCreatingProject && !activeProject;

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Projects</h1>
          <p className="shell-subtitle">
            Central directory of creative Projects, Updates, and Versions.
          </p>
        </div>

        {isShowingGrid ? (
          <div className="workspace-search-wrap">
            <SearchIcon className="search-icon" />
            <label htmlFor="project-search-input" className="sr-only">
              Filter projects
            </label>
            <input
              id="project-search-input"
              type="search"
              className="input-control input-control--search"
              placeholder="Filter projects…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        ) : null}
      </div>

      {isCreatingProject ? (
        <div className="workspace-section">
          <ProjectForm
            initialClientName={clientFilter !== 'all' ? clientFilter : ''}
            onSubmit={handleCreateProject}
            onCancel={() => setIsCreatingProject(false)}
          />
        </div>
      ) : !activeProject ? (
        <section className="workspace-section" aria-label="Projects">
          {projects.length > 0 ? (
            <div className="filter-bar" style={{ marginBottom: '1.25rem' }}>
              <div className="filter-group">
                <label className="form-label" htmlFor="filter-client-select">
                  Client
                </label>
                <select
                  id="filter-client-select"
                  className="select-control"
                  value={clientFilter}
                  onChange={(e) => handleClientFilterChange(e.target.value)}
                >
                  <option value="all">All clients</option>
                  {uniqueClients.map((clientName) => (
                    <option key={clientName} value={clientName}>
                      {clientName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="form-label" htmlFor="filter-status-select">
                  Status
                </label>
                <select
                  id="filter-status-select"
                  className="select-control"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | ProjectBadgeStatus)
                  }
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="pending">Pending Review</option>
                  <option value="changes_requested">Changes Requested</option>
                  <option value="approved">Approved</option>
                </select>
              </div>

              <div className="filter-group">
                <label className="form-label" htmlFor="filter-date-select">
                  Sort by date
                </label>
                <select
                  id="filter-date-select"
                  className="select-control"
                  value={dateSort}
                  onChange={(e) => setDateSort(e.target.value as DateSortOrder)}
                >
                  <option value="newest">Recently updated</option>
                  <option value="oldest">Oldest updated</option>
                  <option value="due_soon">Upcoming delivery date</option>
                </select>
              </div>
            </div>
          ) : null}

          {isLoading ? (
            <p className="shell-subtitle">Loading projects…</p>
          ) : (
            <div className="projects-grid">
              <button
                type="button"
                className="create-project-card"
                onClick={() => {
                  setIsCreatingProject(true);
                  setIsComposingUpdate(false);
                }}
              >
                <span className="create-project-icon">
                  <PlusIcon />
                </span>
                <span className="create-project-label">Create New Project</span>
              </button>

              {filteredProjects.map((project) => {
                const meta = metaByProjectId[project.id];
                return (
                  <button
                    key={project.id}
                    type="button"
                    className="project-grid-card"
                    onClick={() => handleSelectProject(project.id)}
                  >
                    <div className="project-grid-meta">
                      <StatusPill status={meta?.status ?? 'draft'} />
                      {meta?.latestVersionLabel ? (
                        <span className="version-pill tabular-nums">
                          {meta.latestVersionLabel}
                        </span>
                      ) : null}
                    </div>
                    <div className="project-grid-info">
                      <span className="project-grid-title">{project.title}</span>
                      <span className="project-grid-client">{project.clientName}</span>
                      {project.dueDate ? (
                        <span className="update-timestamp tabular-nums">
                          Due {project.dueDate}
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!isLoading && projects.length > 0 && filteredProjects.length === 0 ? (
            <p className="shell-subtitle" style={{ marginTop: '1rem' }}>
              No projects match the current filters.
            </p>
          ) : null}
        </section>
      ) : (
        <div className="detail-column workspace-section">
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleBackToGrid}
            >
              <ArrowLeftIcon />
              <span>All Projects</span>
            </button>
          </div>

          <section className="panel-card">
            <div className="project-detail-top">
              <div style={{ minWidth: 0 }}>
                <h2 className="project-detail-title">{activeProject.title}</h2>
                <p className="project-detail-client">
                  Client: <strong>{activeProject.clientName}</strong>
                  {activeProject.dueDate ? (
                    <span className="tabular-nums">
                      {' '}
                      · Target delivery: {activeProject.dueDate}
                    </span>
                  ) : null}
                </p>
              </div>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsComposingUpdate((prev) => !prev)}
                >
                  <PlusIcon />
                  <span>{isComposingUpdate ? 'Close Composer' : 'New Update'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => setConfirmingDeleteId(activeProject.id)}
                >
                  Delete
                </button>
              </div>
            </div>

            {activeProject.description ? (
              <p className="project-detail-desc">{activeProject.description}</p>
            ) : null}

            {confirmingDeleteId === activeProject.id ? (
              <div className="confirm-bar" role="alert">
                <p>
                  Delete &ldquo;{activeProject.title}&rdquo; and all of its local
                  updates and files?
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setConfirmingDeleteId(null)}
                  >
                    Keep Project
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => void handleDeleteProject(activeProject.id)}
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          {isComposingUpdate ? (
            <UpdateComposer
              projectId={activeProject.id}
              nextVersionNumber={nextVersionNumber}
              onSubmit={handleCreateUpdate}
              onCancel={() => setIsComposingUpdate(false)}
            />
          ) : null}

          <section aria-labelledby="updates-timeline-heading">
            <div className="timeline-header">
              <h2 id="updates-timeline-heading">
                Updates &amp; Versions ({activeUpdates.length})
              </h2>
            </div>

            {activeUpdates.length === 0 ? (
              <div className="empty-state-box">
                <h3>No Updates yet</h3>
                <p>
                  Create your first Update to attach deliverables and assign{' '}
                  <strong>v1</strong> before submitting for client review.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsComposingUpdate(true)}
                >
                  <PlusIcon />
                  <span>Prepare First Update (v1)</span>
                </button>
              </div>
            ) : (
              <div className="updates-feed">
                {activeUpdates.map((update) => {
                  const review = activeReviewsByVersionId.get(update.id);
                  const isHighlighted = highlightedVersionId === update.id;

                  return (
                    <article
                      key={update.id}
                      className={`update-card ${isHighlighted ? 'update-card--highlighted' : ''}`}
                    >
                      <div className="update-card-top">
                        <div className="update-title-row">
                          <span className="version-pill tabular-nums">
                            {update.versionLabel}
                          </span>
                          <h3>{update.title}</h3>
                        </div>
                        <StatusPill status={review ? review.status : 'draft'} />
                      </div>

                      <div className="update-timestamp">
                        Saved {formatTimestamp(update.createdAt)}
                      </div>

                      {update.notes ? (
                        <p className="update-notes">{update.notes}</p>
                      ) : null}

                      <DeliverableGallery files={update.files} />

                      <div className="update-card-footer">
                        <span className="update-timestamp tabular-nums">
                          {update.files.length}{' '}
                          {update.files.length === 1 ? 'file' : 'files'} attached
                        </span>

                        {!review ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              void handleSubmitForReview(activeProject.id, update.id)
                            }
                          >
                            Submit for Review
                          </button>
                        ) : (
                          <span className="update-timestamp">
                            Review requested {formatTimestamp(review.submittedAt)}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
