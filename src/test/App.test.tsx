import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
import { ThemeProvider } from '../components/ThemeProvider';
import { folioStore } from '../lib/storage';

function renderAt(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('Folio Entry, Role Isolation & Workspace Sections', () => {
  it('renders the entry page without a sidebar or theme toggle, and links to both spaces', () => {
    const { container } = renderAt('/');

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Switch to (dark|light) mode/i }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Structured creative delivery and clear client approvals/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: 'Enter Designer Workspace' }),
    ).toHaveAttribute('href', '/workspace');
    expect(screen.getByRole('link', { name: 'Enter Client Portal' })).toHaveAttribute(
      'href',
      '/portal',
    );

    const text = container.textContent?.toLowerCase() ?? '';
    expect(text).not.toContain('pull request');
    expect(text).not.toContain('commit');
    expect(text).not.toContain('branch');
    expect(text).not.toContain('merge');
  });

  it('renders Designer Workspace Overview and all 5 sidebar sections with strict isolation', async () => {
    renderAt('/workspace');

    const sidebar = screen.getByLabelText('Designer Workspace sidebar');
    expect(sidebar).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Client Portal/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Switch space/i }),
    ).not.toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'href',
      '/workspace',
    );
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/workspace/projects',
    );
    expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute(
      'href',
      '/workspace/calendar',
    );
    expect(screen.getByRole('link', { name: 'Clients' })).toHaveAttribute(
      'href',
      '/workspace/clients',
    );
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveAttribute(
      'href',
      '/workspace/inbox',
    );

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Good (Morning|Afternoon|Night)/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('link', { name: 'Go to Projects' }),
    ).not.toBeInTheDocument();

    const metricsRegion = await screen.findByLabelText('Workspace summary metrics');
    expect(within(metricsRegion).getByText('Active Projects')).toBeInTheDocument();
    expect(within(metricsRegion).getByText('Upcoming Deliveries')).toBeInTheDocument();
    expect(within(metricsRegion).getByText('Pending Review')).toBeInTheDocument();
    expect(within(metricsRegion).getByText('Recent Feedback')).toBeInTheDocument();

    const projectsCard = screen.getByRole('region', { name: 'Projects' });
    const calendarCard = screen.getByRole('region', { name: 'Calendar' });
    const inboxCard = screen.getByRole('region', { name: 'Inbox' });

    expect(within(projectsCard).getByRole('link', { name: 'See All' })).toHaveAttribute(
      'href',
      '/workspace/projects',
    );
    expect(
      within(projectsCard).getByRole('table', { name: 'Projects summary' }),
    ).toBeInTheDocument();
    expect(within(projectsCard).getByText('Atelier Solis')).toBeInTheDocument();
    expect(within(projectsCard).getByText('Kino Press')).toBeInTheDocument();
    expect(within(projectsCard).getByText('Northwind Studio')).toBeInTheDocument();
    expect(within(calendarCard).getByRole('link', { name: 'See All' })).toHaveAttribute(
      'href',
      '/workspace/calendar',
    );
    expect(within(inboxCard).getByRole('link', { name: 'See All' })).toHaveAttribute(
      'href',
      '/workspace/inbox',
    );

    expect(
      screen.queryByRole('heading', { level: 2, name: 'Pending Versions in Review' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Upcoming Deliveries & Dates' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        level: 2,
        name: 'Recent Feedback & Active Projects',
      }),
    ).not.toBeInTheDocument();

    const themeToggle = screen.getByRole('button', {
      name: /Switch to (dark|light) mode/i,
    });
    const initialPressed = themeToggle.getAttribute('aria-pressed');
    fireEvent.click(themeToggle);
    expect(themeToggle.getAttribute('aria-pressed')).not.toBe(initialPressed);

    // Sliding active indicator moves cleanly between Overview, Inbox, and back.
    const activePill = sidebar.querySelector('.sidebar-active-pill') as HTMLElement;
    expect(activePill).toBeInTheDocument();
    expect(activePill.style.transform).toBe('translateY(0px)');

    fireEvent.click(screen.getByRole('link', { name: 'Inbox' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Inbox' }),
    ).toBeInTheDocument();
    expect(activePill.style.transform).toBe('translateY(192px)');

    fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Good (Morning|Afternoon|Night)/i,
      }),
    ).toBeInTheDocument();
    expect(activePill.style.transform).toBe('translateY(0px)');
  });

  it('caps Overview Projects at 5 and renders single-day Calendar schedule and Inbox notifications', async () => {
    const today = new Date();
    const tomorrow = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + 1,
    );
    const toIso = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
      ).padStart(2, '0')}`;
    const formatHeading = (date: Date) =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);

    const createdProjectIds: string[] = [];
    const createdEventIds: string[] = [];

    try {
      for (let i = 1; i <= 6; i += 1) {
        const project = await folioStore.createProject({
          title: `Overview Sample ${i}`,
          clientName: i === 6 ? 'Atelier Nova' : `Client ${i}`,
          description: 'Brand direction exploration.',
          dueDate: i === 6 ? toIso(today) : undefined,
        });
        createdProjectIds.push(project.id);
      }

      const todayCall = await folioStore.createCalendarEvent({
        title: 'Client alignment call',
        kind: 'call',
        date: toIso(today),
        startTime: '14:00',
        endTime: '15:00',
        projectId: createdProjectIds[5],
        notes: 'Walk through typography options.',
      });
      createdEventIds.push(todayCall.id);

      const tomorrowUpdate = await folioStore.createCalendarEvent({
        title: 'Project kickoff session',
        kind: 'update',
        date: toIso(tomorrow),
        startTime: '10:00',
        endTime: '11:00',
        projectId: createdProjectIds[5],
        notes: 'Start new direction.',
      });
      createdEventIds.push(tomorrowUpdate.id);

      await folioStore.createUpdate({
        projectId: createdProjectIds[5],
        title: 'Identity round one',
        notes: 'Ready for review.',
        files: [],
        submitImmediately: true,
      });

      renderAt('/workspace');

      const projectsCard = await screen.findByRole('region', { name: 'Projects' });
      // 5 capped project rows + 1 "See All" link.
      expect(within(projectsCard).getAllByRole('link')).toHaveLength(6);

      const metricsRegion = await screen.findByLabelText('Workspace summary metrics');
      expect(within(metricsRegion).getByText('6')).toBeInTheDocument();

      const calendarCard = screen.getByRole('region', { name: 'Calendar' });
      expect(
        within(calendarCard).getByLabelText('Select day of the week'),
      ).toBeInTheDocument();
      expect(
        within(calendarCard).getByText('Overview Sample 6 — Delivery'),
      ).toBeInTheDocument();
      expect(
        within(calendarCard).getByText('Client alignment call'),
      ).toBeInTheDocument();
      expect(within(calendarCard).getByText('2 PM – 3 PM')).toBeInTheDocument();

      // Switching to tomorrow updates the single-day schedule view.
      const tomorrowLabel = formatHeading(tomorrow);
      let tomorrowBtn = within(calendarCard).queryByRole('button', {
        name: tomorrowLabel,
      });
      if (!tomorrowBtn) {
        fireEvent.click(
          within(calendarCard).getByRole('button', { name: 'Next week' }),
        );
        tomorrowBtn = within(calendarCard).getByRole('button', {
          name: tomorrowLabel,
        });
      }
      fireEvent.click(tomorrowBtn);
      expect(
        within(calendarCard).getByText('Project kickoff session'),
      ).toBeInTheDocument();
      expect(within(calendarCard).getByText('10 AM – 11 AM')).toBeInTheDocument();

      const inboxCard = screen.getByRole('region', { name: 'Inbox' });
      expect(
        within(inboxCard).getByText(/pending Atelier Nova review/i),
      ).toBeInTheDocument();
    } finally {
      for (const eventId of createdEventIds) {
        await folioStore.deleteCalendarEvent(eventId);
      }
      for (const projectId of createdProjectIds) {
        await folioStore.deleteProject(projectId);
      }
    }
  });

  it('creates, updates, submits, checks Inbox/Clients/Calendar, and deletes a project', async () => {
    renderAt('/workspace/projects');

    expect(
      screen.queryByRole('button', { name: 'New Project' }),
    ).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText('Filter projects…')).toBeInTheDocument();

    const createBtn = await screen.findByRole('button', {
      name: 'Create New Project',
    });
    expect(screen.queryByText(/Create your first Project/i)).not.toBeInTheDocument();
    fireEvent.click(createBtn);

    fireEvent.change(screen.getByLabelText('Project name'), {
      target: { value: 'Editorial Microsite' },
    });
    fireEvent.change(screen.getByLabelText('Client or brand'), {
      target: { value: 'Kino Press' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Project' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 2, name: 'Editorial Microsite' }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'New Update' }));
    fireEvent.change(screen.getByLabelText('Update title'), {
      target: { value: 'Hero typography study' },
    });

    const submitCheckbox = screen.getByRole('checkbox', {
      name: /Submit this Version for Review immediately/i,
    });
    fireEvent.click(submitCheckbox);

    fireEvent.click(screen.getByRole('button', { name: /Save Draft v1/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 3, name: 'Hero typography study' }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Submit for Review' }));

    await waitFor(() => {
      expect(screen.getAllByText('Pending Review').length).toBeGreaterThan(0);
    });

    // Navigate to Inbox and confirm the Review Request links back to the project & version.
    fireEvent.click(screen.getByRole('link', { name: 'Inbox' }));
    const inboxItem = await screen.findByRole('link', {
      name: /Hero typography study/i,
    });
    expect(inboxItem.getAttribute('href')).toContain('/workspace/projects?project=');
    expect(inboxItem.getAttribute('href')).toContain('&version=');

    // Navigate to Clients and confirm Kino Press appears in the directory.
    fireEvent.click(screen.getByRole('link', { name: 'Clients' }));
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Kino Press' }),
    ).toBeInTheDocument();

    // Navigate to Calendar: starts full-width with right drawer closed, opens when clicking an hour slot.
    fireEvent.click(screen.getByRole('link', { name: 'Calendar' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Calendar' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Year')).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Selected day details, activities, and notes/i),
    ).not.toBeInTheDocument();

    const slotButtons = screen.getAllByRole('button', {
      name: /Click to view or add/i,
    });
    fireEvent.click(slotButtons[0]!);

    expect(
      screen.getByLabelText(/Selected day details, activities, and notes/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Studio Notes/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Client call' },
    });
    fireEvent.change(screen.getByLabelText(/Type & color/i), {
      target: { value: 'call' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save to Calendar' }));
    expect((await screen.findAllByText('Client call')).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Close day panel' }));
    expect(
      screen.queryByLabelText(/Selected day details, activities, and notes/i),
    ).not.toBeInTheDocument();

    // Clean up project via Projects view.
    fireEvent.click(screen.getByRole('link', { name: 'Projects' }));
    const projectCard = await screen.findByRole('button', {
      name: /Editorial Microsite/i,
    });
    fireEvent.click(projectCard);

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Create New Project' }),
      ).toBeInTheDocument();
    });
  });

  it('isolates Client Portal sidebar, opens Settings modal over current view, and navigates review sections', async () => {
    renderAt('/portal?tab=pending');

    expect(screen.getByLabelText('Client Portal sidebar')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Designer Workspace/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Switch space/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/portal/profile',
    );
    const settingsBtn = screen.getByRole('button', { name: 'Settings' });
    expect(settingsBtn).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Pending Review Requests' }),
    ).toBeInTheDocument();

    // Opening Settings pops up a modal over the current page without navigating away.
    fireEvent.click(settingsBtn);
    expect(await screen.findByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Pending Review Requests' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close settings' }));
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();
  });

  it('renders scoped Profile and Settings pages inside Workspace and Portal', async () => {
    renderAt('/workspace/profile');

    expect(
      screen.getByRole('heading', { level: 2, name: 'Designer Identity' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'Alejandro Rivera' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Profile' }));
    expect(screen.getByText('Local profile saved.')).toBeInTheDocument();

    renderAt('/portal/settings');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Client Portal sidebar')).toBeInTheDocument();
  });

  it('collapses and expands sidebar manually via the toggle button', async () => {
    const { container } = renderAt('/workspace');

    const sidebar = await screen.findByLabelText('Designer Workspace sidebar');
    const shell = container.querySelector('.app-shell') as HTMLElement;
    expect(shell).not.toHaveClass('app-shell--collapsed');
    expect(sidebar).not.toHaveClass('app-sidebar--collapsed');

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(collapseBtn);

    expect(shell).toHaveClass('app-shell--collapsed');
    expect(sidebar).toHaveClass('app-sidebar--collapsed');
    const expandBtn = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Overview' })).toBeInTheDocument();

    // Hovering does not auto-expand; the sidebar remains collapsed until clicked manually.
    fireEvent.mouseEnter(sidebar);
    expect(shell).toHaveClass('app-shell--collapsed');
    expect(sidebar).toHaveClass('app-sidebar--collapsed');

    fireEvent.click(expandBtn);
    expect(shell).not.toHaveClass('app-shell--collapsed');
    expect(sidebar).not.toHaveClass('app-sidebar--collapsed');
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('keeps Calendar day headers and all-day row inside the sticky week header', async () => {
    const { container } = renderAt('/workspace/calendar');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Calendar' }),
    ).toBeInTheDocument();

    const stickyHead = container.querySelector('.cal-week-sticky-head');
    expect(stickyHead).toBeInTheDocument();
    expect(stickyHead?.querySelector('.cal-week-header-row')).toBeInTheDocument();
    expect(stickyHead?.querySelector('.cal-allday-row')).toBeInTheDocument();
    expect(container.querySelector('.cal-timegrid-body')).toBeInTheDocument();
  });

  it('renders a standalone recovery page for unknown routes', () => {
    renderAt('/non-existent-route');

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Folio Entry' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
