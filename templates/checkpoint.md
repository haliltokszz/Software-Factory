# Checkpoint — same canonical Issue

Persist inside the single factory-record machine block, preserve surrounding human text.

```json
{
  "completedStep": null,
  "nextStep": null,
  "worktrees": [],
  "taskRef": null,
  "prRefs": [],
  "repairCount": 0,
  "infraRetryCount": 0,
  "blocker": null,
  "lastNotificationKey": null
}
```

worktrees: {repoId,path,branch,headSha}; prRefs: actual URLs. Resume compares these with current git status/SHA, native task and PR evidence. Never reset counters on wakeup/session restart. Before a repair increment durable repairCount (maximum 2); before an evidenced transient infrastructure retry increment infraRetryCount (maximum 1). Unknown persistence or write race means blocked.

Use the saved `nextStep` as a historical reference. Choose the current next step after rechecking the Issue package, worktree and native ownership.

Notification key: repository#number|packageVersion|event|candidateSetHash-or-none. Hash candidate JSON sorted by repoId. Preserve key between wakeups, do not repeatedly notify the same pending decision.

Metrics, each with evidence or UNKNOWN: CTO/outside-gate/manual-transfer counts; started/verified-PR timestamps and waits; first check/repairs/escaped defect; heavy tasks/quota interruption/visible consumption; research decision/product target/observed outcome.

## Spec and TDD evidence

Spec version/hash, acceptance and scenario IDs, role/task references, applicable product instruction paths and SHA256, test manifest (membership and contents), RED/baseline artifacts and exact candidate GREEN evidence:

Record the QA manifest path and independently observed `testSurfaceSha256` before implementation. Reuse the saved hash at delivery. Route a mismatch back to QA. [Freeze and verify the test surface](../verification/delivery.md#qa-test-yüzeyini-dondur).

Record the observed attempt order, the verified ledger receipt (`count` and `sha256`) and latest result for each required check. Before pausing or resuming, compare the ledger with the last observed checkpoint. Keep incomplete attempts or a conflicting receipt as an explicit blocker. Link local output and candidate-bound CI/manual observations.

Spec and Coding decisions, report paths/SHA256 and exact candidate set:

Record `reviewReports.spec` and `reviewReports.coding` independently on receipt, each with its report `path` and raw `sha256`. Supply these references to the [delivery CLI](../verification/delivery.md#teslim-kanıtını-doğrula). Verify the report source and refresh affected decisions when the candidate, spec, or QA freeze changes.

## Retrospective, on operator request

1. Read the installed Matt Pocock `retro` skill and `writing-for-agents` guide when available. Start with the selected session's checkpoint, actual tool and test output, diff and reviews. Use the current session when none is named. Read only the session excerpts needed to establish each observation.
2. Scan for navigation gaps, automated checks, review or coding standards, misplaced `AGENTS.md` guidance, expensive tools, no-op instructions and missing information access. Inspect the project's actual checks and their wiring first. Propose a deterministic regression for mechanical failures. Route judgement calls to the reviewer and put navigation pointers in `AGENTS.md` when they resolve a real discovery gap.
3. Rank candidates by the observed consequence. For each cause, give the Issue/version/step, candidate SHA when observed, evidence link, smallest environmental improvement and a replay or check that proves it. Reuse an existing candidate for that cause. Record `UNKNOWN` for missing evidence. Return the proposal in the conversation and apply the existing approval path for durable changes.
