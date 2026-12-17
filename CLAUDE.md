# KROSBY core: rules for Claude Code

Multi-tenant API for KROSBY suites and white-label brands. TypeScript, Express, Vitest.
Commands: `npm run typecheck`, `npm test`, `npm run check` (typecheck + tests + PR guards).

## How to work

1. **Plan first.** For every ticket, show the plan (files, tests, anything outside the
   ticket's scope) and wait for "go" before writing code.
2. **Work from the ticket.** Read `tickets/<ID>.md`. Every acceptance criterion maps to at
   least one test. Respect its out-of-scope list.
3. **Never edit an existing acceptance test** (`tests/acceptance/`). If one blocks you,
   stop and say why. Adding a new test file is fine.
4. **Small pull requests.** Under 260 changed lines (lockfiles excluded), small enough to
   review in 20 minutes. If the change will be bigger, stop and propose a split.
5. **Green before done.** `npm run check` passes locally before you say you are done.
6. **List what you touched outside scope.** The PR description has a
   "Touched outside the ticket's scope" section. Write "Nothing" only if that is true.
7. **Document as you build.** If behaviour changes, update `docs/` in the same commit.

## Tenancy (enforced three times; see docs/tenancy.md)

- The tenant comes from the verified token via `tenantOf(req)`. Never from a query
  parameter, path, header or body.
- Every route calls `can(...)` for the user and action before reading data.
- Read data only through `forTenant(tenantId)`. Never touch the raw tables.
- An object outside the caller's tenant returns **404, never 403**, so existence never leaks.
- Every new route is added to `src/routes/registry.ts` with a probe, so the cross-tenant
  acceptance test covers it.

## Things you must not do

- Do not log personal data (names, emails, phone numbers, guest messages). Ids only.
- Do not return fields the caller does not need (data minimisation, GDPR).
- Do not change `src/auth.ts`, `src/permissions.ts` or CI config unless the ticket says so.
- Do not push, merge, or close tickets. A person does that.
- Do not add dependencies without saying so in the plan.

## Pull request

Write the PR description to `.pr/body.md` using `.github/pull_request_template.md`.
Commit messages: `KRO-<id>: <what changed>`.
