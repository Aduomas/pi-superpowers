---
name: meaningful-testing
description: Use when deciding whether to add or update tests. Focuses on tests that catch real regressions rather than generic assertions or mock-call theater.
---

# Meaningful Testing

Use this before adding tests and before deciding tests are unnecessary.

## Standard

A test is worth writing when it would catch a failure that a future maintainer might plausibly introduce.

Good tests protect:

- authorization and permission boundaries;
- parsing, validation, and schema behavior;
- API contracts and DTO mapping;
- database filtering, ordering, limiting, aggregation, and mutation outcomes;
- queue/cache/webhook side effects and ordering;
- date/time, idempotency, retry, or concurrency behavior;
- important user-visible behavior;
- bug fixes that need a regression harness.

Low-value tests usually include:

- asserting that a trivial wrapper returns its input;
- checking that a mock was called when no behavior is verified;
- testing framework/library behavior;
- snapshotting incidental UI or formatting without a stability reason;
- adding tests only to satisfy a test-count expectation.

## Decision process

1. Identify the behavior at risk.
2. Ask what future change could break it.
3. Check whether existing tests already fail for that breakage.
4. If not, add the smallest test at the most stable boundary.
5. If a new test is not warranted, state why and run relevant existing checks.

## Output

When explaining test scope, include:

- behavior protected;
- test boundary chosen;
- why it is valuable;
- commands run;
- if no test was added, why a test would be low-value.
