# Setup Guide

> **Notice:** Folio is currently in the **Repository Foundation** stage. The Vite + React + TypeScript application has **not** been initialized yet, so there are no `npm` scripts, dev servers, or build commands to run at this stage. This guide will be updated once the application foundation stage begins.

---

## Planned Local Prerequisites

When application development begins, contributors will need:

1. **Git** — For version control and branch-based collaboration.
2. **Node.js (LTS)** and **npm** — For running Vite, TypeScript, and frontend tooling.
3. **A code editor** (such as VS Code) — With TypeScript support enabled.
4. **Supabase account / CLI (future backend stage)** — Required later when setting up PostgreSQL, Authentication, Storage, and Row Level Security (RLS).

---

## Future Environment Configuration

Environment variable templates are tracked in [`.env.example`](.env.example). Once the Vite application is initialized:

1. Copy `.env.example` to `.env.local` (which is ignored by Git via [`.gitignore`](.gitignore)).
2. Fill in the non-privileged Supabase project URL and public/anon key for local development.

**Critical Security Rule:**
- Never commit `.env`, `.env.local`, or any file containing real credentials.
- In Vite, every variable prefixed with `VITE_` is bundled into client-side JavaScript and exposed to the browser. **Never** place a Supabase `service_role` key or any privileged secret in a `VITE_` variable.

---

## Recommended GitHub Repository Settings

When setting up the remote GitHub repository (`project-folio`):

- **Repository name:** `project-folio`
- **Default branch:** `main`
- **Issues:** Enabled (using the templates in `.github/ISSUE_TEMPLATE/`).
- **GitHub Projects:** Optional, useful for organizing the roadmap and MVP backlog.
- **Wiki & Discussions:** Not needed at the start; keep product decisions versioned in `docs/`.
- **License:** Leave undecided/unadded until code-sharing and licensing terms are finalized.
- **Visibility:** Confirm with the repository owner whether to start as private or public based on project preferences.

---

## Next Stage

Before initializing Vite or connecting Supabase, review the foundation documents listed in [`README.md`](README.md) and confirm the open decisions in [`docs/MVP_SCOPE.md`](docs/MVP_SCOPE.md).
