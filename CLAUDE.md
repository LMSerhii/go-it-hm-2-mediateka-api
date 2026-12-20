# mediateka-api

REST API for a private media list.

## Docs

- `PRD.md`: business rules, planned features and open product questions. Read it before you add or change an endpoint, a validation rule, the completion rule or the Prisma schema, and when you review such a change. Update it when the user settles an open question or changes a rule.
- `ROADMAP.md`: tasks in priority order. Read it when you choose or start the next task.
- `specs/`: one spec per feature. Read the feature's spec before you implement it. Update the spec if the implementation has to differ from it, and tell the user.
- `docs/openapi.yaml`: the API description for client developers. Update it in the same change whenever an endpoint, a parameter, a request body or a response changes. The test compares only the list of endpoints: check the fields, rules and message texts yourself.

## Architecture

router → controller → service → repository.

- Controller: HTTP only. It reads the parsed input, calls a service and sends the response.
- Service: business rules only. It reaches the database only through a repository.
- Repository: Prisma queries only, no rules.

Services that still call Prisma directly: move the query into a repository when you change that service.

## Reuse

Extend these before you write something new:

- `applyCompletionRule` computes `status`, `rating` and `completedAt`. Every write from the API goes through it.
- `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` and `titleSchema` are the only definitions of these values.
- `mediaSelect` is the set of media fields the API returns.

## Errors

Throw errors and let the error handler format them:

- A rule broken by one field: a `ZodError` with that field in `path`, as in `completion-rule.ts`. The response is a 400 with `errors.<field>`.
- Any other client error: `createError(status, message)` from `http-errors`. A 400 is reported under `errors.body`.

## Checks

Run all three after a change:

```sh
npm run typecheck
npm run lint
npm run format:check
```

## Conventions

- Keep existing response fields: clients depend on their names. Adding a field is fine.
- Cover each new feature with a test beside the source (`*.test.ts`).
- Write error messages and docs in English.
- Change the Prisma schema only through a new migration. Ask the user before you do, and before you add a dependency.

## Pitfalls

- **Parsed query and params** are in `res.locals.query` and `res.locals.params`. `req.query` and `req.params` stay raw strings. Only `req.body` is replaced with the parsed value.
- **List parameters are passed by name** through every layer. A new one must be added to `listMediaQuerySchema` and to each layer down to the query, or it is silently dropped.
- **`rating: null`**: `applyCompletionRule` uses `changes.rating ?? current.rating`, so a `null` that passes the schema would keep the old rating. Tell `undefined` from `null` when you implement rating removal.
- **Sorting by rating**: SQLite treats `NULL` as the smallest value, so unrated items come first in ascending order unless the query says otherwise.
- **Ownership**: include `userId` in every media `where`. Another user's item must look missing (404).
- **The database does not enforce** the 1-5 range or the link between rating and status. `prisma/seed.ts` also writes directly, without `applyCompletionRule`, so update it when a rule changes.
- **`npm run db:reset`** deletes all data in `dev.db`. Ask the user first.
- **The test suite** deletes `test.db`, then migrates it again at every start. Run one test process at a time.
- **`.env`** is secret: do not read it. The variable names are in `.env.example`.
