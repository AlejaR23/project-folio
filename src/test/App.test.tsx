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

describe('Folio Entry, Role Isolation & Workspace', () => {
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

  it('isolates Designer Workspace sidebar, toggles dark mode, and creates, submits, and deletes a project', async () => {
    renderAt('/workspace');

    const sidebar = screen.getByLabelText('Designer Workspace sidebar');
    expect(sidebar).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Client Portal/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Switch space/i }),
    ).not.toBeInTheDocument();

    const themeToggle = screen.getByRole('button', {
      name: /Switch to (dark|light) mode/i,
    });
    const initialPressed = themeToggle.getAttribute('aria-pressed');
    fireEvent.click(themeToggle);
    expect(themeToggle.getAttribute('aria-pressed')).not.toBe(initialPressed);
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/workspace/profile',
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/workspace/settings',
    );

    const createBtn = await screen.findByRole('button', {
      name: /Create First Project/i,
    });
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

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Create First Project/i }),
      ).toBeInTheDocument();
    });
  });

  it('isolates Client Portal sidebar and navigates review sections', () => {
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
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/portal/settings',
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'Pending Review Requests' }),
    ).toBeInTheDocument();
  });

  it('renders scoped Profile and Settings pages inside Workspace', async () => {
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
