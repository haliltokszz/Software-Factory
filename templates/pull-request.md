# Factory pull request evidence

Use `$pr` to prepare the PR body. Record the full Issue reference, package version, and exact candidate SHA for each artifact. Update the existing PR when one exists.

## Summary

- **High level (HLD)**. Show the user or system workflow from entry to observable result, with important branches and handoffs.
- **Low level (LLD)**. Show the changed components or calls, persistence or contract boundaries, and relevant failure or retry behavior. Link the essential code at the candidate SHA.
- Use `diagram-design` for the review visual when the flow or architecture needs a diagram. Reuse the approved design where it matches the implementation. Use inline Mermaid where it makes GitHub review easier. A compact flow, tree, or sequence is sufficient for a small change when it covers both levels.

## Evidence

- **Before**. Link the failing behavior, test or preserved baseline. For a new surface, describe the previous entry or missing behavior.
- **After**. Link each relevant acceptance check to the actual CI run, test output, device observation or artifact. Include the result, environment and candidate SHA.
- **Walkthrough**. Show each acceptance ID, the relevant added or removed diff line, and the test result observed on the same exact candidate. Generate local test rows with the [walkthrough CLI](../verification/delivery.md#pr-walkthrough). Link the immutable candidate line and make the verified result artifact available to the intended PR audience. Use one behavior slice per review section so the reader can follow the decision through its callers and outcome.
- **Screenshots for UI**. Show the actual candidate for the changed user-visible states. Attach or embed screenshots where reviewers can open them. Include a comparable before screenshot when it exists. Label the scenario, device or viewport, locale when relevant, and SHA. Mockups may illustrate intended design. Screenshots used as verification must show the running candidate.
- For work with no visible UI change, record why screenshots do not apply and include appropriate execution evidence. For UI work with missing or stale screenshots, record the gap and keep the PR in draft until fresh evidence is available.

## Merge risk

Describe reversibility, affected users or systems, and any rollout or rollback decision. Keep remaining checks explicit and link the evidence that supports the decision.

The independent reviewer checks that the body matches the candidate and that links open. Evidence stays accessible to the intended repository audience. Remove personal data or secrets before attaching artifacts.
