---
description: Review the current branch against main and the rule file, with a refutation pass
---
Review the changes on this branch against `main` (`git diff main...HEAD`), the ticket in
`tickets/` it names, and `CLAUDE.md`. Do not edit any file.

1. **Collect candidate findings** in these areas, in order:
   - Tenancy: tenant only from `tenantOf(req)`; `can(...)` before any read; reads only via
     `forTenant`; cross-tenant objects return 404; new routes in `src/routes/registry.ts`.
   - Ticket: every acceptance criterion has a test; nothing in the out-of-scope list changed.
   - Data: no personal data in logs; response returns only the fields the ticket allows.
   - Correctness: route ordering, input validation, edge cases (case, whitespace, missing params).
   - Rule-file guards: under 260 lines, no edited acceptance test, PR body lists out-of-scope.
2. **Refute each finding.** For every candidate, argue against it as a sceptical second
   reviewer: read the code path and tests, and try to show it is not a real problem.
   Keep only findings that survive. Note the ones you dropped and why, in one line each.
3. **Report** as a table: severity (blocker / should fix / nit), file:line, finding, evidence.
   End with one line: "Ready for human review" or "Changes needed".

You never approve, merge or push. A person decides.
