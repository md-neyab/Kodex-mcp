# Gemini Handoff

## Objective
Fix the GitHub Git Data API `422 Invalid tree info` bug when initialising the orphan `kodex/sessions` ledger branch, and skip unnecessary GitHub ledger writes on read-only / non-recorded `test_sql_query` calls.

## Changes Made
- `lib/github/branch.ts`: Seeded `ensureLedgerBranch` with a minimal `.kodex/README.md` blob instead of `tree: []` (which GitHub rejects with 422). Kept `parents: []` quarantined inside `ensureLedgerBranch` and `[skip ci]` in the commit message.
- `lib/tools/db-tools.ts`: Only call `persistSession()` when `runStatements()` actually appended entries to `ctx.ledger.entries`, avoiding empty ledger commits on `SELECT` / `record: false` / `rollback: true` calls.
- `tests/ledger-branch.test.ts`: Added unit tests verifying non-empty orphan tree creation, `[skip ci]`, `parents: []`, and no-op behavior when `kodex/sessions` already exists.

## Verification
- Branch: `gemini/fix-orphan-ledger-branch`
- Verified via live Vercel Preview deployment & GitHub PR flow through Kodex MCP itself.

## Next Steps
- Review and merge the PR on GitHub (`ALLOW_MERGE=false` by default).
- After merge, re-test `test_sql_query` with DDL (`record: true`) on live `kodex-mcp` to confirm `kodex/sessions` persists cleanly across cold starts.
