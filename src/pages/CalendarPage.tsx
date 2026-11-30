import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  PlusIcon,
} from '../components/Icons';
import { folioStore } from '../lib/storage';
import type { CalendarEvent, CalendarEventKind, Project } from '../types/folio';

const KIND_LABELS: Record<CalendarEventKind, string> = {
  delivery: 'Delivery',
  update: 'Update',
  call: 'Call / Meeting',
  note: 'Note',
};

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_UPPER = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = [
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

const START_HOUR = 6;
const END_HOUR = 22;
const HOUR_HEIGHT_PX = 56;
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, index) => START_HOUR + index,
);

type CalendarViewMode = 'week' | 'month';

interface DisplayScheduleItem {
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

interface DayDescriptor {
  dateStr: string;
  dayNumber: number;
  weekdayIndex: number;
  monthIndex: number;
  year: number;
  inCurrentMonth: boolean;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDays(dateStr: string, delta: number): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() + delta);
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

function getWeekStart(dateStr: string): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() - d.getDay());
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

function buildWeekDays(anchorDateStr: string): DayDescriptor[] {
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

function buildMonthGrid(year: number, monthIndex: number): DayDescriptor[] {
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

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

function formatTime12h(timeStr: string): string {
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

function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime) return 'All day';
  if (!endTime) return formatTime12h(startTime);
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

function toHourStr(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function parseMinutesFromStart(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return ((h ?? START_HOUR) - START_HOUR) * 60 + (m ?? 0);
}

function formatDayHeading(dateStr: string): string {
  const d = parseIsoDate(dateStr);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

function formatShortAgendaDate(dateStr: string): {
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

function getLocalTimezoneShort(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? 'LOCAL';
  } catch {
    return 'LOCAL';
  }
}

function normalizeKind(kind: string): CalendarEventKind {
  if (kind === 'delivery' || kind === 'update' || kind === 'call' || kind === 'note') {
    return kind;
  }
  return 'note';
}

function monthNotesKey(year: number, monthIndex: number): string {
  return `folio-calendar-notes-${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function CalendarPage() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const timezoneLabel = useMemo(() => getLocalTimezoneShort(), []);
  const nowMinutesFromStart = useMemo(() => {
    const now = new Date();
    return (now.getHours() - START_HOUR) * 60 + now.getMinutes();
  }, []);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('week');
  const [anchorDate, setAnchorDate] = useState(todayIso);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedSlotHour, setSelectedSlotHour] = useState<number | null>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | CalendarEventKind>('all');
  const [isLoading, setIsLoading] = useState(true);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CalendarEventKind>('delivery');
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [monthNotes, setMonthNotes] = useState('');

  const titleRef = useRef<HTMLInputElement>(null);

  const anchorObj = useMemo(() => parseIsoDate(anchorDate), [anchorDate]);
  const viewYear = anchorObj.getFullYear();
  const viewMonth = anchorObj.getMonth();

  const loadCalendar = useCallback(async () => {
    const [loadedEvents, loadedProjects] = await Promise.all([
      folioStore.listCalendarEvents(),
      folioStore.listProjects(),
    ]);
    setEvents(loadedEvents);
    setProjects(loadedProjects);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    document.title = 'Calendar — Designer Workspace | Folio';
  }, []);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(monthNotesKey(viewYear, viewMonth));
      setMonthNotes(saved ?? '');
    } catch {
      setMonthNotes('');
    }
  }, [viewYear, viewMonth]);

  function handleMonthNotesChange(value: string) {
    setMonthNotes(value);
    try {
      window.localStorage.setItem(monthNotesKey(viewYear, viewMonth), value);
    } catch {
      // Ignore storage failures.
    }
  }

  const projectMap = useMemo(
    () => Object.fromEntries(projects.map((p) => [p.id, p])),
    [projects],
  );

  const combinedItems: DisplayScheduleItem[] = useMemo(() => {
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
  }, [events, projects, kindFilter]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, DisplayScheduleItem[]>();
    for (const item of combinedItems) {
      const existing = map.get(item.date);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.date, [item]);
      }
    }
    return map;
  }, [combinedItems]);

  const weekDays = useMemo(() => buildWeekDays(anchorDate), [anchorDate]);
  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedDayItems = itemsByDate.get(selectedDate) ?? [];

  const upcomingAgendaGroups = useMemo(() => {
    const groups = new Map<string, DisplayScheduleItem[]>();
    for (const item of combinedItems) {
      if (item.date < selectedDate) continue;
      const list = groups.get(item.date);
      if (list) {
        list.push(item);
      } else {
        groups.set(item.date, [item]);
      }
    }
    return [...groups.entries()].slice(0, 7);
  }, [combinedItems, selectedDate]);

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const min = Math.min(current - 3, viewYear - 1);
    const max = Math.max(current + 5, viewYear + 1);
    const years: number[] = [];
    for (let y = min; y <= max; y++) {
      years.push(y);
    }
    return years;
  }, [viewYear]);

  function openInspectorForSlot(dateStr: string, hour: number | null) {
    setSelectedDate(dateStr);
    setSelectedSlotHour(hour);
    if (hour !== null) {
      setIsAllDay(false);
      setStartTime(toHourStr(hour));
      setEndTime(toHourStr(Math.min(hour + 1, 23)));
    } else {
      setIsAllDay(true);
    }
    setShowAddForm(true);
    setDrawerOpen(true);
    setErrorMsg(null);
  }

  function handlePrev() {
    if (viewMode === 'week') {
      setAnchorDate((d) => addDays(d, -7));
    } else {
      const prev = new Date(viewYear, viewMonth - 1, 1);
      setAnchorDate(toIsoDate(prev.getFullYear(), prev.getMonth(), prev.getDate()));
    }
  }

  function handleNext() {
    if (viewMode === 'week') {
      setAnchorDate((d) => addDays(d, 7));
    } else {
      const next = new Date(viewYear, viewMonth + 1, 1);
      setAnchorDate(toIsoDate(next.getFullYear(), next.getMonth(), next.getDate()));
    }
  }

  function handleToday() {
    setAnchorDate(todayIso);
    setSelectedDate(todayIso);
  }

  function handleMonthChange(nextMonth: number) {
    const next = new Date(viewYear, nextMonth, 1);
    setAnchorDate(toIsoDate(next.getFullYear(), next.getMonth(), next.getDate()));
  }

  function handleYearChange(nextYear: number) {
    const next = new Date(nextYear, viewMonth, 1);
    setAnchorDate(toIsoDate(next.getFullYear(), next.getMonth(), next.getDate()));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Enter a title for this calendar item.');
      titleRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    try {
      await folioStore.createCalendarEvent({
        title: title.trim(),
        kind,
        date: selectedDate,
        startTime: isAllDay ? undefined : startTime,
        endTime: isAllDay ? undefined : endTime,
        projectId: projectId || undefined,
        notes: notes.trim(),
      });
      setTitle('');
      setProjectId('');
      setNotes('');
      setShowAddForm(false);
      await loadCalendar();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleCompleted(eventId: string) {
    await folioStore.toggleCalendarEventCompleted(eventId);
    await loadCalendar();
  }

  async function handleDelete(eventId: string) {
    await folioStore.deleteCalendarEvent(eventId);
    await loadCalendar();
  }

  const showCurrentTimeLine =
    nowMinutesFromStart >= 0 && nowMinutesFromStart <= (END_HOUR - START_HOUR + 1) * 60;
  const currentTimeTopPx = (nowMinutesFromStart / 60) * HOUR_HEIGHT_PX;

  return (
    <div className="cal-page">
      <div className="cal-topbar">
        <div className="cal-nav-group">
          <h1 className="sr-only">Calendar</h1>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleToday}
          >
            Today
          </button>

          <div className="cal-arrow-pair">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={viewMode === 'week' ? 'Previous week' : 'Previous month'}
              onClick={handlePrev}
            >
              <ArrowLeftIcon />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={viewMode === 'week' ? 'Next week' : 'Next month'}
              onClick={handleNext}
            >
              <ChevronRightIcon />
            </button>
          </div>

          <h2 className="cal-month-heading">
            {MONTHS[viewMonth]?.slice(0, 3)} {viewYear}
          </h2>

          <div className="cal-select-group">
            <label className="sr-only" htmlFor="calendar-month-select">
              Month
            </label>
            <select
              id="calendar-month-select"
              className="select-control"
              value={viewMonth}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
            >
              {MONTHS.map((monthName, index) => (
                <option key={monthName} value={index}>
                  {monthName}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="calendar-year-select">
              Year
            </label>
            <select
              id="calendar-year-select"
              className="select-control tabular-nums"
              value={viewYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="cal-toolbar-right">
          <div className="cal-legend" aria-label="Event color legend">
            <span className="cal-legend-item">
              <span className="cal-dot cal-dot--delivery" aria-hidden="true" />
              <span>Delivery</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot cal-dot--update" aria-hidden="true" />
              <span>Update</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot cal-dot--call" aria-hidden="true" />
              <span>Call</span>
            </span>
            <span className="cal-legend-item">
              <span className="cal-dot cal-dot--note" aria-hidden="true" />
              <span>Note</span>
            </span>
          </div>

          <label className="sr-only" htmlFor="calendar-kind-filter">
            Filter by category
          </label>
          <select
            id="calendar-kind-filter"
            className="select-control cal-filter-select"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as 'all' | CalendarEventKind)}
          >
            <option value="all">All types</option>
            <option value="delivery">Deliveries (Red)</option>
            <option value="update">Updates (Yellow)</option>
            <option value="call">Calls / Meetings (Blue)</option>
            <option value="note">Notes</option>
          </select>

          <div className="cal-view-switch" role="group" aria-label="Calendar view">
            <button
              type="button"
              className={`cal-view-btn ${viewMode === 'week' ? 'cal-view-btn--active' : ''}`}
              aria-pressed={viewMode === 'week'}
              onClick={() => setViewMode('week')}
            >
              Week
            </button>
            <button
              type="button"
              className={`cal-view-btn ${viewMode === 'month' ? 'cal-view-btn--active' : ''}`}
              aria-pressed={viewMode === 'month'}
              onClick={() => setViewMode('month')}
            >
              Month
            </button>
          </div>
        </div>
      </div>

      <div className="cal-workspace">
        <section className="cal-main-surface" aria-label="Calendar grid">
          {isLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center' }}>
              Loading calendar…
            </div>
          ) : viewMode === 'week' ? (
            <div className="cal-week-scroll">
              <div className="cal-week-inner">
                {/* Day Headers */}
                <div className="cal-week-header-row">
                  <div className="cal-tz-cell">
                    <span className="cal-tz-label">{timezoneLabel}</span>
                    <button
                      type="button"
                      className="cal-mini-add-btn"
                      aria-label="Add activity to calendar"
                      onClick={() => openInspectorForSlot(selectedDate, 9)}
                    >
                      <PlusIcon />
                    </button>
                  </div>

                  {weekDays.map((day) => {
                    const isToday = day.dateStr === todayIso;
                    const isSelected = drawerOpen && day.dateStr === selectedDate;
                    return (
                      <button
                        key={day.dateStr}
                        type="button"
                        className={[
                          'cal-week-day-head',
                          isSelected ? 'cal-week-day-head--selected' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onClick={() => openInspectorForSlot(day.dateStr, null)}
                      >
                        <span className="cal-week-day-name">
                          {WEEKDAYS_SHORT[day.weekdayIndex]}
                        </span>
                        <span
                          className={`cal-week-day-num tabular-nums ${isToday ? 'cal-week-day-num--today' : ''}`}
                        >
                          {day.dayNumber}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* All-Day / Deadlines Strip */}
                <div className="cal-allday-row">
                  <div className="cal-allday-label">All day</div>
                  {weekDays.map((day) => {
                    const allDayItems = (itemsByDate.get(day.dateStr) ?? []).filter(
                      (item) => !item.startTime,
                    );
                    return (
                      <div key={day.dateStr} className="cal-allday-cell">
                        {allDayItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`cal-chip cal-chip--${item.kind} ${item.completed ? 'cal-chip--done' : ''}`}
                            onClick={() => openInspectorForSlot(day.dateStr, null)}
                          >
                            <span
                              className={`cal-dot cal-dot--${item.kind}`}
                              aria-hidden="true"
                            />
                            <span className="cal-chip-text">{item.title}</span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>

                {/* Hourly Time Grid */}
                <div className="cal-timegrid-body">
                  <div className="cal-hours-rail" aria-hidden="true">
                    {HOURS.map((hour) => (
                      <div key={hour} className="cal-hour-label tabular-nums">
                        {formatHourLabel(hour)}
                      </div>
                    ))}
                  </div>

                  <div className="cal-day-columns">
                    {weekDays.map((day) => {
                      const isToday = day.dateStr === todayIso;
                      const timedItems = (itemsByDate.get(day.dateStr) ?? []).filter(
                        (item) => Boolean(item.startTime),
                      );

                      return (
                        <div key={day.dateStr} className="cal-day-column">
                          {HOURS.map((hour) => {
                            const isSelectedSlot =
                              drawerOpen &&
                              selectedDate === day.dateStr &&
                              selectedSlotHour === hour;
                            return (
                              <button
                                key={hour}
                                type="button"
                                aria-label={`${formatDayHeading(day.dateStr)}, ${formatHourLabel(hour)} — Click to view or add`}
                                className={`cal-hour-slot ${isSelectedSlot ? 'cal-hour-slot--selected' : ''}`}
                                onClick={() => openInspectorForSlot(day.dateStr, hour)}
                              />
                            );
                          })}

                          {isToday && showCurrentTimeLine ? (
                            <div
                              className="cal-now-line"
                              style={{ top: `${currentTimeTopPx}px` }}
                              aria-hidden="true"
                            />
                          ) : null}

                          {timedItems.map((item) => {
                            const startMins = Math.max(
                              0,
                              parseMinutesFromStart(item.startTime!),
                            );
                            const endMins = item.endTime
                              ? parseMinutesFromStart(item.endTime)
                              : startMins + 60;
                            const durationMins = Math.max(30, endMins - startMins);
                            const topPx = (startMins / 60) * HOUR_HEIGHT_PX;
                            const heightPx = Math.max(
                              28,
                              (durationMins / 60) * HOUR_HEIGHT_PX - 2,
                            );
                            const startHour = Number(item.startTime!.split(':')[0]);

                            return (
                              <button
                                key={item.id}
                                type="button"
                                className={`cal-event-block cal-event-block--${item.kind} ${item.completed ? 'cal-event-block--done' : ''}`}
                                style={{
                                  top: `${topPx}px`,
                                  height: `${heightPx}px`,
                                }}
                                onClick={() =>
                                  openInspectorForSlot(
                                    day.dateStr,
                                    Number.isNaN(startHour) ? null : startHour,
                                  )
                                }
                              >
                                <span className="cal-event-title">{item.title}</span>
                                <span className="cal-event-time tabular-nums">
                                  {formatTimeRange(item.startTime, item.endTime)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="cal-month-surface">
              <div className="cal-weekdays" aria-hidden="true">
                {WEEKDAYS_SHORT.map((day) => (
                  <div key={day} className="cal-weekday">
                    {day}
                  </div>
                ))}
              </div>

              <div className="cal-grid">
                {monthCells.map((cell) => {
                  const dayItems = itemsByDate.get(cell.dateStr) ?? [];
                  const isSelected = drawerOpen && cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === todayIso;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${formatDayHeading(cell.dateStr)}, ${dayItems.length} scheduled ${dayItems.length === 1 ? 'item' : 'items'}`}
                      className={[
                        'cal-day-cell',
                        !cell.inCurrentMonth ? 'cal-day-cell--muted' : '',
                        isSelected ? 'cal-day-cell--selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => openInspectorForSlot(cell.dateStr, null)}
                    >
                      <div className="cal-day-top">
                        <span className="cal-day-number tabular-nums">
                          {cell.dayNumber}
                        </span>
                        {isToday ? <span className="cal-today-tag">Today</span> : null}
                      </div>

                      <div className="cal-day-events">
                        {dayItems.slice(0, 3).map((item) => (
                          <span
                            key={item.id}
                            className={`cal-chip cal-chip--${item.kind} ${item.completed ? 'cal-chip--done' : ''}`}
                          >
                            <span
                              className={`cal-dot cal-dot--${item.kind}`}
                              aria-hidden="true"
                            />
                            <span className="cal-chip-text">{item.title}</span>
                          </span>
                        ))}
                        {dayItems.length > 3 ? (
                          <span className="cal-more-count tabular-nums">
                            +{dayItems.length - 3} more
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {drawerOpen ? (
          <div
            className="cal-drawer-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setDrawerOpen(false);
              }
            }}
          >
            <aside
              role="dialog"
              aria-modal="true"
              className="cal-right-drawer"
              aria-label="Selected day details, activities, and notes"
            >
              <div className="cal-drawer-header">
                <div>
                  <div className="update-timestamp">
                    {selectedSlotHour !== null
                      ? `Slot ${formatHourLabel(selectedSlotHour)}`
                      : 'Selected Day'}
                  </div>
                  <h2 style={{ fontSize: '1.0625rem' }}>
                    {formatDayHeading(selectedDate)}
                  </h2>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-label="Close day panel"
                  onClick={() => setDrawerOpen(false)}
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="cal-drawer-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => setShowAddForm((prev) => !prev)}
                >
                  <PlusIcon />
                  <span>{showAddForm ? 'Hide Form' : 'Add activity / note'}</span>
                </button>
              </div>

              {showAddForm ? (
                <form className="cal-add-form" onSubmit={handleSubmit} noValidate>
                  <div className="form-field">
                    <label className="form-label" htmlFor="calendar-kind-select">
                      Type &amp; color
                    </label>
                    <select
                      id="calendar-kind-select"
                      className="select-control"
                      value={kind}
                      onChange={(e) => setKind(e.target.value as CalendarEventKind)}
                    >
                      <option value="delivery">Delivery (Red)</option>
                      <option value="update">Update (Yellow)</option>
                      <option value="call">Call / Meeting (Blue)</option>
                      <option value="note">Note (Neutral)</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="calendar-title-input">
                      Title
                    </label>
                    <input
                      ref={titleRef}
                      id="calendar-title-input"
                      type="text"
                      className="input-control"
                      placeholder="Brand guidelines review…"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isAllDay}
                      onChange={(e) => setIsAllDay(e.target.checked)}
                    />
                    <span>All day (no specific hour)</span>
                  </label>

                  {!isAllDay ? (
                    <div className="form-row-2">
                      <div className="form-field">
                        <label className="form-label" htmlFor="calendar-start-time">
                          Start time
                        </label>
                        <input
                          id="calendar-start-time"
                          type="time"
                          className="input-control tabular-nums"
                          value={startTime}
                          onChange={(e) => setStartTime(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label className="form-label" htmlFor="calendar-end-time">
                          End time
                        </label>
                        <input
                          id="calendar-end-time"
                          type="time"
                          className="input-control tabular-nums"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : null}

                  <div className="form-field">
                    <label className="form-label" htmlFor="calendar-project-select">
                      Linked project (optional)
                    </label>
                    <select
                      id="calendar-project-select"
                      className="select-control"
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                    >
                      <option value="">No linked project</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.clientName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="calendar-notes-input">
                      Summary / Notes
                    </label>
                    <textarea
                      id="calendar-notes-input"
                      className="textarea-control"
                      placeholder="Write what needs to be delivered, updated, or discussed…"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  {errorMsg ? (
                    <p className="field-error" aria-live="polite">
                      {errorMsg}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving…' : 'Save to Calendar'}
                  </button>
                </form>
              ) : null}

              <div className="cal-drawer-section">
                <h3 className="cal-drawer-subheading">
                  Activities on {formatShortAgendaDate(selectedDate).dateLabel}
                </h3>

                {selectedDayItems.length === 0 ? (
                  <p className="update-timestamp">
                    No activities scheduled for this day yet.
                  </p>
                ) : (
                  <ul className="cal-day-detail-list">
                    {selectedDayItems.map((item) => {
                      const linkedProject = item.projectId
                        ? projectMap[item.projectId]
                        : undefined;

                      return (
                        <li
                          key={item.id}
                          className={`cal-detail-card ${item.completed ? 'cal-detail-card--done' : ''}`}
                        >
                          <div className="cal-detail-top">
                            <span className={`cal-badge cal-badge--${item.kind}`}>
                              <span
                                className={`cal-dot cal-dot--${item.kind}`}
                                aria-hidden="true"
                              />
                              <span>{KIND_LABELS[item.kind]}</span>
                            </span>

                            <div className="btn-row">
                              {!item.isProjectDueDate ? (
                                <>
                                  <button
                                    type="button"
                                    className={`cal-check-btn ${item.completed ? 'cal-check-btn--checked' : ''}`}
                                    aria-pressed={item.completed}
                                    aria-label={
                                      item.completed
                                        ? `Mark ${item.title} as not done`
                                        : `Mark ${item.title} as done`
                                    }
                                    onClick={() => void handleToggleCompleted(item.id)}
                                  >
                                    <CheckIcon />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    aria-label={`Remove ${item.title}`}
                                    onClick={() => void handleDelete(item.id)}
                                  >
                                    <CloseIcon />
                                  </button>
                                </>
                              ) : null}
                            </div>
                          </div>

                          <strong className="cal-detail-title">{item.title}</strong>
                          <div className="update-timestamp tabular-nums">
                            {formatTimeRange(item.startTime, item.endTime)}
                          </div>

                          {linkedProject ? (
                            <div className="update-timestamp">
                              Project:{' '}
                              <Link
                                className="file-action-link"
                                to={`/workspace/projects?project=${linkedProject.id}`}
                              >
                                {linkedProject.title}
                              </Link>
                            </div>
                          ) : null}

                          {item.notes ? (
                            <p className="cal-detail-notes">{item.notes}</p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {upcomingAgendaGroups.length > 0 ? (
                <div className="cal-drawer-section">
                  <h3 className="cal-drawer-subheading">Upcoming Schedule</h3>
                  <div className="cal-agenda-groups">
                    {upcomingAgendaGroups.map(([dateStr, items]) => {
                      const { dateLabel, weekdayLabel } =
                        formatShortAgendaDate(dateStr);
                      return (
                        <div key={dateStr} className="cal-agenda-group">
                          <div className="cal-agenda-date-bar tabular-nums">
                            <span>{dateLabel}</span>
                            <span>{weekdayLabel}</span>
                          </div>
                          <ul className="cal-agenda-items">
                            {items.map((item) => (
                              <li key={item.id} className="cal-agenda-row">
                                <span
                                  className={`cal-dot cal-dot--${item.kind}`}
                                  aria-hidden="true"
                                />
                                <div style={{ minWidth: 0 }}>
                                  <div className="cal-agenda-title">{item.title}</div>
                                  <div className="update-timestamp tabular-nums">
                                    {formatTimeRange(item.startTime, item.endTime)}
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="cal-drawer-section">
                <label className="form-label" htmlFor="calendar-month-notes">
                  {MONTHS[viewMonth]} {viewYear} — Studio Notes
                </label>
                <textarea
                  id="calendar-month-notes"
                  className="textarea-control"
                  placeholder="Write a summary of deliveries, comments, or reminders for this month…"
                  value={monthNotes}
                  onChange={(e) => handleMonthNotesChange(e.target.value)}
                />
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
