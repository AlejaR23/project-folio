import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ChevronRightIcon, SunIcon } from '../components/Icons';
import { CalendarKindIcon } from '../components/CalendarKindIcon';
import { StatusPill } from '../components/StatusPill';
import {
  addDays,
  buildWeekDays,
  combineScheduleItems,
  END_HOUR,
  formatDayHeading,
  formatHourLabel,
  formatTimeRange,
  getTodayIso,
  groupItemsByDate,
  HOURS,
  MONTHS,
  parseIsoDate,
  parseMinutesFromStart,
  START_HOUR,
  WEEKDAYS_SHORT,
} from '../lib/calendarUtils';
import { formatTimestamp } from '../lib/format';
import { folioStore } from '../lib/storage';
import type {
  CalendarEvent,
  CalendarEventKind,
  Project,
  ProjectBadgeStatus,
  ReviewRequest,
  UpdateVersion,
} from '../types/folio';

interface InboxNotificationItem {
  id: string;
  headline: string;
  context: string;
  timestamp: string;
  status: ProjectBadgeStatus;
  projectId: string;
  versionId: string;
}

const OVERVIEW_HOUR_HEIGHT_PX = 40;

function getTimeOfDayGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Good Morning';
  }
  if (hour >= 12 && hour < 19) {
    return 'Good Afternoon';
  }
  return 'Good Night';
}

interface SampleProjectPlaceholder {
  id: string;
  customer: string;
  projectTitle: string;
  status: ProjectBadgeStatus;
  startedAt: string;
  dueDate: string;
}

const SAMPLE_PROJECT_PLACEHOLDERS: SampleProjectPlaceholder[] = [
  {
    id: 'sample-1',
    customer: 'Atelier Solis',
    projectTitle: 'Brand Identity Refresh',
    status: 'pending',
    startedAt: '2026-11-24',
    dueDate: '2026-12-12',
  },
  {
    id: 'sample-2',
    customer: 'Kino Press',
    projectTitle: 'Editorial Microsite',
    status: 'changes_requested',
    startedAt: '2026-11-18',
    dueDate: '2026-12-09',
  },
  {
    id: 'sample-3',
    customer: 'Northwind Studio',
    projectTitle: 'Packaging System',
    status: 'approved',
    startedAt: '2026-11-10',
    dueDate: '2026-12-04',
  },
];

