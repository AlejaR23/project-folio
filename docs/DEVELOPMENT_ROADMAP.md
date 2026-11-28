# Folio — Development Roadmap

This roadmap organizes Folio’s development into incremental stages so product design, local usability, security, and learning stay aligned before complexity grows.

---

## Stage 1: Repository Foundation _(Completed)_

**Goal:** Establish shared product terminology, documentation, repository hygiene, and GitHub collaboration templates before writing application code.

- [x] Define product model and shared vocabulary (`docs/PRODUCT_LANGUAGE.md`).
- [x] Document brief, proposed MVP scope, and text-based user flows.
- [x] Document planned stack (`ADR-001`), high-level architecture, conceptual schema, and security plan.
- [x] Create GitHub repository (`project-folio`) and publish initial foundation docs.

---

## Stage 2: Application Foundation _(Completed)_

**Goal:** Initialize the frontend workspace cleanly without prematurely coupling unfinished backend logic.

- [x] Initialize Vite + React + TypeScript project structure (`src/`, `package.json`, `tsconfig.json`).
- [x] Configure linting, formatting, Vitest testing, and type-checking scripts.
- [x] Update `SETUP.md` with verified local run/build commands.
- [x] Set up CI (`Typecheck, Lint, Format, Test & Build`), Gitleaks secret scanning, `CODEOWNERS`, and protected `main`.
- [x] Create basic routing skeleton separating **Designer Workspace** and **Client Portal** shells.

---

## Stage 3: Local-First Data Layer & UI/UX Design _(Next)_

**Goal:** Design the visual UI/UX and implement local persistence (`IndexedDB` + browser storage) so Folio works completely locally on a user's machine (`ADR-002`).

- [ ] Define TypeScript domain models aligned with `docs/PRODUCT_LANGUAGE.md` (`Project`, `Update`, `Version`, `ReviewRequest`, `Feedback`, `ReviewDecision`).
- [ ] Build a clean local-first storage adapter (`IndexedDB` for attached files + structured local persistence) decoupled from UI components.
- [ ] Refine visual design system, typography, layout rhythm, and responsive UI for **Designer Workspace** and **Client Portal**.
- [ ] Refine remaining open MVP UX questions (draft Updates vs. immediate submission, file preview behavior, project switching).

---

## Stage 4: Local MVP Workflows & Polish

**Goal:** Complete the end-to-end local creative delivery and review loop with strong usability and tests.

- [ ] **Designer Workspace:** Create Projects, add Updates with local file uploads and identifiable Versions, and trigger **Submit for Review**.
- [ ] **Client Portal:** Browse Projects, inspect submitted Versions and file previews, post **Feedback**, and record **Request Changes** or **Approve**.
- [ ] **Project History:** Chronological timeline connecting Updates, Versions, Review Requests, Feedback, and Approvals.
- [ ] Expand Vitest tests, responsive checks, accessibility verification, and error/empty states.

---

## Stage 5: Cloud Backend & Security Foundation (Supabase — Web Release)

**Goal:** Add remote multi-user collaboration when preparing Folio for public web release (`ADR-001`).

- [ ] Review and finalize `docs/DATABASE_SCHEMA.md` into initial PostgreSQL migrations.
- [ ] Configure Supabase Authentication and user profiles.
- [ ] Implement PostgreSQL tables and **Row Level Security (RLS)** policies for projects, memberships, updates, versions, review requests, feedback, and decisions.
- [ ] Create private Supabase Storage buckets and storage policies for creative deliverables.
- [ ] Connect a Supabase storage adapter alongside/replacing local browser persistence and verify cross-user isolation.

---

## Stage 6: Hardening, Distribution & Launch

**Goal:** Validate reliability, security, and packaging before public release.

- [ ] Run a full security review against `docs/SECURITY_PLAN.md`.
- [ ] Add end-to-end tests for critical designer and client workflows.
- [ ] Package local distribution or configure production web deployment with verified environment variables.
