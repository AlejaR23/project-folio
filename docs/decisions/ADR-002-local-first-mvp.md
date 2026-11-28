# ADR-002: Local-First Storage for Initial MVP (Deferring Supabase)

- **Status:** Accepted
- **Date:** 2026-11-28
- **Related:** [ADR-001: Planned Technical Stack](ADR-001-tech-stack.md)

---

## Context

Folio’s long-term vision includes multi-user web collaboration via Supabase (`ADR-001`). However, during initial product design and early local distribution, the priority is:

1. Designing and validating the **UI, UX, and full creative review workflow** visually and interactively.
2. Letting each designer run and use **Folio locally on their own machine** without requiring cloud accounts, hosted databases, Docker, or server configuration.

---

## Decision

Adopt a **local-first architecture** for Stages 3 and 4 (MVP UI/UX and core workflows):

- Store structured project data (**Projects**, **Updates**, **Versions**, **Review Requests**, **Feedback**, **Approvals**) locally in the browser.
- Store attached deliverable files (images, PDFs, presentations) locally using **IndexedDB** so file previews and version history persist across reloads without a remote server.
- Isolate all persistence behind a clean **data/storage service boundary** inside `src/` so UI components never couple directly to raw storage APIs.
- **Defer Supabase** (PostgreSQL, Authentication, private Storage buckets, Row Level Security) to **Stage 5** when preparing Folio for remote multi-user web collaboration.

---

## Rationale

1. **Visual & UX speed:** Allows rapid iteration on Designer Workspace and Client Portal screens with real local files and interactive states.
2. **Zero infrastructure friction:** Anyone running the app locally can use it immediately without `.env` credentials or external cloud services.
3. **Clean migration path:** Defining domain types and a storage interface up front makes adding a Supabase-backed adapter in Stage 5 straightforward without rewriting UI components.

---

## Consequences & Trade-offs

- **Single-device scope during local-first MVP:** Data saved in `IndexedDB` / browser storage lives on the user's local machine and browser profile. Remote clients on separate computers cannot log into the Client Portal directly until Stage 5 (Supabase) or optional local export/import is introduced.
- **No real authentication or RLS yet:** Switching between **Designer Workspace** and **Client Portal** locally serves workflow organization and review simulation; true cross-user security boundaries arrive in Stage 5 with Supabase Auth and RLS.
