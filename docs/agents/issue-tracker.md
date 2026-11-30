# Issue tracker: GitHub

Issues and specs for this Factory live in GitHub Issues at `haliltokszz/Software-Factory`. Use the existing `gh` CLI through RTK, with the repository explicit. A product checkout must not redirect Factory tickets to its own remote.

- Read: `rtk proxy gh issue view <number> --repo haliltokszz/Software-Factory --json number,title,body,labels,comments`.
- List for discovery: `rtk proxy gh issue list --repo haliltokszz/Software-Factory --state open --limit 100 --json number,title,body,labels`. This bounded list is not complete portfolio WIP evidence. Managed execution requires complete pagination and native ownership observations under factory-policy.md.
- Publish to the issue tracker means create a GitHub Issue here. Use `--body-file` for multiline text and only the explicitly authorized write scope. No paid/alternate tracker fallback on access failure.
- Fetch the relevant ticket means read the full `owner/repository#number`, its current body and required comments, not a copied brief alone.
- Triage metadata is distinct from the canonical Factory machine block. Preserve human text, full Issue identity, version, scope hash and direct human approval provenance. Conflicting labels, malformed records or write races block the relevant update.
- `ready-for-agent` means the brief is specified; it does not satisfy CTO 2, current WIP, native binding or release gates. Triage never starts a worker by itself.

## Pull requests as a triage surface

PRs as a request surface: no.

## Access

Git authentication, gh access and connector access are separate channels. A successful Git push or label operation does not prove Issue/PR writes, branch protection, CI or worker authorization. Preserve actual errors as blockers.
