# Folio (`project-folio`)

**Folio** is a creative project repository and client review platform. It helps creative professionals organize project work, share versioned updates, collect client feedback, and record clear approvals in one structured workspace.

> **Current Status:** Stage 2 Complete — Application Foundation.  
> The Vite + React + TypeScript application shell (**Overview**, **Designer Workspace**, **Client Portal**) is initialized with ESLint, Prettier, Vitest, GitHub Actions CI, and Gitleaks. Next up in **Stage 3**: **local-first persistence** (`IndexedDB` + browser storage) and interactive UI/UX screens (`ADR-002`). Cloud multi-user backend with Supabase is planned for **Stage 5** (`ADR-001`).

---

## Why Folio Exists

Creative professionals often coordinate projects across disconnected channels—discussing work over chat or email, preparing presentations, sending large asset folders via third-party transfer links, and tracking feedback across scattered threads. Folio brings the core delivery and review cycle together so designers and clients can stay aligned on what was submitted, what feedback was given, and which version was approved.

---

## Intended Users

- **Independent designers and freelancers** managing client engagements.
- **Advertising and design agencies** coordinating creative work across teams and client accounts.
- **Outsourcing companies** with design departments or dedicated design accounts.
- **Clients and stakeholders** who need to review creative work and provide clear decisions.

---

## Planned Product Spaces & Capabilities

Folio is planned around two core experiences:

- **Designer Workspace:** Organize projects inside a workspace, prepare updates with context and files, track identifiable versions, and **Submit for Review**.
- **Client Portal:** Access authorized projects, inspect submitted versions, leave **Feedback**, and record **Request Changes** or **Approve** decisions.

See [docs/PRODUCT_LANGUAGE.md](docs/PRODUCT_LANGUAGE.md) for the full terminology model.

---

## Planned Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Local-First MVP Persistence (Stages 3–4):** Browser storage & `IndexedDB` (zero cloud setup required)
- **Cloud Backend & Multi-User Data (Stage 5+):** Supabase (PostgreSQL, Authentication, Storage, Row Level Security)

These decisions are documented in [ADR-001](docs/decisions/ADR-001-tech-stack.md) and [ADR-002](docs/decisions/ADR-002-local-first-mvp.md). Implementation details remain open for refinement as the MVP is built.

---

## Documentation Index

### Product & Workflow

- [Product Brief](docs/PRODUCT_BRIEF.md) — Problem statement, intended users, value proposition, and product goals.
- [Product Language](docs/PRODUCT_LANGUAGE.md) — Shared terminology, GitHub-inspired concept mapping, and scope rules.
- [MVP Scope](docs/MVP_SCOPE.md) — Proposed MVP capabilities separated from deferred features and open decisions.
- [User Flows](docs/USER_FLOWS.md) — Text-based walkthroughs for designer and client workflows.

### Architecture, Data & Security

- [Technical Architecture](docs/TECHNICAL_ARCHITECTURE.md) — High-level responsibilities for React/Vite and Supabase.
- [Database Schema (Conceptual)](docs/DATABASE_SCHEMA.md) — Draft conceptual entities and relationships prior to SQL migrations.
- [Security Plan](docs/SECURITY_PLAN.md) — Planned access control, RLS principles, and private storage rules.
- [ADR-001: Tech Stack](docs/decisions/ADR-001-tech-stack.md) — Rationale and trade-offs for the planned stack.
- [ADR-002: Local-First MVP](docs/decisions/ADR-002-local-first-mvp.md) — Decision to build local-first persistence before connecting Supabase.

### Planning, Setup & Contributing

- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md) — Phased plan from repository foundation to deployment.
- [Learning Guide](docs/LEARNING_GUIDE.md) — Ordered concepts to learn alongside building Folio.
- [Setup Guide](SETUP.md) — Prerequisites, environment variable rules, and recommended repository settings.
- [Contributing Guide](CONTRIBUTING.md) — Quick rules for branching, checks, and Pull Requests.
- [Collaborator & PR Guide](docs/COLLABORATOR_GUIDE.md) — Exhaustive guide on scope boundaries, required tests, PR structure, and review comments.
- [Security Policy](SECURITY.md) — How to report security vulnerabilities privately.
