# Default Pragmatic Engineering Profile

Use this profile when no project-specific profile is supplied.

## Engineering defaults

- Prefer simple, explicit TypeScript over clever abstraction.
- Use `unknown` instead of `any`; narrow values at boundaries.
- Infer types from schemas, API contracts, database tables, or validators where practical.
- Keep public boundaries stable and documented through tests or clear code structure.
- Avoid new dependencies unless they remove substantially more complexity than they add.
- Keep files cohesive. Split when a file has multiple responsibilities, not because a framework diagram says so.
- Prefer native arrays, `async`/`await`, early returns, and direct control flow.

## Testing defaults

- Write tests for behavior that future maintainers could realistically break.
- Prefer tests at stable boundaries over tests of implementation details.
- Do not add tests that only assert mocks were called or trivial pass-throughs return their input.
- If no new test is warranted, explain why and run the most relevant existing verification.

## Review defaults

- Review claims against the diff.
- Block unsafe casts, hidden side effects, avoidable data overfetching, unclear error handling, and unverified behavior.
- Keep PR descriptions useful: what changed, how, why, why this approach, testing, and risks.
