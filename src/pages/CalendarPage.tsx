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

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

interface DisplayScheduleItem {
  id: string;
  title: string;
  kind: CalendarEventKind;
  date: string;
  projectId?: string;
  notes: string;
  completed: boolean;
  isProjectDueDate: boolean;
}

interface CalendarCell {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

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
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateStr: toIsoDate(year, monthIndex, day),
      dayNumber: day,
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
      inCurrentMonth: false,
    });
  }

  return cells;
}

function formatDayHeading(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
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
  const initialDate = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [kindFilter, setKindFilter] = useState<'all' | CalendarEventKind>('all');
  const [isLoading, setIsLoading] = useState(true);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CalendarEventKind>('delivery');
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [monthNotes, setMonthNotes] = useState('');

  const titleRef = useRef<HTMLInputElement>(null);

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
      .sort((a, b) => a.date.localeCompare(b.date));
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

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const selectedDayItems = itemsByDate.get(selectedDate) ?? [];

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

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleToday() {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(getTodayIso());
  }

  function handleSelectCell(cell: CalendarCell) {
    setSelectedDate(cell.dateStr);
    if (!cell.inCurrentMonth) {
      const [y, m] = cell.dateStr.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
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

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Calendar</h1>
          <p className="shell-subtitle">
            Schedule deliveries, updates, client calls, and notes across your Projects.
          </p>
        </div>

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
            <span>Call / Meeting</span>
          </span>
          <span className="cal-legend-item">
            <span className="cal-dot cal-dot--note" aria-hidden="true" />
            <span>Note</span>
          </span>
        </div>
      </div>

      <div className="cal-toolbar workspace-section">
        <div className="cal-nav-group">
          <h2 className="cal-month-heading">
            {MONTHS[viewMonth]} {viewYear}
          </h2>

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Previous month"
              onClick={handlePrevMonth}
            >
              <ArrowLeftIcon />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleToday}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="Next month"
              onClick={handleNextMonth}
            >
              <ChevronRightIcon />
            </button>
          </div>
        </div>

        <div className="cal-select-group">
          <label className="sr-only" htmlFor="calendar-month-select">
            Month
          </label>
          <select
            id="calendar-month-select"
            className="select-control"
            value={viewMonth}
            onChange={(e) => setViewMonth(Number(e.target.value))}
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
            onChange={(e) => setViewYear(Number(e.target.value))}
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="calendar-kind-filter">
            Filter by category
          </label>
          <select
            id="calendar-kind-filter"
            className="select-control"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as 'all' | CalendarEventKind)}
          >
            <option value="all">All categories</option>
            <option value="delivery">Deliveries (Red)</option>
            <option value="update">Updates (Yellow)</option>
            <option value="call">Calls / Meetings (Blue)</option>
            <option value="note">Notes</option>
          </select>
        </div>
      </div>

      <div className="cal-layout">
        <section className="cal-grid-card" aria-label="Monthly calendar">
          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
          </div>

          {isLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              Loading calendar…
            </div>
          ) : (
            <div className="cal-grid">
              {monthCells.map((cell) => {
                const dayItems = itemsByDate.get(cell.dateStr) ?? [];
                const isSelected = cell.dateStr === selectedDate;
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
                      isToday ? 'cal-day-cell--today' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleSelectCell(cell)}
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
          )}
        </section>

        <aside className="cal-side-panel" aria-label="Selected day details and notes">
          <div className="panel-card form-card">
            <div className="form-card-header">
              <div>
                <div className="update-timestamp">Selected Date</div>
                <h2 style={{ fontSize: '1.125rem' }}>
                  {formatDayHeading(selectedDate)}
                </h2>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddForm((prev) => !prev)}
              >
                <PlusIcon />
                <span>{showAddForm ? 'Close' : 'Add'}</span>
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
                    placeholder="Client presentation review…"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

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

            {selectedDayItems.length === 0 ? (
              <p className="update-timestamp">
                Nothing scheduled for this date yet. Click <strong>Add</strong> to
                schedule a delivery, update, call, or note.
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

          <section className="panel-card form-card">
            <label className="form-label" htmlFor="calendar-month-notes">
              {MONTHS[viewMonth]} {viewYear} — Studio Notes
            </label>
            <textarea
              id="calendar-month-notes"
              className="textarea-control"
              placeholder="Write monthly goals, reminders, or quick comments about upcoming deliveries…"
              value={monthNotes}
              onChange={(e) => handleMonthNotesChange(e.target.value)}
            />
          </section>
        </aside>
      </div>
    </>
  );
}
