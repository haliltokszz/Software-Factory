---
name: factory-agent-delegation
description: Use when the operator asks for a Factory model route, provider availability check plan, or quota-aware handoff.
disable-model-invocation: true
---

# Plan a Factory provider route

Read `factory-policy.md` and `docs/research/2026-12-10-factory-provider-routing.md` from `FACTORY_ROOT`. Return a proposed route for the operator. A route grants no permission to launch a provider, transfer project data, or activate managed writes.

1. Record the role, permitted repository and paths, acceptance IDs, required skills and tools, risk, and native permission requirements. For an existing job, carry the same Issue, package version, approved scope hash, candidate SHA, and applicable QA freeze. Initial planning may use a sanitized, throwaway fixture.
2. For each authorized provider, record the installed version, account entitlement, skill and permission observations, and timestamped quota status. Use `available`, `exhausted`, `unknown`, or `ineligible`. Record a reset time only when observed. Keep subscription and API billing separate.
3. Choose the cheapest eligible model for the role. Keep spec, QA, implementation, and review as distinct contexts. Spec and Coding review remain independent of implementation. Prefer the existing Codex workflow for managed work. For a first Antigravity trial, propose a human-started read-only task with generated inputs. Include Claude Code only after its entitlement and CLI are confirmed.
4. Recommend a different authorized provider only after an observed quota stop or a planned operator handoff. Verify that the previous attempt stopped, its worktree and evidence are intact, and the replacement meets the same role, skills, permissions, and data-sharing requirements. Apply the existing persisted retry budget. Auth, billing, network, permission or product-test failures keep their own diagnosis. Apply neither account rotation within a provider nor silent API billing.

Return `role`, `provider`, `model`, `eligibilityEvidence`, `quotaEvidence`, `reason`, `handoffInputs`, `fallbackCondition`, and `blockerOrOperatorDecision`. For any proposed command, specify the expected observable result and the local raw evidence path. Keep exit status, denial diagnostics and semantic results visible in the summary.
