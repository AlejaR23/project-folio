# Setup Guide

> **Current Stage:** Stage 2 Complete — Application Foundation.  
> The Vite + React + TypeScript application shell is initialized with routing between **Overview**, **Designer Workspace**, and **Client Portal**. Stages 3–4 focus on local-first UI/UX and browser storage (`IndexedDB`); Supabase backend integration is scheduled for Stage 5.

---

## Prerequisites

1. **Git** — For version control and branch-based collaboration.
2. **Bun** (v1.x) or **Node.js (LTS) + npm** — JavaScript runtime and package manager (this project currently uses `bun` locally with `bun.lock`).
3. **A code editor** (such as VS Code) — With TypeScript and ESLint support enabled.
4. **Supabase account / CLI (Stage 5 — Web Release)** — Needed later when configuring cloud PostgreSQL, Authentication, Storage, and Row Level Security (RLS). Not required for local-first development in Stages 3–4.

---

## Local Development Commands

Install dependencies:

```bash
bun install
```

Start the local development server:

```bash
bun run dev
```

Verify code quality, tests, and build:

```bash
bun run typecheck
bun run lint
bun run format:check
bun run test
bun run build
```

Format source files with Prettier:

```bash
bun run format
```

_(If you run with `npm` instead of `bun`, replace `bun install` with `npm install` and `bun run <script>` with `npm run <script>`.)_

---

## Environment Configuration (For Stage 5+ Cloud Release)

Environment variable templates are tracked in [`.env.example`](.env.example). Local-first development in Stages 3–4 does not require `.env.local`. When Supabase integration begins in Stage 5:

1. Copy `.env.example` to `.env.local` (ignored by Git via [`.gitignore`](.gitignore)).
2. Fill in the non-privileged Supabase project URL and public/anon key for local development.

**Critical Security Rule:**

- Never commit `.env`, `.env.local`, or any file containing real credentials.
- In Vite, every variable prefixed with `VITE_` is bundled into client-side JavaScript and exposed to the browser. **Never** place a Supabase `service_role` key or any privileged secret in a `VITE_` variable.

---

## Recommended GitHub Repository Settings

Repository: `project-folio`

- **Default branch:** `main`
- **Issues:** Enabled (using the templates in `.github/ISSUE_TEMPLATE/`).
- **CI:** Automated checks run on pushes and pull requests to `main` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).
- **Wiki:** Disabled; keep project decisions versioned in `docs/`.
- **License:** Undecided until licensing terms are finalized.
