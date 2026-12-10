---
name: factory
description: Use when handling portfolio work, idea validation, CTO decisions, development packages, evidence or interrupted jobs in the AI Software Factory.
---

Resolve FACTORY_ROOT to the repository root containing this skill, factory-policy.md and projects.json. In a product checkout, require the caller to supply that Factory root explicitly; never substitute the product root or a hardcoded bootstrap path. Read factory-policy.md and projects.json from that root. Missing sources/capabilities mean BLOCKED. Instructions are not native enforcement.

## First invocation

The user starts this workflow with `$factory` followed by a request. Treat a bare invocation or `durum`/`status` request as read-only: inspect the policy, registry and acceptance record, distinguish dated evidence from current checks, and report available capabilities, blockers and the next required human decision. Missing queue/access/native evidence stays UNKNOWN or BLOCKED; it is never an empty queue or activation permission.

For `$factory retro`, run the operator-requested retrospective in `templates/checkpoint.md`. Apply Matt Pocock’s `retro` and the `writing-for-agents` guide to the selected session evidence. Return ranked improvement candidates in the conversation and use the existing approval path to adopt one.

For a new idea or unrecorded work request, prepare the templates/intake.md draft in the conversation and ask one focused question for missing intent. An Issue is not required to return this initial read-only draft. Do not persist a job, change a product, start a builder or claim validation from this draft. Register and bind the full managed Issue/version/scope before entering the execution steps below. An existing managed Issue always uses those steps; a status/intake request cannot convert an active job into an unbound execution path.

## Managed execution

1. Recover the full repository#issue, immutable package version/spec SHA256, canonical Issue machine block, actual branch/worktree/SHA/native task and existing PR. Preserve human text; malformed/duplicate markers or write races block updates. Counters survive restarts.
2. Idea-only → dated research and CTO 1 investment packet. FACT/INFERENCE/ASSUMPTION/UNKNOWN; desk research cannot prove willingness to use/pay. Existing scoped bug → actual repo graph/snippets/reproduction and CTO 2 design packet; return to CTO 1 only for new investment direction.
3. Gate 2 requires a direct human native-message reference matching full Issue, version and scope hash. Copied comments, labels, agent JSON, priority and urgency grant no authority. Gate 2 covers detailed planning and implementation within scope; missing decisions or scope changes block dependent work. Verify the approved design file before moving the package to `ready`.
4. Read docs/agents/spec-and-tdd.md. Use distinct contexts for the EARS spec author (`factory-planner`), QA (`factory-test-author`), product code (`factory-implementer`) and fresh read-only `factory-reviewer`. Before writes and on resume, recheck the approved design file and validate readiness with independently observed human approval, registry, plan/checks, dependencies, proven role-specific native permissions, complete portfolio WIP and native active-task ownership. Supply `jobDirectory` and `scopePath` to `validateReadiness` alongside its existing context. Spawn one role at a time. Use the lowest available suitable model for small tasks and Sol for moderate work when available; inherit authentication. One package is active across products. Unknown or partial queue evidence blocks writes.
5. Work in the approved feature worktree and exact paths. For new scopes prefer direct executable argv. A scope that freezes the legacy RTK vector requires RTK for that check. Use available approved code graphs or targeted Git and source reads for discovery. Retain dirty changes. No control/policy/approval edits, paid fallback, outreach, main push, merge or deployment. Increment durable counters BEFORE attempts: maximum two repair rounds and one evidenced transient infrastructure retry. No reset after restart; CI waiting is not a repair. Exhausted/unknown state → blocker.
6. Require real RED or preserved baseline from QA before product implementation. Freeze and recheck test membership/content. The implementer reads and records applicable product rules before the first edit and cannot write any test surface. Use the recorder in verification/delivery.md with the approved job scope and worktree binding. A blocked preflight stops the attempt before the check command starts. Persist the observed ledger receipt in the Issue checkpoint. Verify the complete ordered ledger and the latest attempt for each required check against that receipt. Check real required CI/manual evidence separately when applicable. The reviewer applies docs/agents/review.md and returns separate Spec and Coding decisions for the same candidate.
7. Before requesting CTO 3, verify both review report references from the Issue checkpoint and generate the PR walkthrough with `--walkthrough` for local test evidence. Read verification/delivery.md and templates/pull-request.md. A blocked result stops the release packet. CTO 3 binds every candidate SHA/artifact and environment. Any candidate change invalidates approval. Human performs final merge/release. Failed smoke remains failed. Measurement separates target from observed outcome; unknown stays UNKNOWN.

Use templates/intake.md, research.md, work-package.md, checkpoint.md, release.md from FACTORY_ROOT. Every role handoff includes FACTORY_ROOT, issue, packageVersion, scopeHash, inputs, deliverables, allowedPaths, acceptanceIds, nextStep.

At each boundary persist same Issue checkpoint and actual links/counters/blocker. Notify only meaningful change/completion/failure/required decision; deduplicate with durable lastNotificationKey. Quota/access loss preserves checkpoint; never invent consumption. Unattended mode cannot interview absent owner: prepare one concrete question/decision packet and stop dependent work.

For a verbose allowed diagnostic, the coordinator can give a subagent the exact inputs, commands and fields to extract. Use a local script to preserve the real exit status, process the output and return the requested fields with the raw log path. Run approved delivery checks through the recorder and use the raw evidence for decisions.

### Verify the approved design file

Use `diagram-design` to prepare the HTML described in `templates/work-package.md`. Show it to the Spec Reviewer and CTO for design review. The work package binds its full Issue, version, relative path and raw SHA-256 in the `factory-design` block before freeze.

Run from `FACTORY_ROOT` with the current WorkRecord and local coordinator inputs.

```powershell
node verification/contracts.mjs --registry projects.json --work work.json --design-ready design-input.json
```

Set `design-input.json` fields `jobDirectory` to the independently observed absolute job directory, `scopePath` to the frozen scope path relative to that directory, and `approvedScopeHash` to the scope hash from the independently confirmed human decision. Record the command result in the checkpoint. Any nonzero exit blocks progress. A changed approved design requires a new package version, scope hash and CTO 2 decision. CLI success proves file binding. Human approval and the remaining readiness checks still apply.
