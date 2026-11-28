# Folio — Learning Guide

This guide orders the technical concepts you will encounter while building **Folio**, moving from foundation workflows to full-stack security and deployment. Each topic is paired with _why_ it matters for this project.

---

## 1. Git & GitHub Workflow

- **What to learn:** Repositories, staging & commits, branches (`feature/...`, `fix/...`, `docs/...`), Pull Requests, Issues, and `.gitignore`.
- **Why it matters for Folio:** Keeps changes organized and reversible while preventing accidental commits of `.env` files or private client assets.

## 2. Environment Variables & Secrets Hygiene

- **What to learn:** What `.env` files do, why `.env.example` exists, and how Vite exposes `VITE_*` variables to the browser.
- **Why it matters for Folio:** Protects your Supabase `service_role` key and prevents secret leaks in a public repository.

## 3. TypeScript & Modern React Fundamentals

- **What to learn:** Components, props, state, effects, TypeScript interfaces/union types (e.g., `ReviewStatus = 'pending' | 'changes_requested' | 'approved'`), and client-side routing.
- **Why it matters for Folio:** Gives structure to both the **Designer Workspace** and **Client Portal** while catching data bugs before runtime.

## 4. Relational Databases & PostgreSQL Basics

- **What to learn:** Tables, primary keys (`uuid`), foreign keys, 1-to-many and many-to-many relationships, and SQL migrations.
- **Why it matters for Folio:** Models how `Workspaces`, `Projects`, `Project Members`, `Updates`, `Versions`, `Review Requests`, `Feedback`, and `Approvals` connect cleanly.

## 5. Authentication vs. Authorization

- **What to learn:** **Authentication** (proving who a user is via login/JWT) vs. **Authorization** (deciding which projects and actions that user is allowed to perform).
- **Why it matters for Folio:** A client must be authenticated _and_ authorized as a `Project Member` of a specific project before seeing any deliverables.

## 6. Row Level Security (RLS) in Supabase

- **What to learn:** Writing PostgreSQL `CREATE POLICY` rules using `auth.uid()` and membership lookups (`EXISTS (SELECT 1 FROM project_members ...)`).
- **Why it matters for Folio:** Enforces project privacy directly in the database so no one can bypass UI restrictions via browser DevTools or direct API calls.

## 7. Private File Storage & Signed URLs

- **What to learn:** Uploading files from the browser to Supabase Storage, organizing storage paths by project/version, and generating short-lived signed URLs for previews/downloads.
- **Why it matters for Folio:** Keeps client deliverables private instead of exposing permanent public URLs.

## 8. Testing, Error Handling & Deployment

- **What to learn:** Handling loading/empty/error states in React, writing basic automated tests, checking production builds, and deploying static Vite apps with environment variables.
- **Why it matters for Folio:** Ensures reliable file uploads, clear client feedback states, and safe production releases.