function formatTableDate(value?: string): string {
  if (!value) {
    return 'No due date';
  }
  const datePart = value.includes('T') ? value.slice(0, 10) : value;
  const parsed = parseIsoDate(datePart);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function WorkspaceOverviewPage() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [projects, setProjects] = useState<Project[]>([]);
  const [updates, setUpdates] = useState<UpdateVersion[]>([]);
  const [reviews, setReviews] = useState<ReviewRequest[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [isLoading, setIsLoading] = useState(true);
  const timeGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.title = 'Overview — Designer Workspace | Folio';
  }, []);

  useEffect(() => {
    async function loadSummary() {
      const [loadedProjects, loadedUpdates, loadedReviews, loadedEvents] =
        await Promise.all([
          folioStore.listProjects(),
          folioStore.listAllUpdates(),
          folioStore.listAllReviews(),
          folioStore.listCalendarEvents(),
        ]);

      setProjects(loadedProjects);
      setUpdates(loadedUpdates);
      setReviews(loadedReviews);
      setCalendarEvents(loadedEvents);
      setIsLoading(false);
    }

    void loadSummary();
  }, []);

  const projectSummaryRows = useMemo(() => {
    return [...projects]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 5)
      .map((project) => {
        const projectUpdates = updates.filter((u) => u.projectId === project.id);
        const latestUpdate = projectUpdates[0];
        const projectReviews = reviews.filter((r) => r.projectId === project.id);
        const latestReview = projectReviews[0];
        const status: ProjectBadgeStatus = latestReview ? latestReview.status : 'draft';

        return {
          project,
          latestVersionLabel: latestUpdate?.versionLabel ?? null,
          status,
        };
      });
  }, [projects, updates, reviews]);

  const combinedSchedule = useMemo(
    () => combineScheduleItems(projects, calendarEvents, 'all'),
    [projects, calendarEvents],
  );

  const itemsByDate = useMemo(
    () => groupItemsByDate(combinedSchedule),
    [combinedSchedule],
  );

  const weekDays = useMemo(() => buildWeekDays(selectedDate), [selectedDate]);
  const selectedDateObj = useMemo(() => parseIsoDate(selectedDate), [selectedDate]);
  const selectedMonthLabel = MONTHS[selectedDateObj.getMonth()] ?? '';
  const selectedYear = selectedDateObj.getFullYear();

  const selectedDayItems = useMemo(
    () => itemsByDate.get(selectedDate) ?? [],
    [itemsByDate, selectedDate],
  );
  const selectedAllDayItems = useMemo(
    () => selectedDayItems.filter((item) => !item.startTime),
    [selectedDayItems],
  );
  const selectedTimedItems = useMemo(
    () => selectedDayItems.filter((item) => Boolean(item.startTime)),
    [selectedDayItems],
  );

  useEffect(() => {
    if (isLoading || !timeGridRef.current) return;
    let targetHour = 8;
    if (selectedTimedItems.length > 0 && selectedTimedItems[0].startTime) {
      const firstHour = Number(selectedTimedItems[0].startTime.split(':')[0]);
      if (!Number.isNaN(firstHour)) {
        targetHour = Math.max(START_HOUR, firstHour - 1);
      }
    }
    timeGridRef.current.scrollTop = Math.max(
      0,
      (targetHour - START_HOUR) * OVERVIEW_HOUR_HEIGHT_PX,
    );
  }, [isLoading, selectedDate, selectedTimedItems]);

  const upcomingDeliveriesCount = useMemo(
    () =>
      combinedSchedule.filter(
        (item) => !item.completed && item.kind === 'delivery' && item.date >= todayIso,
      ).length,
    [combinedSchedule, todayIso],
  );

  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === 'pending').length,
    [reviews],
  );

  const recentFeedbackCount = useMemo(
    () => reviews.reduce((sum, review) => sum + review.feedback.length, 0),
    [reviews],
  );

  const inboxNotifications = useMemo<InboxNotificationItem[]>(() => {
    const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));
    const updateMap = Object.fromEntries(updates.map((u) => [u.id, u]));

    const feedbackNotifications: InboxNotificationItem[] = reviews.flatMap((review) => {
      const project = projectMap[review.projectId];
      const update = updateMap[review.versionId];
      const projectTitle = project?.title ?? 'Project';
      const versionLabel = update?.versionLabel ?? 'v?';

      return review.feedback.map((item) => ({
        id: `fb-${item.id}`,
        headline: `${item.authorName} left Feedback`,
        context: `${projectTitle} · ${versionLabel} — “${item.body}”`,
        timestamp: item.createdAt,
        status: review.status,
        projectId: review.projectId,
        versionId: review.versionId,
      }));
    });

    const statusNotifications: InboxNotificationItem[] = reviews.map((review) => {
      const project = projectMap[review.projectId];
      const update = updateMap[review.versionId];
      const projectTitle = project?.title ?? 'Project';
      const clientName = project?.clientName ?? 'Client';
      const versionLabel = update?.versionLabel ?? 'v?';
      const updateTitle = update?.title ?? 'Submitted Version';

      let headline = `${versionLabel} pending ${clientName} review`;
      if (review.status === 'approved') {
        headline = `${clientName} approved ${versionLabel}`;
      } else if (review.status === 'changes_requested') {
        headline = `${clientName} requested changes`;
      }

      return {
        id: `rev-${review.id}`,
        headline,
        context: `${projectTitle} · ${updateTitle}`,
        timestamp: review.decidedAt ?? review.submittedAt,
        status: review.status,
        projectId: review.projectId,
        versionId: review.versionId,
      };
    });

    return [...feedbackNotifications, ...statusNotifications]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 5);
  }, [projects, updates, reviews]);

  const now = new Date();
  const greeting = getTimeOfDayGreeting(now.getHours());
  const nowMinutesFromStart = (now.getHours() - START_HOUR) * 60 + now.getMinutes();
  const showNowLine =
    selectedDate === todayIso &&
    nowMinutesFromStart >= 0 &&
    nowMinutesFromStart <= (END_HOUR - START_HOUR + 1) * 60;
  const currentTimeTopPx = (nowMinutesFromStart / 60) * OVERVIEW_HOUR_HEIGHT_PX;

  return (
    <>
      <div className="workspace-header">
        <div>
          <div className="overview-greeting">
            <span className="overview-greeting-icon" aria-hidden="true">
              <SunIcon />
            </span>
            <h1 className="shell-title">{greeting}</h1>
          </div>
          <p className="shell-subtitle">
            Summary of active Projects, daily Calendar schedule, and Inbox activity.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="shell-subtitle" style={{ marginTop: '1.5rem' }}>
          Loading workspace summary…
        </p>
      ) : (
        <>
          <section
            className="overview-metrics-grid"
            aria-label="Workspace summary metrics"
          >
            <div className="metric-box metric-box--clean">
              <strong className="metric-value tabular-nums">{projects.length}</strong>
              <span className="metric-label">Active Projects</span>
            </div>
            <div className="metric-box metric-box--clean">
              <strong className="metric-value tabular-nums">
                {upcomingDeliveriesCount}
              </strong>
              <span className="metric-label">Upcoming Deliveries</span>
            </div>
            <div className="metric-box metric-box--clean">
              <strong className="metric-value tabular-nums">
                {pendingReviewsCount}
              </strong>
              <span className="metric-label">
                <span>Pending Review</span>
                {pendingReviewsCount > 0 ? (
                  <span className="kpi-notify-dot" aria-hidden="true" />
                ) : null}
              </span>
            </div>
            <div className="metric-box metric-box--clean">
              <strong className="metric-value tabular-nums">
                {recentFeedbackCount}
              </strong>
              <span className="metric-label">
                <span>Recent Feedback</span>
                {recentFeedbackCount > 0 ? (
                  <span className="kpi-notify-dot" aria-hidden="true" />
                ) : null}
              </span>
            </div>
          </section>

          <section
            className="overview-section overview-section--projects"
            aria-labelledby="overview-projects-heading"
          >
            <div className="overview-section-header">
              <div className="overview-section-title-group">
                <h2 id="overview-projects-heading">Projects</h2>
                {projectSummaryRows.length === 0 ? (
                  <span className="overview-sample-note">Sample preview</span>
                ) : null}
              </div>
              <Link className="overview-see-all" to="/workspace/projects">
                <span>See All</span>
                <ChevronRightIcon />
              </Link>
            </div>

            <div
              className="overview-projects-table"
              role="table"
              aria-label="Projects summary"
            >
              <div className="overview-projects-thead" role="rowgroup">
                <div
                  className="overview-projects-row overview-projects-row--head"
                  role="row"
                >
                  <span role="columnheader">Customer</span>
                  <span role="columnheader">Status</span>
                  <span role="columnheader">Started</span>
                  <span role="columnheader">Due Date</span>
                </div>
              </div>

              <div className="overview-projects-tbody" role="rowgroup">
                {projectSummaryRows.length === 0
                  ? SAMPLE_PROJECT_PLACEHOLDERS.map((sample) => (
                      <div
                        key={sample.id}
                        className="overview-projects-row overview-projects-row--sample"
                        role="row"
                      >
                        <div className="overview-projects-cell-main" role="cell">
                          <span className="overview-projects-customer">
                            {sample.customer}
                          </span>
                          <span className="overview-projects-name">
                            {sample.projectTitle}
                          </span>
                        </div>
                        <div className="overview-projects-cell" role="cell">
                          <StatusPill status={sample.status} />
                        </div>
                        <div
                          className="overview-projects-cell overview-projects-date tabular-nums"
                          role="cell"
                        >
                          {formatTableDate(sample.startedAt)}
                        </div>
                        <div
                          className="overview-projects-cell overview-projects-date tabular-nums"
                          role="cell"
                        >
                          {formatTableDate(sample.dueDate)}
                        </div>
                      </div>
                    ))
                  : projectSummaryRows.map(
                      ({ project, latestVersionLabel, status }) => (
                        <div
                          key={project.id}
                          className="overview-projects-row-wrap"
                          role="row"
                        >
                          <Link
                            className="overview-projects-row overview-projects-row--link"
                            to={`/workspace/projects?project=${project.id}`}
                          >
                            <div className="overview-projects-cell-main" role="cell">
                              <span className="overview-projects-customer">
                                {project.clientName}
                              </span>
                              <span className="overview-projects-name">
                                {project.title}
                                {latestVersionLabel ? ` · ${latestVersionLabel}` : ''}
                              </span>
                            </div>
                            <div className="overview-projects-cell" role="cell">
                              <StatusPill status={status} />
                            </div>
                            <div
                              className="overview-projects-cell overview-projects-date tabular-nums"
                              role="cell"
                            >
                              {formatTableDate(project.createdAt)}
                            </div>
                            <div
                              className="overview-projects-cell overview-projects-date tabular-nums"
                              role="cell"
                            >
                              {formatTableDate(project.dueDate)}
                            </div>
                          </Link>
                        </div>
                      ),
                    )}
              </div>
            </div>
          </section>

          <div className="overview-lower-grid">
            <section
              className="overview-section"
              aria-labelledby="overview-calendar-heading"
            >
              <div className="overview-section-header">
                <h2 id="overview-calendar-heading">Calendar</h2>

                <div className="overview-section-header-right">
                  <div className="overview-cal-nav">
                    <span className="overview-cal-month-label">
                      {selectedMonthLabel.slice(0, 3)} {selectedYear}
                    </span>
                    {selectedDate !== todayIso ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => setSelectedDate(todayIso)}
                      >
                        Today
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="overview-cal-nav-btn"
                      aria-label="Previous week"
                      onClick={() => setSelectedDate((prev) => addDays(prev, -7))}
                    >
                      <ArrowLeftIcon />
                    </button>
                    <button
                      type="button"
                      className="overview-cal-nav-btn"
                      aria-label="Next week"
                      onClick={() => setSelectedDate((prev) => addDays(prev, 7))}
                    >
                      <ChevronRightIcon />
                    </button>
                  </div>

                  <Link className="overview-see-all" to="/workspace/calendar">
                    <span>See All</span>
                    <ChevronRightIcon />
                  </Link>
                </div>
              </div>

              <div
                className="overview-cal-weekstrip"
                role="group"
                aria-label="Select day of the week"
              >
                {weekDays.map((day) => {
                  const isToday = day.dateStr === todayIso;
                  const isSelected = day.dateStr === selectedDate;
                  const dayItems = itemsByDate.get(day.dateStr) ?? [];
                  const uniqueKinds: CalendarEventKind[] = [];
                  for (const item of dayItems) {
                    if (!uniqueKinds.includes(item.kind) && uniqueKinds.length < 3) {
                      uniqueKinds.push(item.kind);
                    }
                  }

                  return (
                    <button
                      key={day.dateStr}
                      type="button"
                      aria-label={formatDayHeading(day.dateStr)}
                      aria-pressed={isSelected}
                      className={[
                        'overview-cal-day-btn',
                        isSelected ? 'overview-cal-day-btn--selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setSelectedDate(day.dateStr)}
                    >
                      <span className="overview-cal-weekday">
                        {WEEKDAYS_SHORT[day.weekdayIndex]}
                      </span>
                      <span
                        className={[
                          'overview-cal-daynum tabular-nums',
                          isToday ? 'overview-cal-daynum--today' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {day.dayNumber}
                      </span>
                      <span className="overview-cal-day-dots" aria-hidden="true">
                        {uniqueKinds.map((kind) => (
                          <span key={kind} className={`cal-dot cal-dot--${kind}`} />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="overview-cal-daybar">
                <span className="overview-cal-daybar-title">
                  {formatDayHeading(selectedDate)}
                  {selectedDate === todayIso ? (
                    <span className="overview-cal-today-badge">Today</span>
                  ) : null}
                </span>
                <span className="overview-cal-daybar-count tabular-nums">
                  {selectedDayItems.length === 0
                    ? 'No events scheduled'
                    : `${selectedDayItems.length} scheduled`}
                </span>
              </div>

              <div className="overview-cal-surface">
                <div className="overview-cal-allday-row">
                  <span className="overview-cal-allday-label">All day</span>
                  <div className="overview-cal-allday-chips">
                    {selectedAllDayItems.length === 0 ? (
                      <span className="overview-cal-allday-empty">—</span>
                    ) : (
                      selectedAllDayItems.map((item) => (
                        <Link
                          key={item.id}
                          to="/workspace/calendar"
                          className={`cal-chip cal-chip--${item.kind} ${item.completed ? 'cal-chip--done' : ''}`}
                        >
                          <CalendarKindIcon kind={item.kind} />
                          <span className="cal-chip-text">{item.title}</span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                <div
                  ref={timeGridRef}
                  className="overview-cal-timegrid"
                  aria-label={`Hourly schedule for ${formatDayHeading(selectedDate)}`}
                >
                  <div className="overview-cal-hours-rail" aria-hidden="true">
                    {HOURS.map((hour) => (
                      <div key={hour} className="overview-cal-hour-label tabular-nums">
                        {formatHourLabel(hour)}
                      </div>
                    ))}
                  </div>

                  <div className="overview-cal-day-column">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        className="overview-cal-hour-slot"
                        aria-hidden="true"
                      />
                    ))}

                    {showNowLine ? (
                      <div
                        className="cal-now-line"
                        style={{ top: `${currentTimeTopPx}px` }}
                        aria-hidden="true"
                      />
                    ) : null}

                    {selectedTimedItems.map((item) => {
                      const startMins = Math.max(
                        0,
                        parseMinutesFromStart(item.startTime!),
                      );
                      const endMins = item.endTime
                        ? parseMinutesFromStart(item.endTime)
                        : startMins + 60;
                      const durationMins = Math.max(30, endMins - startMins);
                      const topPx = (startMins / 60) * OVERVIEW_HOUR_HEIGHT_PX;
                      const heightPx = Math.max(
                        26,
                        (durationMins / 60) * OVERVIEW_HOUR_HEIGHT_PX - 2,
                      );

                      return (
                        <Link
                          key={item.id}
                          to="/workspace/calendar"
                          className={`cal-event-block overview-cal-event-link cal-event-block--${item.kind} ${item.completed ? 'cal-event-block--done' : ''}`}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                          }}
                        >
                          <span className="cal-event-title">
                            <CalendarKindIcon kind={item.kind} />
                            <span>{item.title}</span>
                          </span>
                          <span className="cal-event-time tabular-nums">
                            {formatTimeRange(item.startTime, item.endTime)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section
              className="overview-section"
              aria-labelledby="overview-inbox-heading"
            >
              <div className="overview-section-header">
                <h2 id="overview-inbox-heading">Inbox</h2>
                <Link className="overview-see-all" to="/workspace/inbox">
                  <span>See All</span>
                  <ChevronRightIcon />
                </Link>
              </div>

              <div className="overview-card-body">
                {inboxNotifications.length === 0 ? (
                  <p className="empty-state">
                    No Inbox notifications yet. Client Feedback and approvals appear
                    here.
                  </p>
                ) : (
                  inboxNotifications.map((item) => (
                    <Link
                      key={item.id}
                      className="overview-row-link overview-row-link--clean"
                      to={`/workspace/projects?project=${item.projectId}&version=${item.versionId}`}
                    >
                      <div className="overview-row-main">
                        <span className="overview-row-title">
                          <span className="overview-row-title-text">
                            {item.headline}
                          </span>
                        </span>
                        <span className="overview-row-sub">
                          {item.context} · {formatTimestamp(item.timestamp)}
                        </span>
                      </div>
                      <div className="overview-row-meta">
                        <StatusPill status={item.status} />
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
