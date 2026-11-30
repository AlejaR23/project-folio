# Folio — Collaborator & Pull Request Guide

This guide defines the complete engineering, governance, testing, and documentation workflow for anyone contributing to **Folio** (`project-folio`). Every Pull Request (PR) must follow these rules so changes remain compatible, secure, and ready for `@AlejaR23` (the repository owner) to review and merge into `main`.

---

## 1. Ownership, Language & Protected `main`

- **Repository Owner:** `@AlejaR23` (enforced via [`.github/CODEOWNERS`](../.github/CODEOWNERS)).
- **Language Rule:** All GitHub artifacts—branch names, commit messages, Issues, PR titles, PR descriptions, review comments, documentation, and user-facing UI copy—**must be written in English**.
- **Protected `main` Branch:**
  - Direct pushes to `main` are blocked (`enforce_admins: true`).
  - Force-pushes and branch deletion on `main` are disabled.
  - Every change must enter `main` through a Pull Request whose branch is up to date with `main` (`strict: true`) and passes both required GitHub Actions checks:
    1. **`Typecheck, Lint, Format, Test & Build`** ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml))
    2. **`scan`** — Gitleaks secret scan ([`.github/workflows/gitleaks.yml`](../.github/workflows/gitleaks.yml))

---

## 2. Scope Boundaries: What to Touch vs. What Not to Touch

Keeping boundaries clear prevents accidental regressions, security leaks, or workflow breakage.

### Safe to Modify (When Relevant to Your Task)

| Area                   | Path(s)                                                            | Expectations                                                                                                               |
| ---------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Pages & Layout         | `src/pages/*`                                                      | Keep entry (`/`), Designer Workspace (`/workspace/*`), and Client Portal (`/portal/*`) strictly separated.                 |
| UI Components          | `src/components/*`                                                 | Maintain full accessibility (labels, `:focus-visible`, keyboard navigation, no emoji icons) and Light/Dark theme support.  |
| Styles & Tokens        | `src/styles/tokens.css`, `src/styles/global.css`                   | Preserve full-width `--page-gutter` margins, Light/Dark contrast tokens, and responsive behavior down to mobile (`375px`). |
| Local Store & Types    | `src/types/folio.ts`, `src/lib/*`                                  | Keep persistence behind the `FolioStore` interface (`IndexedDB` + `createMemoryStore()` parity).                           |
| Automated Tests        | `src/test/*`                                                       | Add or update unit/UI tests for every new capability, state transition, or bug fix.                                        |
| Product / Feature Docs | `docs/MVP_SCOPE.md`, `docs/USER_FLOWS.md`, `SETUP.md`, `README.md` | Keep open/undecided questions clearly marked; update `SETUP.md` if scripts change.                                         |

### Protected / Do NOT Touch Without Explicit Owner Approval

