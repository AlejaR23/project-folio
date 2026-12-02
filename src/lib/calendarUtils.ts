import type { CalendarEvent, CalendarEventKind, Project } from '../types/folio';

export const KIND_LABELS: Record<CalendarEventKind, string> = {
  delivery: 'Delivery',
  update: 'Update',
  call: 'Call / Meeting',
  note: 'Note',
};

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_UPPER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const START_HOUR = 6;
export const END_HOUR = 22;
export const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, index) => START_HOUR + index,
);

export interface DisplayScheduleItem {
  id: string;
  title: string;
  kind: CalendarEventKind;
  date: string;
  startTime?: string;
  endTime?: string;
  projectId?: string;
  notes: string;
  completed: boolean;
  isProjectDueDate: boolean;
}

export interface DayDescriptor {
  dateStr: string;
  dayNumber: number;
  weekdayIndex: number;
  monthIndex: number;
  year: number;
  inCurrentMonth: boolean;
}

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() + delta);
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function getWeekStart(dateStr: string): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() - d.getDay());
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function buildWeekDays(anchorDateStr: string): DayDescriptor[] {
  const startStr = getWeekStart(anchorDateStr);
  const start = parseIsoDate(startStr);
  const days: DayDescriptor[] = [];

  for (let i = 0; i < 7; i++) {
    const current = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i,
    );
    days.push({
      dateStr: toIsoDate(current.getFullYear(), current.getMonth(), current.getDate()),
      dayNumber: current.getDate(),
      weekdayIndex: current.getDay(),
      monthIndex: current.getMonth(),
      year: current.getFullYear(),
      inCurrentMonth: true,
    });
  }

  return days;
}

export function buildMonthGrid(year: number, monthIndex: number): DayDescriptor[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: DayDescriptor[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const prevDate = new Date(year, monthIndex - 1, day);
    cells.push({
      dateStr: toIsoDate(
        prevDate.getFullYear(),
        prevDate.getMonth(),
        prevDate.getDate(),
      ),
      dayNumber: day,
      weekdayIndex: prevDate.getDay(),
      monthIndex: prevDate.getMonth(),
      year: prevDate.getFullYear(),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      dateStr: toIsoDate(year, monthIndex, day),
      dayNumber: day,
      weekdayIndex: d.getDay(),
      monthIndex,
      year,
      inCurrentMonth: true,
    });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    const nextDate = new Date(year, monthIndex + 1, day);
    cells.push({
      dateStr: toIsoDate(
        nextDate.getFullYear(),
        nextDate.getMonth(),
        nextDate.getDate(),
      ),
      dayNumber: day,
      weekdayIndex: nextDate.getDay(),
      monthIndex: nextDate.getMonth(),
      year: nextDate.getFullYear(),
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

export function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0
    ? `${hour12} ${suffix}`
    : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime) return 'All day';
  if (!endTime) return formatTime12h(startTime);
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

export function toHourStr(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function parseMinutesFromStart(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return ((h ?? START_HOUR) - START_HOUR) * 60 + (m ?? 0);
}

export function formatDayHeading(dateStr: string): string {
  const d = parseIsoDate(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatShortAgendaDate(dateStr: string): {
  dateLabel: string;
  weekdayLabel: string;
} {
  const d = parseIsoDate(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const monthShort = MONTHS[d.getMonth()]?.slice(0, 3) ?? '';
  return {
    dateLabel: `${day} ${monthShort}`,
    weekdayLabel: WEEKDAYS_UPPER[d.getDay()] ?? '',
  };
}

export function getLocalTimezoneShort(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? 'LOCAL';
  } catch {
    return 'LOCAL';
  }
}

export function normalizeKind(kind: string): CalendarEventKind {
  if (kind === 'delivery' || kind === 'update' || kind === 'call' || kind === 'note') {
    return kind;
  }
  return 'note';
}

export function combineScheduleItems(
  projects: Project[],
  events: CalendarEvent[],
  kindFilter: 'all' | CalendarEventKind = 'all',
): DisplayScheduleItem[] {
  const projectDeadlines: DisplayScheduleItem[] = projects
    .filter((p) => Boolean(p.dueDate))
    .map((p) => ({
      id: `project-due-${p.id}`,
      title: `${p.title} — Delivery`,
      kind: 'delivery',
      date: p.dueDate!,
      projectId: p.id,
      notes: `Target delivery for ${p.clientName}`,
      completed: false,
      isProjectDueDate: true,
    }));

  const customEvents: DisplayScheduleItem[] = events.map((ev) => ({
    ...ev,
    kind: normalizeKind(ev.kind),
    completed: Boolean(ev.completed),
    isProjectDueDate: false,
  }));

  return [...customEvents, ...projectDeadlines]
    .filter((item) => kindFilter === 'all' || item.kind === kindFilter)
    .sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return (a.startTime ?? '').localeCompare(b.startTime ?? '');
    });
}

export function groupItemsByDate(
  items: DisplayScheduleItem[],
): Map<string, DisplayScheduleItem[]> {
  const map = new Map<string, DisplayScheduleItem[]>();
  for (const item of items) {
    const existing = map.get(item.date);
    if (existing) {
      existing.push(item);
    } else {
      map.set(item.date, [item]);
    }
  }
  return map;
}
