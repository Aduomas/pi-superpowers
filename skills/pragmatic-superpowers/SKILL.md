---
name: pragmatic-superpowers
description: Use when starting substantial software work with this package. Selects pragmatic planning, meaningful testing, broad subagents, strict review, and PR description flow without ceremony.
---

# Pragmatic Superpowers

Use this skill as the entrypoint for non-trivial development work.

## Principles

- Understand the user's goal before writing code.
- Plan enough to avoid wandering, but do not turn planning into theater.
- Use broad subagents for coherent feature slices and full-diff reviews.
- Write meaningful tests when they protect behavior future edits might break.
- Review strictly against the actual diff and project profile.
- End with a useful PR description, not a vague changelog.

## Workflow

1. Clarify the goal, constraints, and success criteria.
2. If the work is more than a small edit, use `/skill:pragmatic-planning`.
3. During implementation, use `/skill:meaningful-testing` before deciding test scope.
4. For delegated work, call `pragmatic_subagent` with a broad task and enough context. Prefer one subagent per feature slice, not one per file.
5. Before merge or PR, use `/skill:strict-code-review` and `/skill:pr-description`.

## Profiles

If a project profile applies, name it explicitly in subagent calls. For Fieldy work, use `profile: "fieldy"`.

If no profile applies, use `profile: "default"`.

## Stop signs

Pause and ask the user before proceeding when:

- the goal is unclear;
- the task would require broad architecture changes;
- verification is impossible in the current environment;
- the requested implementation conflicts with the active project profile;
- a subagent reports `NEEDS_CONTEXT` or `BLOCKED`.
