import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DeliverableGallery } from '../components/DeliverableGallery';
import { PlusIcon, SearchIcon } from '../components/Icons';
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

export function WorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [allReviews, setAllReviews] = useState<ReviewRequest[]>([]);
  const [updatesByProject, setUpdatesByProject] = useState<
    Record<string, UpdateVersion[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isComposingUpdate, setIsComposingUpdate] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  const selectedProjectId = searchParams.get('project');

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
    if (projects.length === 0) {
      return null;
    }
    if (selectedProjectId) {
      const match = projects.find((project) => project.id === selectedProjectId);
      if (match) {
        return match;
      }
    }
    return projects[0];
  }, [projects, selectedProjectId]);

  useEffect(() => {
    document.title = activeProject
      ? `${activeProject.title} — Designer Workspace | Folio`
      : 'Designer Workspace | Folio';
  }, [activeProject]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return projects;
    }
    return projects.filter(
      (project) =>
        project.title.toLowerCase().includes(q) ||
        project.clientName.toLowerCase().includes(q),
    );
  }, [projects, searchQuery]);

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

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Designer Workspace</h1>
          <p className="shell-subtitle">
            Organize Projects, publish Updates with identifiable Versions, and submit
            work for client review.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setIsCreatingProject(true);
            setIsComposingUpdate(false);
          }}
        >
          <PlusIcon />
          <span>New Project</span>
        </button>
      </div>

      <div className="master-detail">
        <aside className="projects-sidebar" aria-label="Projects directory">
          <div className="sidebar-top">
            <div className="sidebar-heading-row">
              <h2>Projects</h2>
              <span className="project-count tabular-nums">{projects.length}</span>
            </div>

            <div className="search-input-wrap">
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
          </div>

          {isLoading ? (
            <div className="sidebar-empty">Loading projects…</div>
          ) : filteredProjects.length === 0 ? (
            <div className="sidebar-empty">
              {projects.length === 0
                ? 'No projects yet.'
                : 'No projects match your filter.'}
            </div>
          ) : (
            <ul className="project-list">
              {filteredProjects.map((project) => {
                const isSelected =
                  !isCreatingProject && activeProject?.id === project.id;
                const meta = metaByProjectId[project.id];

                return (
                  <li key={project.id}>
                    <button
                      type="button"
                      className="project-list-btn"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => handleSelectProject(project.id)}
                    >
                      <span className="project-list-title">{project.title}</span>
                      <span className="project-list-client">{project.clientName}</span>
                      <span className="project-list-meta">
                        <StatusPill status={meta?.status ?? 'draft'} />
                        {meta?.latestVersionLabel ? (
                          <span className="version-pill tabular-nums">
                            {meta.latestVersionLabel}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="detail-column">
          {isCreatingProject ? (
            <ProjectForm
              onSubmit={handleCreateProject}
              onCancel={
                projects.length > 0 ? () => setIsCreatingProject(false) : undefined
              }
            />
          ) : !activeProject ? (
            <section className="empty-state-box">
              <h2>Create your first Project</h2>
              <p>
                Projects live locally in your browser (IndexedDB). Create a Project to
                start uploading Updates, tracking Versions, and preparing Review
                Requests.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsCreatingProject(true)}
              >
                <PlusIcon />
                <span>Create First Project</span>
              </button>
            </section>
          ) : (
            <>
              <section className="panel-card">
                <div className="project-detail-top">
                  <div style={{ minWidth: 0 }}>
                    <h2 className="project-detail-title">{activeProject.title}</h2>
                    <p className="project-detail-client">
                      Client: <strong>{activeProject.clientName}</strong>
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

                      return (
                        <article key={update.id} className="update-card">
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
                                  void handleSubmitForReview(
                                    activeProject.id,
                                    update.id,
                                  )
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
            </>
          )}
        </div>
      </div>
    </>
  );
}
