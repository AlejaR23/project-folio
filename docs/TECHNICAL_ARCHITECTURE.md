# Folio — Technical Architecture

> **Architecture Direction:** Folio uses a **two-phase architecture** documented in [ADR-001](decisions/ADR-001-tech-stack.md) and [ADR-002](decisions/ADR-002-local-first-mvp.md):
>
> - **Phase A (Current Target — Stages 3–4):** Local-first SPA storing data and creative files locally in the browser so designers can validate UI/UX and run Folio locally without cloud setup.
> - **Phase B (Web / Multi-User Release — Stage 5+):** Connecting Supabase for remote multi-user authentication, PostgreSQL + RLS, and private cloud storage.

---

## Phase A: Local-First MVP Architecture (Current Target)

```text
[ Browser: React + TypeScript + Vite SPA ]
   ├── Designer Workspace (projects, updates, versions, review requests)
   └── Client Portal (project review, feedback, request changes / approve)
            │
            │  Clean Storage Service Interface
            ▼
[ Local Browser Persistence ]
   ├── Structured Records (Projects, Updates, Versions, Reviews, Feedback)
   └── IndexedDB Blob Store (local deliverable files: images, PDFs, decks)
```

### Component Responsibilities in Phase A

1. **Frontend Application (React + TypeScript + Vite):**
   - Renders the **Designer Workspace** and **Client Portal** views using a shared, accessible UI system.
   - Enforces the domain vocabulary in [`docs/PRODUCT_LANGUAGE.md`](PRODUCT_LANGUAGE.md).
2. **Domain & Storage Interface (`src/`):**
   - Defines strongly typed entities and exposes async operations (`createProject`, `createUpdate`, `submitForReview`, `addFeedback`, `recordDecision`) so UI components never read or write raw `IndexedDB` calls directly.
3. **Local Persistence (`IndexedDB` + Local Storage):**
   - Stores project records and binary file blobs locally on the user's machine with zero external network calls or credentials required.

---

## Phase B: Cloud & Multi-User Architecture (Stage 5+ — Planned)

When Folio expands from local single-user usage to remote designer-to-client collaboration over the web:

```text
[ Browser: React + TypeScript + Vite SPA ]
            │
            │  HTTPS (Supabase JS SDK + User JWT)
            ▼
[ Supabase Backend ]
   ├── Authentication (user identity & session tokens)
   ├── PostgreSQL + Row Level Security (relational data & access control)
   └── Private Storage Buckets + Policies (creative deliverable files)
```

- **Supabase Auth:** Identifies designers and clients via JWTs (`auth.uid()`).
- **PostgreSQL + RLS:** Enforces project-level authorization directly in the database so clients only see projects where they are authorized `project_members`.
- **Private Storage Buckets:** Replaces local file blobs with private cloud storage accessed via short-lived signed URLs.
- **Important Limit:** Frontend UI separation is never treated as a security boundary in Phase B—all real access control must live in PostgreSQL RLS and Storage policies.

---

## Future Server-Side Logic (Open Decision)

If Folio later requires operations that cannot safely run from the browser—such as transactional email notifications, heavy media processing, or organization invite flows—those can be introduced via **Supabase Edge Functions** or a dedicated backend service without exposing privileged credentials in the Vite frontend.
