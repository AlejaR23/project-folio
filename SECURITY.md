# Security Policy

## Reporting a Vulnerability

Security issues must **not** be reported through public GitHub Issues, Pull Requests, or public comments.

If you discover a potential security issue, exposed credential, or access-control weakness in **Folio**:

1. **Use GitHub Private Vulnerability Reporting** (Security tab -> _Advisories_ -> _Report a vulnerability_) if enabled on the repository.
2. If private vulnerability reporting is not yet enabled, contact the repository owner directly through a private channel on GitHub without posting exploit details publicly.

When reporting an issue, please include:

- A clear description of the potential vulnerability and affected component or document.
- Steps to reproduce or verify the concern (without including real client data or live secrets).
- Any suggested mitigation, if known.

---

## Scope Reminder (Current Stage)

Folio is currently in the **Repository Foundation** stage. No live application, database, or storage service is deployed yet. Security architecture and planned safeguards are documented in [`docs/SECURITY_PLAN.md`](docs/SECURITY_PLAN.md).
