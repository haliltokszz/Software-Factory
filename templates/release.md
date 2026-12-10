# CTO 3 — Release candidate

Issue / package version / exact environment:
Use the frozen scope hash and human-message reference from the separate Issue approval record; do not write computed hashes or later decisions into their own frozen source bytes.
Candidate set: every repoId, immutable SHA, artifactId (null means no verified artifact).
Local checks: real argv/cwd, exit, before/after SHA, clean status, timestamps, output path and SHA256 verified from disk.
CI: provider run/check URL, candidate SHA, real conclusion; absence is explicit. Manual: steps/results/artifact reference.
Independent review: separate Spec and Coding decisions, each with report path and verified SHA256, frozen scope/test and product instruction digests, acceptance IDs, exact candidate set, findings and disposition. Both decisions pass before CTO 3.
PR: link to the candidate PR and the reviewed [PR evidence](pull-request.md), including applicable UI screenshots.
Changes / residual risks / deploy trigger / rollback / smoke check and failure response:
Human decision: direct message bound to complete candidate set and environment. Any candidate change invalidates decision. Final merge/main push/deploy belongs to human; no automatic release.
Post-release: target metric, actual observation or UNKNOWN, next experiment. Merged PR alone does not establish product success.
