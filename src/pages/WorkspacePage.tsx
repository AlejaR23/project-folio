import { useEffect, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FolderIcon,
  LayersIcon,
  MessageSquareIcon,
  UsersIcon,
} from '../components/Icons';

type WorkspaceSection = 'projects' | 'updates' | 'reviews' | 'members';

interface SectionConfig {
  id: WorkspaceSection;
  label: string;
  heading: string;
  description: string;
  emptyTitle: string;
  emptyBody: string;
  icon: ReactNode;
}

const SECTIONS: SectionConfig[] = [
  {
    id: 'projects',
    label: 'Projects',
    heading: 'Projects',
    description:
      'Organize client engagements inside your Workspace. Each Project groups its creative Updates, Versions, Review Requests, and authorized members.',
    emptyTitle: 'No projects connected yet',
    emptyBody:
      'This is the Designer Workspace shell from Stage 2. In Stage 3 and Stage 4, authenticated designers will create Projects stored in PostgreSQL and protected by Row Level Security.',
    icon: <FolderIcon />,
  },
  {
    id: 'updates',
    label: 'Updates & Versions',
    heading: 'Updates & Versions',
    description:
      'Prepare an Update with creative context and deliverable files to establish an identifiable Version before asking for client input.',
    emptyTitle: 'Versioned updates will appear here',
    emptyBody:
      'Once private Supabase Storage buckets are configured in Stage 3, uploaded assets (images, PDFs, presentations) will attach to versioned Updates without overwriting earlier rounds.',
    icon: <LayersIcon />,
  },
  {
    id: 'reviews',
    label: 'Review Requests',
    heading: 'Review Requests',
    description:
      'Select Submit for Review on a specific Version to open a Review Request and track client Feedback, Request Changes, and Approvals.',
    emptyTitle: 'No active review requests',
    emptyBody:
      'Each Review Request stays linked to the exact Version submitted so the designer and client always share the same reference point.',
    icon: <MessageSquareIcon />,
  },
  {
    id: 'members',
    label: 'Project Members',
    heading: 'Project Members',
    description:
      'Control which designers, team collaborators, and client stakeholders have authorized access to a Project.',
    emptyTitle: 'Membership controls pending Stage 3',
    emptyBody:
      'Project membership records will drive database Row Level Security policies so clients only see the Projects they are invited to.',
    icon: <UsersIcon />,
  },
];

function isWorkspaceSection(value: string | null): value is WorkspaceSection {
  return (
    value === 'projects' ||
    value === 'updates' ||
    value === 'reviews' ||
    value === 'members'
  );
}

export function WorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSection = searchParams.get('section');
  const activeId: WorkspaceSection = isWorkspaceSection(rawSection)
    ? rawSection
    : 'projects';
  const activeSection =
    SECTIONS.find((section) => section.id === activeId) ?? SECTIONS[0];

  useEffect(() => {
    document.title = `Designer Workspace — ${activeSection.label} | Folio`;
  }, [activeSection.label]);

  function handleSelectSection(sectionId: WorkspaceSection) {
    setSearchParams({ section: sectionId });
  }

  return (
    <>
      <div className="shell-header">
        <div>
          <h1 className="shell-title">Designer Workspace</h1>
          <p className="shell-subtitle">
            Manage creative Projects, versioned Updates, and Review Requests sent to
            clients.
          </p>
        </div>
        <span className="shell-badge">Stage 2 Shell · Auth Pending</span>
      </div>

      <div className="shell-layout">
        <div
          className="shell-sidebar"
          role="tablist"
          aria-label="Designer Workspace sections"
        >
          {SECTIONS.map((section) => {
            const isSelected = section.id === activeSection.id;
            return (
              <button
                key={section.id}
                type="button"
                role="tab"
                id={`workspace-tab-${section.id}`}
                aria-selected={isSelected}
                aria-controls={`workspace-panel-${section.id}`}
                className="tab-button"
                onClick={() => handleSelectSection(section.id)}
              >
                {section.icon}
                <span>{section.label}</span>
              </button>
            );
          })}
        </div>

        <section
          id={`workspace-panel-${activeSection.id}`}
          role="tabpanel"
          aria-labelledby={`workspace-tab-${activeSection.id}`}
          className="shell-panel"
        >
          <h2>{activeSection.heading}</h2>
          <p className="shell-panel-desc">{activeSection.description}</p>

          <div className="empty-state-box">
            <h3>{activeSection.emptyTitle}</h3>
            <p>{activeSection.emptyBody}</p>
            <div className="btn-row">
              <Link className="btn btn-secondary" to="/portal">
                Preview Client Portal Shell
              </Link>
              <Link className="btn btn-secondary" to="/">
                Back to Overview
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
