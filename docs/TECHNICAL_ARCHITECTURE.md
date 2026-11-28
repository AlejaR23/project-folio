# Folio — Technical Architecture (Planned)

> **Stage Note:** This document outlines the planned high-level architecture for **Folio**. No application code, Vite setup, or Supabase integration has been implemented yet.

---

## High-Level Overview

Folio is planned as a **client-rendered web application** (React + TypeScript + Vite) communicating directly with **Supabase** managed backend services over HTTPS.

```text
[ Browser: React + TypeScript + Vite SPA ]
   ├── Designer Workspace (projects, updates, versions, review requests)
   └── Client Portal (authorized projects, reviews, feedback, approvals)
            │
            │  HTTPS (Supabase JS SDK + User JWT)
            ▼
[ Supabase Backend ]
   ├── Authentication (user identity & session tokens)
   ├── PostgreSQL + Row Level Security (relational data & access control)
   └── Private Storage Buckets + Policies (creative deliverable files)
```

---

## Component Responsibilities

### 1. Frontend Application (React + TypeScript + Vite)

- **Presentation & Navigation:** Renders the **Designer Workspace** and **Client Portal** experiences based on the authenticated user's role and project memberships.
- **Client-Side State & Forms:** Manages loading states, form inputs, optimistic feedback, and basic input validation before requests are sent.
- **Typed Domain Contracts:** Uses TypeScript types aligned with [`docs/PRODUCT_LANGUAGE.md`](PRODUCT_LANGUAGE.md) and the database schema.
- **Media & File Handling:** Uploads creative files to authorized private storage paths and requests temporary/signed URLs for previews and downloads.
- **Important Limit:** Frontend checks (like hiding designer-only buttons from clients) improve UX only—they are **not** a security boundary.

### 2. Supabase Authentication

- Manages sign-up, sign-in, session persistence, and JSON Web Tokens (JWTs).
- Attaches the authenticated user's identity (`auth.uid()`) to every database and storage request.

### 3. Supabase PostgreSQL + Row Level Security (RLS)

- Stores structured project records (`workspaces`, `projects`, `project_members`, `updates`, `versions`, `review_requests`, `feedback`, `approvals`).
- Enforces **who can read, create, update, or delete** each row via RLS policies evaluated per user JWT.

### 4. Supabase Storage

- Stores uploaded creative deliverables in **private buckets** organized cleanly (e.g., by project and version).
- Enforces access through storage policies and short-lived signed URLs so unauthorized users cannot guess or share public links to private client work.

---

## Future Server-Side Logic (Open Decision)

If Folio later needs operations that cannot safely run from the browser—such as sending transactional emails, processing heavy media, or orchestrating organization invitations—those can be introduced via **Supabase Edge Functions** (or a separate backend service) without exposing privileged credentials in the Vite frontend.
