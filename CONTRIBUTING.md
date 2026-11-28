# Contributing to Folio

Thank you for helping build **Folio** (`project-folio`). All work on `main` goes through focused branches and Pull Requests verified by automated CI checks.

---

## Repository Ownership & Protected `main`

- `@AlejaR23` is the repository owner (defined in [`.github/CODEOWNERS`](.github/CODEOWNERS)).
- `main` is protected: changes should land via Pull Request after all required CI checks (`Typecheck, Lint, Format, Test & Build` and `gitleaks` secret scan) pass.
- Direct force-pushes or deletions on `main` are disabled.

---

## Branching Workflow

Create focused branches from the latest `main` using clear prefixes:

- `feature/<short-description>` — New capabilities or UI work (e.g., `feature/project-list`).
- `fix/<short-description>` — Bug fixes (e.g., `fix/upload-validation`).
- `docs/<short-description>` — Documentation updates (e.g., `docs/refine-mvp-scope`).

---

## Pull Request Process

1. Create a branch from the latest `main` and make focused, incremental changes.
2. Run local verification before pushing:
   - `bun run typecheck`
   - `bun run lint`
   - `bun run format:check`
   - `bun run test`
   - `bun run build`
3. **Ask the repository owner (`@AlejaR23`) what title/name to give the Pull Request before opening it**, so PR names always match the owner's intent.
4. Fill out [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) in English using all six sections (`Summary`, `Motivation & Problems Solved`, `Detailed Changes`, `Backend & Architectural Compliance`, `Verification & Testing`, and `Suggestions for Future Enhancements (Non-Breaking)`) with honest, verified check results.
5. Keep terminology aligned with [`docs/PRODUCT_LANGUAGE.md`](docs/PRODUCT_LANGUAGE.md) (use _Project_, _Update_, _Version_, _Review Request_, _Submit for Review_, _Feedback_, _Request Changes_, and _Approve_ rather than Git terms in product copy).

---

## Safety & Hygiene Rules

- **Never** commit real `.env` files, API keys, `service_role` keys, passwords, or tokens (checked automatically by Gitleaks).
- **Never** commit real client files, private design deliverables, or personal client data.
- Clearly label proposals and open questions as undecided rather than presenting assumptions as final product specs.
