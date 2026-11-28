import type { ProjectBadgeStatus } from '../types/folio';

const STATUS_LABELS: Record<ProjectBadgeStatus, string> = {
  draft: 'Draft',
  pending: 'Pending Review',
  changes_requested: 'Changes Requested',
  approved: 'Approved',
};

export function StatusPill({ status }: { status: ProjectBadgeStatus }) {
  return (
    <span className={`status-pill status-pill--${status}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
