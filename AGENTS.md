# Detectify — working conventions

## Commit messages (team rule)

Always write human-readable, meaningful commit messages. A reader should
understand *what changed and why* without opening the diff.

- Use `type(scope): short summary` for the subject line
  (`feat(news): ...`, `fix(nav): ...`, `style(home): ...`).
- Add a body paragraph for anything non-trivial: what changed, why,
  and how it was verified (tests, build, browser).
- Never use lazy or meaningless messages like `update`, `fix`, `wip`,
  `changes`, `asdf` or a bare file name.
- One logical change per commit.

## Code conventions

- TypeScript strict; no `any` unless unavoidable and documented.
- Shared contracts live in `lib/contracts` (Zod). Pure rules in `lib/rules`
  (no database writes). Mongo access only in `lib/server`.
- Colors come from tokens in `app/globals.css` (or a module-scoped palette
  documented in the README) — never raw hex in components.
- Submitted links are never fetched; payment numbers only as HMAC digests;
  guest input is never persisted or logged.
- Respect module ownership (see README "Team & ownership") and never
  overwrite another member's area.

## Verify before you claim

Run `npm run typecheck && npm test` (and `npm run build` when you changed
server code). Only say something passed if you actually ran it.
