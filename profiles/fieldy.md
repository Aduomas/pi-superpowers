# Fieldy Profile

Use this profile for the Fieldy monorepo.

Fieldy is a personal AI assistant platform. The core product purpose is to structure everything that happens so information is easy to retrieve.

## Universal rules

- No `any`; use `unknown` or explicit types.
- No `console.log`; no `console.log` anywhere. Use the shared structured logger from `@fieldy/shared/lib/logging` where backend logging is needed.
- Prefer named exports. Default exports only when the framework requires them.
- Infer types from Zod schemas, Drizzle tables, `drizzle-zod`, or router types. Do not hand-write duplicate types.
- Env vars go through `@t3-oss/env-core` with Zod, never raw `process.env`.
- JSONB columns must be parsed with `safeParse` when read back; do not use manual `as` casts.

## File layout

No unnecessary folders. Use kebab-case filenames.

- Routers: `server/api/src/routers/<domain>-router.ts` — one file per domain.
- Services: `server/api/src/services/<domain>-service.ts` for API-only logic.
- Shared services: `server/shared/src/services/` only when both API and workers import the service.
- Do not put duplicate filenames in API and shared. Disambiguate in the name, e.g. `agentic-admin-service.ts` vs `agentic-service.ts`.
- DTO schemas and mappers live with the service that uses them.
- Promote DTO validators to `server/shared/src/validators/db-validators.ts` only when a second consumer appears.

## Thin routers

Thin routers only wire route, input, output, auth/context, and service calls. No DB calls, no inline mappers, no business logic.

Procedure order is always:

```ts
route → input → output → handler
```

Example:

```ts
listTasks: superAdminBase
  .route({ path: "/tasks", method: "GET" })
  .output(z.object({ items: z.array(taskOutputSchema) }))
  .handler(({ context }) => listAdminTasks({ userId: context.user.uid })),
```

Router handlers call services as:

```ts
fn({ userId: context.user.uid, ...input })
```

## Service functions

Options-object parameters are required. Use options-object parameters destructured at the signature, always, even for one-param functions:

```ts
export async function getThing({ userId, id }: { userId: string; id: string }) {
  // ...
}
```

Service functions own API-only logic. Shared service functions belong in `server/shared` only when workers and API both need them.

## oRPC, Zod, and React Query

- oRPC routers should expose typed inputs/outputs with Zod.
- Keep router handlers thin and infer client/server types from router schemas.
- Do not use manual `fetch()` in clients when the oRPC client is available.
- Use React Query through the project's oRPC query/mutation hooks and configured query keys.
- Zod schemas should be the source of truth for DTO validation and output shape.

## Drizzle and data fetching

Drizzle is the fluent builder. No repositories, no active records, no `Repository.where(...)`, no `AdminThing.find(...)` wrappers.

- Filters, ordering, and limits go in SQL via `where`, `orderBy`, and `limit`.
- Do not fetch broadly and then use JavaScript `.filter()` or `.slice()` for database concerns.
- Use `columns: { ... }` to restrict SELECTs to the DTO shape.
- Do not fetch JSONB or long text columns that the endpoint will not return.
- For aggregations, use SQL `extras`, for example `sql<number>\`(SELECT COUNT(*)::int FROM ...)\`.as("foo")`.
- Do not use `with: { children: { columns: { id: true } } }` just to call `.length` in JavaScript.
- Native `.map()` after the await is fine for DTO shaping and date stringification:

```ts
return { items: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })) };
```

## Inserts, updates, deletes, and side effects

- Use `.returning({ id })` instead of find-first-then-mutate.
- `.returning({ id })` gives a single round trip and detects zero-row outcomes.
- For tables with `.$defaultFn(() => nanoid())` on the primary key, omit `id` in `.values()`.
- Add missing JS-side defaults to schemas when needed; no migration is required for that default.
- Order DB writes before queue/cache side effects so partial failure leaves the safer state, e.g. delete row, then remove the job.

## No FP overengineering

- No `fp-ts`.
- No `pipe()`.
- No `lodash/fp`.
- No currying.
- No `Either` or `Option` wrappers.
- Use TypeScript unions, early returns, native arrays, and `async`/`await`.
- No repositories or active records; Drizzle is enough abstraction.

## Testing expectations

Write useful tests for Fieldy behavior that can regress:

- permissions and user scoping;
- Zod input/output validation;
- DTO mappers with non-trivial transformations;
- Drizzle filters/order/limits/aggregations;
- queue/cache/webhook side-effect ordering;
- JSONB parsing and fallback behavior;
- React Query hooks when caching/invalidation behavior matters.

Do not add tests only to prove a trivial pass-through, a mock call, or JavaScript arithmetic.

## PR description expectations

Fieldy PR descriptions should be genuinely useful. They should explain:

- What changed.
- How it was implemented.
- Why it was needed.
- Why this approach was chosen.
- Testing and verification.
- Risks or reviewer focus areas.
