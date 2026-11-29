# Contributing to Folio

Thank you for helping build **Folio** (`project-folio`). All work on `main` goes through focused branches and Pull Requests verified by automated CI checks.

For the full, step-by-step reference on protected files, required tests, PR naming, and comment formatting, read **[`docs/COLLABORATOR_GUIDE.md`](docs/COLLABORATOR_GUIDE.md)**.

---

## Quick Rules Summary

- **Owner & Reviews:** `@AlejaR23` is the repository owner ([`.github/CODEOWNERS`](.github/CODEOWNERS)).
- **English on GitHub:** All branches, commits, Issues, PR titles, PR descriptions, review comments, and UI copy must be in **English**.
- **Protected `main`:** Changes land only via Pull Request after both **`Typecheck, Lint, Format, Test & Build`** and **`scan` (Gitleaks)** pass.
- **Branch Prefixes:** Use `feature/<short-description>`, `fix/<short-description>`, or `docs/<short-description>` branched from the latest `main`.
- **PR Title Confirmation:** Always ask `@AlejaR23` what title/name to give any new Pull Request before opening it.
- **PR Structure:** Complete all 6 sections in [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) (`Summary`, `Motivation & Problems Solved`, `Detailed Changes`, `Backend & Architectural Compliance`, `Verification & Testing`, `Suggestions for Future Enhancements (Non-Breaking)`).
- **Mandatory Local Checks Before Pushing:**
  ```bash
  bun run format
  bun run typecheck
  bun run lint
  bun run format:check
  bun run test
  bun run build
  ```
- **Terminology & Safety:** Follow [`docs/PRODUCT_LANGUAGE.md`](docs/PRODUCT_LANGUAGE.md), preserve strict isolation between `/` Entry, **Designer Workspace**, and **Client Portal**, and **never** commit `.env` files, secrets, tokens, or real client data.