| Area                        | Path(s)                                                                                                               | Why It Is Restricted                                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Governance & Ownership      | `.github/CODEOWNERS`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/*`                                  | Defines review ownership and mandatory PR/Issue formats.                                                                                 |
| CI & Security Scanning      | `.github/workflows/ci.yml`, `.github/workflows/gitleaks.yml`, `.gitleaks.toml`                                        | Weakening or bypassing CI gates or secret scans risks breaking `main` or leaking keys.                                                   |
| Security & Schema Baselines | `docs/SECURITY_PLAN.md`, `docs/DATABASE_SCHEMA.md`, `SECURITY.md`, `docs/decisions/ADR-*`                             | Represents agreed architectural and security boundaries; changes require owner sign-off.                                                 |
| Tooling & Dependencies      | `package.json`, `bun.lock`, `tsconfig*.json`, `eslint.config.js`, `vite.config.ts`, `vitest.config.ts`, `.prettierrc` | Do not install unapproved packages, relax strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`), or disable ESLint rules. |
| Licensing & Secrets         | `LICENSE` (none chosen yet), `.env`, `.env.*`                                                                         | Never add a license unprompted. **Never** commit `.env` files, API keys, `service_role` tokens, or real client files/data.               |

---

## 3. Non-Negotiable Product & Architecture Rules

Before opening a PR, verify your changes preserve these core Folio invariants:

1. **Strict Space & Role Isolation (`src/App.tsx`, `src/components/AppShell.tsx`):**
   - `/` is a sidebar-free entry screen with **no** theme toggle and links to enter `/workspace` or `/portal`.
   - **Designer Workspace** (`/workspace`, `/workspace/projects`, `/workspace/calendar`, `/workspace/clients`, `/workspace/inbox`, `/workspace/profile`, `/workspace/settings`) must **never** render links to **Client Portal** or a `"Switch space"` shortcut.
   - **Client Portal** (`/portal`, `/portal/profile`, `/portal/settings`) must **never** render links to **Designer Workspace** or a `"Switch space"` shortcut.
2. **Terminology Consistency ([`docs/PRODUCT_LANGUAGE.md`](PRODUCT_LANGUAGE.md)):**
   - Use **Project**, **Update**, **Version**, **Review Request**, **Submit for Review**, **Client Review**, **Feedback**, **Request Changes**, and **Approve**.
   - **Never** expose Git terms (_branch_, _commit_, _merge_, _pull request_) in client-facing or designer-facing UI copy (tested automatically in `src/test/App.test.tsx`).
3. **Storage Boundary (`ADR-002`):**
   - UI components interact only with `folioStore` (`FolioStore` interface in `src/lib/storage.ts`), never raw `indexedDB` calls inside React components.
   - Any change to `createIndexedDbStore()` must keep full parity in `createMemoryStore()` so unit tests remain deterministic.
4. **No Fake Data or Dead Controls:**
   - Never fabricate metrics, client testimonials, or dummy credentials.
   - Every visible button or link must either execute real local behavior or clearly indicate its pending stage.

---

## 4. Branching & Commit Workflow

1. Start from the latest `main`:
   ```bash
   git checkout main
   git pull origin main
   ```
2. Create one focused branch using the repository prefixes:
   - `feature/<short-description>` — new features or UI/UX additions
   - `fix/<short-description>` — bug fixes
   - `docs/<short-description>` — documentation updates
3. Keep each branch focused on a single coherent goal. Do not bundle unrelated refactors into a feature PR.
4. Write clear commit messages in **English** describing _what_ changed and _why_.

---

## 5. Mandatory Tests & Verification Checks

Every PR must pass **all** local checks after the final edit **before** pushing, and pass all CI checks on GitHub before merging.

### Required Local Verification Sequence

```bash
bun run format        # Formats code and docs with Prettier
bun run typecheck     # tsc -b --noEmit (strict TypeScript check across app & node configs)
bun run lint          # eslint . (0 errors, 0 warnings expected)
bun run format:check  # prettier --check . (confirms formatting matches CI)
bun run test          # vitest run (all behavioral unit & UI tests must pass)
bun run build         # tsc -b && vite build (verifies clean production bundle)
```

### What Tests Must Cover for Compatibility

- **Store / Data Changes (`src/test/storage.test.ts`):**
  - Test every new `FolioStore` method against `createMemoryStore()` (creation, listing, version numbering, status updates, cleanup on delete).
- **UI, Routing & Role-Isolation Changes (`src/test/App.test.tsx`):**
  - Verify new routes render cleanly with expected headings and accessible labels.
  - Preserve tests verifying `/` has no sidebar or theme toggle, neither space leaks navigation to the other, and Overview/UI copy contains zero Git jargon.
  - Test user interactions (`fireEvent` / accessible queries like `getByRole`, `getByLabelText`) for forms, filters, tabs, and state updates.
- **No Skipped or Weakened Assertions:**
  - Never disable failing tests (`it.skip`), relax expectations, or silence TypeScript/ESLint errors with `@ts-ignore` or `eslint-disable` just to make CI green.

### GitHub Actions CI Gates

When you push your branch and open a PR against `main`, GitHub runs:

1. **`CI` (`Typecheck, Lint, Format, Test & Build`)** — Runs `bun install --frozen-lockfile`, `typecheck`, `lint`, `format:check`, `test`, and `build` on `ubuntu-latest`.
2. **`gitleaks` (`scan`)** — Scans commit history with `gitleaks/gitleaks-action@v2` to block leaked secrets or tokens.

---

## 6. Pull Request Naming & Commenting Standard

### PR Title Rule

- **Always ask `@AlejaR23` what title/name to give a new Pull Request before opening it.** Never guess or invent an unapproved PR title.

### Mandatory 6-Section PR Description ([`.github/PULL_REQUEST_TEMPLATE.md`](../.github/PULL_REQUEST_TEMPLATE.md))

Every Pull Request description must be written in **English** and include all six sections separated by `---`:

1. **`### Summary`**
   - High-level executive summary (2–4 bullet points) explaining what the PR delivers and which workspace/module it affects.
2. **`### Motivation & Problems Solved`**
   - Explicit **`Problem` → `Solution` → `Why & Specifications`** breakdown separated clearly into three categories:
     - **`#### Code / Functional Changes`**: Explain logic, storage, API, or type changes, why they were needed, and technical specs.
     - **`#### UI Changes`**: Explain visual adjustments (radii, liquid glass, colors, spacing, typography), why they were made, and exact design specs.
     - **`#### UX Changes`**: Explain interaction and user-flow changes (drawers, pop-up modals, navigation triggers, keyboard behavior), why they improve usability, and behavior specs.
3. **`### Detailed Changes`**
   - File-by-file technical list explaining exactly what was created, modified, or removed in each file.
4. **`### Backend & Architectural Compliance`**
   - State clearly:
     - Backend impact (e.g., local-first `IndexedDB` only; Supabase Auth/DB/RLS untouched).
     - Security & secrets verification (no `.env`, tokens, or private client data).
     - Role isolation (`/workspace/*` vs `/portal/*` vs `/`) and `docs/PRODUCT_LANGUAGE.md` compliance.
5. **`### Verification & Testing`**
   - Report **honest, exact results** observed after your final edit:
     - `bun run typecheck` (Passed / error count)
     - `bun run lint` (Passed / warning & error count)
     - `bun run format:check` (Passed)
     - `bun run test` (exact test file count and passed count, e.g., `2 test files, 7 passed (7)`)
     - `bun run build` (Passed / module count & build time)
     - Browser / responsive verification notes when applicable (or `"Not run"` honestly if not executed).
6. **`### Suggestions for Future Enhancements (Non-Breaking)`**
   - Optional, non-breaking ideas or logical next steps for `@AlejaR23` to consider in a follow-up PR.

### Leaving Review & Follow-Up Comments on a PR

When replying to review feedback or pushing follow-up commits to an open PR:

- Write comments in **English**.
- Reference the **exact commit SHA** that addressed the feedback.
- State clearly:
  1. What changed to address the reviewer's comment.
  2. Which checks (`typecheck`, `lint`, `format:check`, `test`, `build`) were re-run after that edit and their exact results.

---

## 7. Merging & Post-Merge Cleanup

1. Confirm both required GitHub checks (`Typecheck, Lint, Format, Test & Build` and `scan`) show green/passing.
2. Confirm `@AlejaR23` approves and merges the PR (or explicitly instructs merging).
3. After merge, delete the merged feature branch and sync local `main`:
   ```bash
   git checkout main
   git pull origin main
   git branch -d <your-branch-name>
   ```
