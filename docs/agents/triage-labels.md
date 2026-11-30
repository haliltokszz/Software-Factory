# Triage labels

| Canonical role | GitHub label | Meaning |
|---|---|---|
| needs-triage | needs-triage | Maintainer evaluation pending |
| needs-info | needs-info | Required information missing |
| ready-for-agent | ready-for-agent | Brief specified; Factory execution gates still apply |
| ready-for-human | ready-for-human | Human judgment or implementation required |
| wontfix | wontfix | Will not be actioned |

Keep exactly one triage state when triaging; conflicting triage states require a human decision. Preserve unrelated labels. Factory lifecycle remains the single factory:stage:* label under factory-policy.md; triage labels never replace lifecycle, WIP, approval or ownership checks. Only an explicitly requested outcome may close/relabel a ticket.
