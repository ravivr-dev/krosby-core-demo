# KROSBY core (demo slice)

Tenant-scoped API for KROSBY suites and white-label brands, built with Claude Code under
the rules in `CLAUDE.md`.

```bash
npm ci
npm run check     # typecheck, tests, rule-file guards
npm run dev       # http://localhost:3000
```

- Rules for people and agents: `CLAUDE.md` (also `AGENTS.md`)
- Tenancy: `docs/tenancy.md`
- Tickets: `tickets/`
- Review workflow: `/review-pr` in Claude Code (`.claude/commands/review-pr.md`)
