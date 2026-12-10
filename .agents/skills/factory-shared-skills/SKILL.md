---
name: factory-shared-skills
description: Use when the operator asks to share or verify Factory skills across Codex, Antigravity, and Claude Code.
disable-model-invocation: true
---

# Plan shared Factory skills

Read the skill compatibility section in `docs/research/2026-12-10-factory-provider-routing.md` from `FACTORY_ROOT`. Keep one maintained source per shared skill. Return a compatibility check or migration plan for the operator.

1. For each requested skill, identify the source, version or digest, redistribution permission, references and scripts it needs, and any provider-specific plugins, tools, permissions or hooks. Start with `ui-ux-pro-max`, `impeccable`, the exact Matt Pocock skill requested, Superpowers, and `diagram-design` when the operator asks for the standard set.
2. Use the installed client's documented project discovery directory. Codex and Antigravity can discover portable `SKILL.md` content in `.agents/skills`; Claude Code discovers project skills in `.claude/skills`. Propose a small, explicit Claude projection of any approved portable folders. Preserve their referenced files and pinned source. Load plugin-only capabilities through that provider’s supported mechanism.
3. Verify each provider separately with native discovery and a benign fixture. Check that the skill opens its linked references and that required tools are present. If a hook, script or permission differs, report the observed result for that branch and keep the affected role ineligible. Treat provider-specific frontmatter and hooks as client capabilities.

Return one row per skill and provider with `source`, `version`, `discoveryPath`, `nativeDiscovery`, `requiredCapabilities`, and `status`. Use `verified`, `partial`, `missing`, or `unknown`. Report the smallest reversible preparation step and any operator decision needed. Installation, account login, hook activation and cross-provider project data sharing require the applicable authorization.
