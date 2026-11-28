import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('Folio App Shell & Routing', () => {
  it('renders the Overview page with Designer Workspace and Client Portal entry points', () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Structured creative delivery and clear client approvals/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: 'Open Designer Workspace' }),
    ).toHaveAttribute('href', '/workspace');
    expect(screen.getByRole('link', { name: 'Open Client Portal' })).toHaveAttribute(
      'href',
      '/portal',
    );
  });

  it('avoids Git-specific jargon in client-facing Overview copy', () => {
    const { container } = renderAt('/');
    const text = container.textContent?.toLowerCase() ?? '';

    expect(text).not.toContain('pull request');
    expect(text).not.toContain('commit');
    expect(text).not.toContain('branch');
    expect(text).not.toContain('merge');
  });

  it('renders Designer Workspace and switches between section tabs', () => {
    renderAt('/workspace');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Designer Workspace' }),
    ).toBeInTheDocument();

    const reviewsTab = screen.getByRole('tab', { name: 'Review Requests' });
    fireEvent.click(reviewsTab);

    expect(reviewsTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Review Requests' }),
    ).toBeInTheDocument();
  });

  it('renders Client Portal and switches between review tabs', () => {
    renderAt('/portal');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Client Portal' }),
    ).toBeInTheDocument();

    const pendingTab = screen.getByRole('tab', { name: 'Pending Reviews' });
    fireEvent.click(pendingTab);

    expect(pendingTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Pending Review Requests' }),
    ).toBeInTheDocument();
  });

  it('renders a recovery page for unknown routes', () => {
    renderAt('/non-existent-route');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Overview' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
