# CTO 2 — Development scope

Issue: owner/repository#number
Product / repo ids: fill from projects.json
Package version: immutable version
Freeze this completed scope file before requesting gate 2. Compute SHA256 of its raw UTF-8 bytes and store the digest in the separate Issue WorkRecord.scopeHash. Do not embed the computed digest or later approval/plan details inside the frozen file.

Problem, expected behavior, verifiable success, exclusions:

Changed behavior / Preserved behavior (observed baseline) / No observable change for a refactor:

Compare 2–3 approaches; recommendation and reason:

Architecture / state ownership / data flow / errors / UX states:

Prepare a rendered HTML design with `diagram-design`. Show HLD, LLD, the decision owner, actual method signatures, affected callers, and examples of accepted and rejected input/output. Open the rendered file for CTO 2 review. Store it in the job directory alongside this scope file.

Freeze one top-level `factory-design` block. Use the full Issue identity, current package version, job-relative `.html` path and lowercase SHA-256 of the raw HTML bytes.

```factory-design
{
  "issue": { "repository": "owner/repository", "number": 1 },
  "packageVersion": "1",
  "path": "design.html",
  "sha256": "<64 lowercase hex characters>"
}
```

Allowed repository-relative files/directories (no absolute paths or ..):

Acceptance table: stable id (`AC-01`) | EARS requirement | scenario ids | check ids | expected result / failure signal

Use [spec and TDD](../docs/agents/spec-and-tdd.md). Map changed and preserved behavior to evidence. For manual checks, record steps and artifact. State blocking questions and app/UX states as applicable.

Per repo: test-author paths (tests, fixtures, snapshots, test config), implementation paths (product only), and applicable product instruction paths with raw SHA256. Keep the write surfaces disjoint. Record test identifiers and RED/baseline artifacts in the post-approval checkpoint, outside the frozen scope.

Freeze one `factory-checks` block below. Replace the empty list with exact WorkRecord `checks` entries (`id`, `repoId`, `args`, `cwdRelative`, `acceptanceId`, `kind`, `required`). Use direct executable argv for new local checks, for example `["node","--test","test/focus.test.mjs"]`. A legacy vector beginning with `"proxy"` binds the RTK wrapper explicitly. Verify the block matches the table. Keep it unchanged after CTO 2.

```factory-checks
[]
```

For a local test walkthrough, freeze one `factory-walkthrough` block. Use the planned PR merge base per repo and list every acceptance ID from the table with its approved required test check and exact stable pass line. A single test command may cover multiple acceptance IDs. Choose a reporter that prints the named test and its result on a stable line. The example uses TAP for a scoped Node test.

```factory-walkthrough
{
  "baseShas": { "app": "<40 lowercase hex characters>" },
  "acceptance": [
    { "acceptanceId": "AC-01", "checkId": "unit", "passLine": "ok 1 - AC-01 clamps the focus duration" }
  ]
}
```

Dependencies / access / release trigger / rollback constraints:

Record the human decision separately in WorkRecord.approvals: direct native human message reference, full Issue identity, version and frozen scope hash. Issue labels or copied comments are not approval. Gate 2 authorizes detailed planning and scoped implementation; no extra routine plan gate.

After approval, write a separate detailed-plan artifact linked from the Issue/checkpoint: intent | inspect | modify | change | exact verification | expected result | acceptance | commit checkpoint. Keep frozen scope bytes unchanged. Plan must stay within approved repos/paths/checks and acceptance criteria. Changes to scope/architecture/dependency/data impact require a new scope version/hash and invalidate approval.

WorkRecord: issue, productId, packageVersion, scopeHash, stage, priority, repoIds, dependsOn, approvals, allowedPaths, checks, candidates, checkpoint. See verification/contracts.test.mjs for an executable synthetic example; never copy its fake approval into a real job.
