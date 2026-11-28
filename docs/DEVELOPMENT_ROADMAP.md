# Folio — Development Roadmap

This roadmap organizes Folio’s development into incremental stages so product rules, security, and learning stay aligned before complexity grows.

---

## Stage 1: Repository Foundation _(Completed)_

**Goal:** Establish shared product terminology, documentation, repository hygiene, and GitHub collaboration templates before writing application code.

- [x] Define product model and shared vocabulary (`docs/PRODUCT_LANGUAGE.md`).
- [x] Document brief, proposed MVP scope, and text-based user flows.
- [x] Document planned stack (`ADR-001`), high-level architecture, conceptual schema, and security plan.
- [x] Create GitHub repository (`project-folio`) and publish initial foundation docs.
- [ ] Refine remaining open MVP product decisions before Stage 3/4 implementation (client onboarding, agency roles, file limits).

---

## Stage 2: Application Foundation _(Completed)_

**Goal:** Initialize the frontend workspace cleanly without prematurely coupling unfinished backend logic.

- [x] Initialize Vite + React + TypeScript project structure (`src/`, `package.json`, `tsconfig.json`).
- [x] Configure linting, formatting, and type-checking scripts.
- [x] Update `SETUP.md` with verified local run/build commands.
- [x] Set up a basic CI workflow (type-check, lint, format check, build).
- [x] Create basic routing skeleton separating **Designer Workspace** and **Client Portal** shells.

---

## Stage 3: Backend & Security Foundation _(Next)_

**Goal:** Set up Supabase safely with database schema, authentication, private storage, and RLS before building full UI features.

- [ ] Review and finalize `docs/DATABASE_SCHEMA.md` into initial SQL migrations.
- [ ] Configure Supabase Authentication and user profiles.
- [ ] Implement PostgreSQL tables and **Row Level Security (RLS)** policies for projects, memberships, updates, versions, review requests, feedback, and decisions.
- [ ] Create private Supabase Storage buckets and storage access policies for project files.
- [ ] Verify cross-user isolation (Designer vs. authorized Client vs. unauthorized user).

---

## Stage 4: MVP Features

**Goal:** Implement the core creative delivery and review loop end to end.

- [ ] **Designer Workspace:** Create Projects, manage authorized Project Members, create Updates with file uploads and Versions, and **Submit for Review**.
- [ ] **Client Portal:** View authorized Projects, inspect submitted Versions and files, post **Feedback**, and record **Request Changes** or **Approve**.
- [ ] **Project History:** Chronological timeline connecting Versions, Review Requests, Feedback, and Approvals.

---

## Stage 5: Testing, Hardening & Deployment

**Goal:** Validate reliability, security, and usability before sharing with early users.

- [ ] Add automated tests for critical workflows and access rules.
- [ ] Verify responsive design, accessibility, error states, and upload limits.
- [ ] Run a full security review against `docs/SECURITY_PLAN.md`.
- [ ] Configure production environment variables and deploy the web app.
