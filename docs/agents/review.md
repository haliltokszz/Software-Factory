# Independent review and simplification

Use one fresh read-only reviewer on the exact candidate set. Read the approved scope, actual diff, connected callers/callees, current test manifest, product instruction digests and real evidence independently. The implementer corrects product code. The test author corrects the test surface and supplies renewed evidence. Follow the approved scope and persistent repair limits.

## Spec and Coding decisions

- **Spec** checks each acceptance ID against observable behavior, preserved behavior, relevant UX states and actual test execution or approved manual observation. Report stale/missing evidence and any change to the frozen test membership or bytes.
- **Coding** checks product guidance, correctness, safety and simplicity. Apply the two lenses below to the candidate and connected behavior.

Record a separate `pass` or `blocked` decision and raw report SHA256 for each axis. Bind both to Issue, package version, scope hash, acceptance IDs, applicable source digests and the same exact candidate set. Recompute report digests from actual bytes. Changes to inputs or the candidate invalidate affected decisions. Both decisions must pass before CTO 3. They carry no release approval.

## Two lenses in the same pass

Load the installed `ponytail:ponytail-review` and `code-simplification` skills when available. The project checklist below is the durable review contract; report which skills were actually read and any unavailable source. Do not widen permissions to load a plugin, assume a versioned cache path, install a package or claim runtime enforcement from this wiring. Skill-specific output/commit/refactor suggestions do not override Turkish output, read-only ownership or Factory gates.

1. Correctness and safety: changed acceptance criteria, authorization, validation, errors, data ordering, side effects, boundary/concurrency cases and preserved behavior.
2. Evidence and expected load: acceptance-to-test/observation links for the exact candidate; risky new logic has an appropriate behavioral test. Read existing evidence and verify its binding instead of needlessly rerunning unchanged checks. Missing/failed/stale evidence stays explicit; required checks remain binding.
3. Ponytail lean lens: identify code that need not exist, an existing helper or platform capability to reuse, speculative flexibility, redundant wrappers, duplicated rules or responsibilities mixed together. Cite a concrete current use/caller and the smallest adequate remedy. State the expected load; no performance claim without evidence.
4. Code-simplification lens: understand why the structure exists before proposing removal. Prefer clear control flow/names and local reasoning. Preserve outputs, errors, side effects, ordering, contracts, security and relevant performance. Retain an abstraction that supplies a proven boundary or test seam. Fewer lines alone is not evidence of improvement.

## Findings and disposition

Every actionable finding includes priority, category, source file:line, a concrete trigger/evidence, consequence if skipped, smallest proposed fix and verification. Use `must-fix`, `should-fix`, `optional`; keep optional simplification separate from acceptance failures. State `clean` when a lens has no finding. No finding quota, style-only churn or function-length threshold.

Return `skillsRead`, candidate set, acceptance ids, findings, disposition, unknowns and nextStep in the existing handoff. Disposition is fixed (with evidence), rejected (with reason), deferred (with a tracked reference), or investigation required. A review recommendation is not approval to broaden scope. Optional refactoring is separate work, never mixed into a functional fix by default. Reviewer never edits code, weakens tests or approves for the human; corrections preserve the persistent repair budget.

## Simplification rejection checks

- Would the proposal weaken validation, authorization, error behavior, accessibility or required evidence? Reject it.
- Does it change observable behavior or require weakening an existing test? Treat it as a behavior change with the relevant approval, not simplification.
- Is it outside the approved changed/connected code? Defer it unless that scope is explicitly authorized.
- Is there no concrete benefit in comprehension or maintenance? Leave the code as it is.
