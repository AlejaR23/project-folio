import type { CalendarEventKind } from '../types/folio';
import { NoteIcon, PackageIcon, PhoneIcon, RefreshIcon } from './Icons';

export function CalendarKindIcon({ kind }: { kind: CalendarEventKind }) {
  if (kind === 'delivery') return <PackageIcon />;
  if (kind === 'update') return <RefreshIcon />;
  if (kind === 'call') return <PhoneIcon />;
  return <NoteIcon />;
}
