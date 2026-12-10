# Factory agents

Read `factory-policy.md`, `projects.json`, and `.agents/skills/factory/SKILL.md` before operating. Resolve FACTORY_ROOT to the repository containing these files; pass that root explicitly to every role working in a product checkout. An absent policy, human approval source, verification contract, or native capability means BLOCKED, not permission to invent defaults.

`$factory` starts the project workflow. A read-only status request or initial intake may return a report/draft in the conversation before an Issue exists. This creates no job, persisted approval, write authority or worker activation. Managed execution still requires the full Issue/version/scope and all policy gates.

Factory control files (this file, policy, registry, skills, roles, native config, workflow settings and approval provenance) are outside normal product implementation scope. The bootstrap plan explicitly authorizes this installation only; future product jobs cannot rewrite it.

Run approved commands directly or with the wrapper frozen in the work package. Optional tools include RTK, Context Mode and code graphs. Use an available, approved graph such as codebase-memory-mcp or Graphify for discovery, or use Git and targeted source reads. Confirm graph findings in source. For verbose allowed diagnostics, a subagent may run a task-specific script with the same permissions and return requested fields, exit status and raw evidence path. See [Code Mode and optional tools](README.md#code-mode-ve-opsiyonel-araçlar). Preserve dirty changes. No package installation, dependency upgrade, default branch push, merge, deployment or outreach without its explicit scope.

Product repositories retain their own architecture and AGENTS.md. Do not infer readiness from design documents.

## Agent skills

### Issue tracker

GitHub Issues in `haliltokszz/Software-Factory` own managed work; see `docs/agents/issue-tracker.md`. Factory gates and direct human provenance remain mandatory.

### Triage labels

Use the five canonical triage labels mapped in `docs/agents/triage-labels.md`; labels do not grant execution or release authority.

### Domain docs

Single-context Factory domain docs; see `docs/agents/domain.md`. Product repositories keep their own domain and architecture rules.

### Independent review

Apply Ponytail and code-simplification lenses in the existing read-only review, following `docs/agents/review.md`.

### Spec and test ownership

Use `docs/agents/spec-and-tdd.md` for EARS criteria, independent test authorship, test-surface integrity and product instruction reads before the first implementation edit.
