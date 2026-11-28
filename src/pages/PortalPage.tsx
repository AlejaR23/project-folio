import { useEffect, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircleIcon, FolderIcon, MessageSquareIcon } from '../components/Icons';

type PortalTab = 'assigned' | 'pending' | 'history';

interface PortalTabConfig {
  id: PortalTab;
  label: string;
  heading: string;
  description: string;
  emptyTitle: string;
  emptyBody: string;
  icon: ReactNode;
}

const PORTAL_TABS: PortalTabConfig[] = [
  {
    id: 'assigned',
    label: 'Assigned Projects',
    heading: 'Assigned Projects',
    description:
      'View only the creative Projects where you are an authorized Project Member.',
    emptyTitle: 'No client projects loaded yet',
    emptyBody:
      'In Stage 3, Supabase Authentication and Row Level Security will ensure you only see Projects and files explicitly shared with your account.',
    icon: <FolderIcon />,
  },
  {
    id: 'pending',
    label: 'Pending Reviews',
    heading: 'Pending Review Requests',
    description:
      'Inspect submitted Versions, leave contextual Feedback, and record either Request Changes or Approve.',
    emptyTitle: 'No Review Requests awaiting your decision',
    emptyBody:
      'When a designer selects Submit for Review on a Version, the active Review Request will appear here for Client Review.',
    icon: <MessageSquareIcon />,
  },
  {
    id: 'history',
    label: 'Decision History',
    heading: 'Approval & Revision History',
    description:
      'Trace every past Version, Feedback thread, Request Changes outcome, and Approval in chronological order.',
    emptyTitle: 'Decision history will be recorded here',
    emptyBody:
      'Every Approval remains tied to the exact Version reviewed so both client and designer have a permanent record of what was signed off.',
    icon: <CheckCircleIcon />,
  },
];

function isPortalTab(value: string | null): value is PortalTab {
  return value === 'assigned' || value === 'pending' || value === 'history';
}

export function PortalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeId: PortalTab = isPortalTab(rawTab) ? rawTab : 'assigned';
  const activeTab = PORTAL_TABS.find((tab) => tab.id === activeId) ?? PORTAL_TABS[0];

  useEffect(() => {
    document.title = `Client Portal — ${activeTab.label} | Folio`;
  }, [activeTab.label]);

  function handleSelectTab(tabId: PortalTab) {
    setSearchParams({ tab: tabId });
  }

  return (
    <>
      <div className="shell-header">
        <div>
          <h1 className="shell-title">Client Portal</h1>
          <p className="shell-subtitle">
            Review submitted creative Versions, share Feedback, and record clear
            approvals.
          </p>
        </div>
        <span className="shell-badge">Stage 2 Shell · Auth Pending</span>
      </div>

      <div className="shell-layout">
        <div
          className="shell-sidebar"
          role="tablist"
          aria-label="Client Portal sections"
        >
          {PORTAL_TABS.map((tab) => {
            const isSelected = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`portal-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`portal-panel-${tab.id}`}
                className="tab-button"
                onClick={() => handleSelectTab(tab.id)}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <section
          id={`portal-panel-${activeTab.id}`}
          role="tabpanel"
          aria-labelledby={`portal-tab-${activeTab.id}`}
          className="shell-panel"
        >
          <h2>{activeTab.heading}</h2>
          <p className="shell-panel-desc">{activeTab.description}</p>

          <div className="empty-state-box">
            <h3>{activeTab.emptyTitle}</h3>
            <p>{activeTab.emptyBody}</p>
            <div className="btn-row">
              <Link className="btn btn-secondary" to="/workspace">
                Preview Designer Workspace Shell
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
