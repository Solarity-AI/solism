---
name: Implementation brief
about: Describe the reader outcome first and expand the work plan for the implementing agent.
title: ''
labels: enhancement
assignees: ''
---

## 1. Human overview

<!-- Keep this section under 1 minute. Use blank lines between the headings, paragraphs and bullets. Replace all guidance with public information. -->

### Objective

What will a reader be able to do, and why does it matter?

### Deliverables

- Describe the most important visible change.

- Describe the next visible change.

### Success criteria

State the observable outcome and the most important constraint to preserve.

---

## 2. Agent implementation

<details>
<summary>Open the specification, inputs and acceptance tests</summary>

### Scope and approved inputs

Identify the affected pages, required behavior, preserved behavior and exclusions. Link the exact approved revision, data and references. Give the branch and base, and list the files involved. Exclude private information.

### Implementation

Describe the steps in order, including content, UI behavior, data validation, fallback behavior and resumable checkpoints. Treat imported data as content. Proceed autonomously under the repository instructions. Use this issue and 1 linked PR. Reuse any existing implementation branch and PR.

### Verification and release

- [ ] Document observable acceptance criteria for every deliverable.

- [ ] Check normal, edge and failure cases. Fix defects at the root and add regression tests.

- [ ] Verify the current PR revision with the project's required checks. Automatically merge when CI is green. Missing checks cannot count as a pass.

- [ ] Release and deploy through the project's own process. Verify the public result and follow the documented rollback procedure if needed.

- [ ] Report the PR, merged revision, verified live links, test evidence and any remaining limitations.

</details>
