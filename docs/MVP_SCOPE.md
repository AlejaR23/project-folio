# Folio — MVP Scope (Proposal)

> **Stage Note:** This document separates the **proposed initial MVP** from **deferred capabilities** and **open product decisions**. Nothing listed here is finalized or implemented yet; review and adjust this scope before starting application development.

---

## 1. Proposed MVP Capabilities

To validate the core designer-to-client review loop cleanly, the initial MVP proposal focuses on:

1. **Authentication & Role Context**
   - Sign up / sign in for designers and authorized clients.
   - Separation between the **Designer Workspace** and **Client Portal** experiences based on project membership.

2. **Workspaces & Projects (Core Structure)**
   - Create and manage a **Project** inside a **Workspace**.
   - Associate authorized **Project Members** (designer owner and client reviewer(s)) so access is strictly limited to authorized users.

3. **Updates, Versions & Project Files**
   - Create an **Update** with written context and attached creative files (e.g., images, PDFs, presentations).
   - Assign or record an identifiable **Version** for each submission so rounds stay distinct.

4. **Review Requests (`Submit for Review`)**
   - Trigger **Submit for Review** on a specific **Version** to open a **Review Request** for the client.
   - Show clear status for each Review Request (e.g., pending review, changes requested, approved).

5. **Client Review, Feedback & Decisions**
   - Authorized clients view the submitted **Version** and files in the **Client Portal**.
   - Clients leave **Feedback** comments associated with the submission/Review Request.
   - Clients choose either **Request Changes** or **Approve**, tied directly to the reviewed **Version**.

6. **Connected Project History**
   - Display a chronological record linking **Updates**, **Versions**, **Review Requests**, **Feedback**, and **Approval** / **Request Changes** outcomes.

---

## 2. Out of Scope for Initial MVP (Deferred Candidates)

Consistent with [`docs/PRODUCT_LANGUAGE.md`](PRODUCT_LANGUAGE.md), the following capabilities are **deferred** unless explicitly pulled forward later:

- **Parallel Creative Directions** (branch-like explorations).
- **Visual Version Comparison** (side-by-side or overlay diffing between versions).
- **Canvas / Coordinate File Annotations** (pinning comments to exact X/Y coordinates on an image or PDF).
- **Final Delivery Packaging** (dedicated release bundles or client handoff archives).
- **Real-time collaborative editing or automated file merging.**
- **Third-party integrations** (Figma, Slack, Adobe, etc.).

---

## 3. Open Decisions to Resolve Before Building

- **Agency & Team Permissions:** Will MVP support single-designer workspaces first, or full multi-designer agency roles (admin, designer, account manager) from day one?
- **Client Onboarding & Invitations:** How will clients receive access—magic-link invite, email + password invitation, or manual account provisioning?
- **Multiple Client Reviewers:** If more than one client stakeholder belongs to a **Project**, can any client approve, or is one designated decision-maker required?
- **Supported File Formats & Size Limits:** Which previewable formats (JPG, PNG, WebP, PDF) vs. downloadable-only formats (ZIP, PPTX, source files) should the MVP handle, and what file size caps apply?
- **Notifications:** Should MVP include email notifications when a designer selects **Submit for Review** or when a client submits **Feedback** / **Approval**, or rely on in-app status first?
