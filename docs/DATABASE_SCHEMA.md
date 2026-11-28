# Folio — Conceptual Database Schema (Draft)

> **Important:** This is a **conceptual data model** created during the repository foundation stage. It must be reviewed, refined against finalized MVP decisions, and paired with RLS rules **before** creating any SQL tables or Supabase migrations.

---

## Core Conceptual Entities

### 1. `profiles` (Users)

Represents authenticated people using Folio (designers, agency staff, and clients), linked 1-to-1 with Supabase Auth users (`auth.users`).

- Key fields (conceptual): `id` (matches `auth.uid()`), `full_name`, `avatar_url`, `created_at`.
- _Open question:_ Whether a user has a global role or derives permissions purely from Workspace and Project memberships.

### 2. `workspaces` (and Optional `workspace_members`)

Organizes a designer’s or agency’s projects.

- Key fields (conceptual): `id`, `name`, `owner_id`, `created_at`.
- _Open question:_ For MVP, does every designer start with a personal workspace automatically, and when are multi-member agency roles (`admin`, `designer`, `account_manager`) introduced?

### 3. `projects`

A creative engagement belonging to a workspace.

- Key fields (conceptual): `id`, `workspace_id`, `title`, `description`, `client_name`, `status`, `created_by`, `created_at`.

### 4. `project_members`

Controls who has access to a specific **Project** and what they can do inside it.

- Key fields (conceptual): `id`, `project_id`, `user_id`, `role` (e.g., `owner`, `designer`, `client`), `invited_at`, `created_at`.
- Purpose: Drives both UI views (Designer Workspace vs. Client Portal) and PostgreSQL Row Level Security (RLS) checks.

### 5. `updates`

A designer’s submission containing context/notes for a milestone or round within a **Project**.

- Key fields (conceptual): `id`, `project_id`, `author_id`, `title`, `notes`, `created_at`.

### 6. `versions`

An identifiable creative state belonging to an **Update** (or directly to a Project update sequence).

- Key fields (conceptual): `id`, `update_id` (or `project_id`), `version_number` / `label` (e.g., `v1`, `v2`), `created_by`, `created_at`.
- Note: Keeping versions immutable once submitted for review helps preserve accurate project history.

### 7. `version_files` (Project Assets)

Metadata for files attached to a specific **Version**; actual binary files live in private Supabase Storage.

- Key fields (conceptual): `id`, `version_id`, `project_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `uploaded_by`, `created_at`.

### 8. `review_requests`

Created when a designer selects **Submit for Review** on a specific **Version**.

- Key fields (conceptual): `id`, `project_id`, `version_id`, `requested_by`, `status` (`pending`, `changes_requested`, `approved`), `created_at`, `updated_at`.

### 9. `feedback_comments`

Client or designer responses associated with a **Review Request** (or **Update**/**Version**).

- Key fields (conceptual): `id`, `review_request_id`, `project_id`, `author_id`, `body`, `created_at`.
- _Open question:_ File-level coordinate annotations are deferred out of the initial MVP.

### 10. `review_decisions` (Approvals & Change Requests)

Records the formal outcome (`approved` or `changes_requested`) tied to a specific **Review Request** and **Version**.

- Key fields (conceptual): `id`, `review_request_id`, `version_id`, `decided_by`, `decision` (`approve`, `request_changes`), `summary_note`, `decided_at`.

---

## Conceptual Relationships

```text
workspaces 1──* projects 1──* project_members *──1 profiles
                   │
                   ├──* updates 1──* versions 1──* version_files
                   │                    │
                   └────────────────────┴──* review_requests
                                                  ├──* feedback_comments
                                                  └──* review_decisions
```

---

## Review Checklist Before Writing SQL

- [ ] Confirm whether `updates` and `versions` are 1-to-1 in MVP or 1-to-many.
- [ ] Decide how pending invitations (before a client creates an account) should be modeled.
- [ ] Verify every table includes clean foreign keys (`project_id` where helpful) so RLS policies remain simple, fast, and auditable.
