import type { ComponentType } from 'react';
import type { ProjectBadgeStatus } from '../types/folio';
import { CheckIcon, ClockIcon, FlagIcon, MessageSquareIcon, PencilIcon } from './Icons';

type ExtendedStatus = ProjectBadgeStatus | 'delivered';

const STATUS_LABELS: Record<ExtendedStatus, string> = {
  draft: 'Draft',
  pending: 'Pending Review',
  changes_requested: 'Changes Requested',
  approved: 'Approved',
  delivered: 'Delivered',
};

const STATUS_ICONS: Record<ExtendedStatus, ComponentType> = {
  draft: PencilIcon,
  pending: ClockIcon,
  changes_requested: MessageSquareIcon,
  approved: CheckIcon,
  delivered: FlagIcon,
};

export function StatusPill({ status }: { status: ExtendedStatus }) {
  const Icon = STATUS_ICONS[status];
  return (
    <span className={`status-pill status-pill--${status}`}>
      <Icon />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
