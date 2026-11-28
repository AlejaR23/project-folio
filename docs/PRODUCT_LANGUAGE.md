# Folio — Product Language & Terminology

Folio draws inspiration from GitHub to organize creative submissions, reviews, feedback, and version history. The inspiration is the **structured collaboration workflow**—Folio must not feel or present itself as a code review tool.

Use this document as the single source of truth for terminology across `README.md`, `docs/PRODUCT_BRIEF.md`, `docs/MVP_SCOPE.md`, `docs/USER_FLOWS.md`, and future UI copy.

---

## Concept Mapping

| GitHub Concept      | Folio Concept          | How It Is Used                                                                                                   |
| ------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Repository          | **Project**            | A space for creative work and collaboration with a client.                                                       |
| Branch              | _No MVP equivalent_    | Do not introduce Git branches into the user experience. Parallel creative directions may be considered later.    |
| Commit              | **Version**            | An identifiable record of a creative submission. Do not expose commits to users.                                 |
| Pull request        | **Review Request**     | A specific version submitted by the designer for client feedback or approval.                                    |
| Create pull request | **Submit for Review**  | The designer action that starts a review round.                                                                  |
| Code review         | **Client Review**      | The client reviews the submitted files and responds to the work.                                                 |
| Review comment      | **Feedback**           | A comment associated with a project or submission. Annotations on specific parts of a file can be defined later. |
| Request changes     | **Request Changes**    | A client decision indicating that the submission needs revision.                                                 |
| Approve             | **Approve**            | A client decision about a specific version.                                                                      |
| Diff                | **Version Comparison** | Comparing one submission with another, if this capability is added later.                                        |
| Merge               | _No direct equivalent_ | Approval does not merge files or versions. It may mark a version as approved.                                    |
| Release             | **Final Delivery**     | Deliverables identified by the designer as final, if this feature is included in the product.                    |
| Collaborator        | **Project Member**     | A designer, client, or other person with authorized access to the project.                                       |

---

## Recommended Vocabulary

- **Workspace:** Organizes a designer’s or team’s projects.
- **Project:** Groups the creative work, authorized members, versions, and reviews for an engagement.
- **Update:** A designer’s submission containing context and files. It may have one or more versions.
- **Version:** An identifiable state of a submission that can be sent for review.
- **Review Request:** A review round created when a version is submitted to a client.
- **Feedback:** A client response to the work.
- **Request Changes:** A review outcome indicating that a revision is needed.
- **Approval:** Acceptance associated with a specific version.

Use **Review Request** as the concept name and **Submit for Review** for the action. The submission or version is what gets reviewed; the request represents the process of asking for that review.

---

## Conceptual Workflow (Product Proposal)

1. The designer creates a **Project** and grants access to the authorized client (**Project Member**).
2. The designer prepares an **Update** and attaches a **Version** of the files.
3. The designer selects **Submit for Review** to create a **Review Request**.
4. The client opens the submission in the Client Portal, reviews that **Version**, and leaves **Feedback**; they may **Request Changes** or **Approve** it.
5. If changes are requested, the designer prepares another **Version** and may start a new **Review Request**.
6. **Approval** must be associated with the reviewed **Version** so the project history shows exactly what was approved.

_(Note: This workflow is documented as a product proposal during the repository foundation stage and is not yet implemented.)_

---

## Language & Scope Rules

- **Avoid Git-specific technical terms** such as _branch_, _commit_, _merge_, and _pull request_ in the client-facing interface.
- **Do not describe Folio** as a tool that automatically modifies or merges creative files.
- **Do not confuse** Folio’s GitHub source-code repository (`project-folio`) with the creative **Projects** that designers and clients manage inside Folio.
- **Keep undecided details open**, including client invitations, file-level annotations, visual version comparison, and final deliveries.
- **Treat the concept table as a product model**; not every concept needs to be included in the initial MVP.
