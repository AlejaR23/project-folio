# ADR-001: Planned Technical Stack (React, TypeScript, Vite, Supabase)

- **Status:** Proposed / Agreed Baseline (Repository Foundation Stage)
- **Date:** 2026-11-28

---

## Context

Folio needs a web application serving two distinct experiences—a **Designer Workspace** and a **Client Portal**—with authenticated access, structured relational data (projects, updates, versions, review requests, feedback, approvals), and secure storage for creative deliverables (images, PDFs, presentations).

The project is starting from a clean foundation with a focus on incremental, maintainable development and clear learning progression.

---

## Decision

Adopt the following baseline stack for Folio:

- **Frontend Framework & Language:** React + TypeScript
- **Frontend Build Tool:** Vite
- **Backend Platform:** Supabase (PostgreSQL, Authentication, Storage, Row Level Security)

---

## Rationale

1. **React + TypeScript:**
   - Provides a widely adopted component model for building both the Designer Workspace and Client Portal.
   - TypeScript catches data-shape mismatches early (such as version statuses, review decisions, and project membership roles).
2. **Vite:**
   - Fast local development startup, simple configuration, and clean production bundling for a Single-Page Application (SPA).
3. **Supabase (PostgreSQL + Auth + Storage + RLS):**
   - Delivers a relational database (PostgreSQL) well suited to connected records like `Project → Update → Version → Review Request → Feedback / Approval`.
   - Integrates authentication and file storage with **Row Level Security (RLS)**, allowing authorization rules to live directly in the database rather than duplicating custom backend API boilerplate early on.

---

## Consequences & Trade-offs

- **No custom backend server required initially:** Speeds up MVP delivery, while keeping the option to introduce Supabase Edge Functions or a dedicated API later if complex server-side workflows are needed.
- **Browser security boundary:** Because Vite bundles frontend code for the browser, any `VITE_*` environment variable is public. All sensitive authorization must be enforced in Supabase via RLS and Storage policies—never solely in React UI code.
- **Vendor coupling:** Relying on Supabase Auth, Storage, and PostgREST conventions couples the initial implementation to Supabase's client SDK, though core data remains standard PostgreSQL.
- **RLS learning curve:** Writing and testing RLS policies accurately requires careful design before launching to real users.
