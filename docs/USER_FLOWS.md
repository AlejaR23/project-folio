# Folio — User Flows (Product Proposal)

> **Stage Note:** These text-based flows describe the intended experience for designers and clients using the shared vocabulary in [`docs/PRODUCT_LANGUAGE.md`](PRODUCT_LANGUAGE.md). They are product proposals—not screen designs, UI layouts, or implemented code.

---

## Flow 1: Designer Creates a Project & Grants Client Access

1. The designer signs in and enters their **Designer Workspace**.
2. The designer creates a new **Project** (for example, providing a project name, client name, and brief description).
3. The designer adds or invites the authorized client as a **Project Member** _(exact invitation mechanism—email invite, link, or account creation—is an open decision)_.
4. Only authorized **Project Members** can view the project and its files.

---

## Flow 2: Designer Prepares an Update & Submits for Review

1. Inside the **Project**, the designer creates a new **Update**.
2. The designer writes context explaining what changed or what the client should focus on.
3. The designer uploads the deliverable files, creating an identifiable **Version** (e.g., Version 1, or a version label tied to the update).
4. When ready for client input, the designer selects **Submit for Review**, which creates a **Review Request** linked to that specific **Version**.
5. The **Review Request** appears as ready for **Client Review**.

---

## Flow 3: Client Reviews a Version & Responds

1. The client signs in and opens the **Client Portal**.
2. The client sees only the **Projects** where they are an authorized **Project Member**.
3. The client opens the active **Review Request** and inspects the submitted **Version** (context notes and attached files).
4. The client writes **Feedback** in response to the submission.
5. The client records a decision on that **Version**:
   - **Request Changes:** Marks the **Review Request** as needing revision, leaving feedback explaining what should be adjusted.
   - **Approve:** Marks that specific **Version** as approved, recording who approved it and when.

---

## Flow 4: Iteration After "Request Changes"

1. The designer sees the **Request Changes** outcome and client **Feedback** in the **Designer Workspace**.
2. The designer updates the creative work offline/in their design tools and returns to the **Project**.
3. The designer creates a new **Update** with a new **Version** of the files (preserving earlier versions in the project history rather than overwriting them).
4. The designer selects **Submit for Review** to open a new **Review Request** for the revised **Version**.
5. The client reviews the updated **Version** in the **Client Portal** and either requests further changes or selects **Approve**.

---

## Open Flow Questions

- Can a designer save an **Update** as a private draft before selecting **Submit for Review**? _(Proposed: yes, so clients only see finished submissions—to be confirmed in MVP refinement.)_
- Can a designer edit or withdraw a **Review Request** after submitting if a wrong file was attached?
- How should multiple client **Project Members** coordinate if one leaves **Feedback** and another clicks **Approve**?
