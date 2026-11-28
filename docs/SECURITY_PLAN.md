# Folio — Security Plan

> **Stage Note:** This document defines the planned security principles for **Folio** before any backend tables, storage buckets, or authentication flows are built.

---

## Core Security Principles

1. **Authorization Limited to Project Members**
   - Users (designers, agency team members, and clients) must only view or act on **Projects**, **Updates**, **Versions**, **Files**, **Feedback**, and **Approvals** where they are explicitly authorized members.
   - Multi-tenant isolation is critical: Client A must never be able to infer or access Client B's projects or files.

2. **Row Level Security (RLS) as the Primary Access Control**
   - Every application table in PostgreSQL must have **Row Level Security enabled** by default.
   - UI hiding (e.g., hiding admin buttons in React) is never treated as security. Every read and write must pass PostgreSQL RLS checks using `auth.uid()`.
   - Role rules (e.g., only designers can create Updates or Submit for Review; only authorized clients/reviewers can submit formal Approvals) must be enforced at the database policy level, not only in the frontend.

3. **Private Storage for Creative Deliverables**
   - Creative deliverables often contain unreleased brand assets, confidential strategy decks, or private client work.
   - Supabase Storage buckets for project files must be **private** (never public buckets).
   - File uploads and downloads must require authenticated membership in the corresponding **Project**, delivered via Storage RLS policies and short-lived signed URLs.

4. **Strict Separation of Frontend and Privileged Keys**
   - Variables prefixed with `VITE_` are compiled into browser-accessible JavaScript.
   - Only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY` (publishable key) may ever exist in frontend `.env` files.
   - The Supabase `service_role` key bypasses RLS and **must never** appear in frontend code, `.env.example` `VITE_` variables, or client-side bundles.

5. **Repository & Data Hygiene**
   - Never commit `.env`, `.env.local`, API tokens, or passwords.
   - Never store real client files, names, or sensitive screenshots in GitHub Issues, PRs, or test fixtures inside a public repository.

---

## Security Verification Plan (Future Stages)

Before deploying any MVP to real users, verify:

- [ ] RLS enabled on 100% of public schema tables (no unrestricted default tables).
- [ ] Positive and negative access tests: verify a user who is **not** a `project_member` receives zero rows and cannot read/upload/delete storage objects for that project.
- [ ] Role boundary tests: verify a client cannot alter a designer's submitted `Version` history or delete another user's records.
- [ ] File upload validation: enforce sensible file size limits and safe MIME handling/download headers so uploaded files cannot execute scripts in the application origin.
- [ ] Secure invitation flow design (avoiding guessable project IDs or unauthenticated bypasses).
