import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
import { ThemeProvider } from '../components/ThemeProvider';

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
      await screen.findByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeInTheDocument();

    const themeToggle = screen.getByRole('button', {
      name: /Switch to (dark|light) mode/i,
    });
    const initialPressed = themeToggle.getAttribute('aria-pressed');
    fireEvent.click(themeToggle);
    expect(themeToggle.getAttribute('aria-pressed')).not.toBe(initialPressed);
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
