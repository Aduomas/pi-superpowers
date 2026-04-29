---
name: pragmatic-planning
description: Use before implementing multi-step work. Produces a concise implementation plan with broad feature slices, verification strategy, profile constraints, and PR-description notes.
---

# Pragmatic Planning

Use this before writing code for work that touches multiple files, APIs, data flow, or product behavior.

## Output

Produce a plan that contains:

1. **Goal** — the user outcome or maintenance outcome.
2. **Context** — relevant existing files, APIs, profiles, and constraints.
3. **Approach** — the chosen implementation shape and why.
4. **Alternatives considered** — only real alternatives, with why they were not chosen.
5. **Feature slices** — broad tasks that can be implemented with enough context. Avoid one task per tiny function.
6. **Testing strategy** — meaningful tests to add/update, and checks that are enough when no new tests are warranted.
7. **Review focus** — what strict review should inspect.
8. **PR description notes** — early notes for what/how/why/why-this-way.

## Task granularity

A good task is a coherent feature slice:

- it has a clear outcome;
- it includes all files the implementer needs to reason about together;
- it can be verified independently;
- it fits in one subagent context without hiding important details.

Bad tasks are mechanical shards like "update type", "update mapper", "fix import" when those edits only make sense together.

## Testing plan

Classify each slice:

- **Needs tests** — behavior, permissions, parsing, schemas, side effects, persistence, queue/cache semantics, error handling, or non-trivial mapping.
- **Existing tests enough** — changed behavior is already covered; run before and after.
- **Verification only** — copy/config/trivial pass-through/rename where a new test would not catch a meaningful regression.

Be explicit about why.
