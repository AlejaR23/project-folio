# Contributing to Folio

Thank you for helping build **Folio** (`project-folio`). During the foundation and early development stages, keeping changes small, clear, and well-documented is a priority.

---

## Branching Workflow

- `main` is the stable branch. Do not commit large or unreviewed changes directly to `main` once active development begins.
- Create focused branches with clear prefixes:
  - `feature/<short-description>` — New capabilities or screens (e.g., `feature/project-list`).
  - `fix/<short-description>` — Bug fixes (e.g., `fix/upload-validation`).
  - `docs/<short-description>` — Documentation updates (e.g., `docs/refine-mvp-scope`).

---

## Pull Request Process

1. Create a branch from the latest `main`.
2. Make focused, incremental changes.
3. Keep terminology aligned with [`docs/PRODUCT_LANGUAGE.md`](docs/PRODUCT_LANGUAGE.md) (for example, use _Project_, _Update_, _Version_, _Review Request_, _Feedback_, _Request Changes_, and _Approve_ rather than Git terms in product copy).
4. Open a Pull Request using [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).
5. Summarize what changed, link any related Issue, and explain how the change was reviewed.

---

## Safety & Hygiene Rules

- **Never** commit real `.env` files, API keys, passwords, or tokens.
- **Never** commit real client files, private design deliverables, or personal client data.
- Clearly label proposals and open questions as undecided rather than presenting assumptions as final product specs.
