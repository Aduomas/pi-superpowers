---
name: strict-code-review
description: Use after implementation slices and before PRs. Runs strict review for modern TypeScript, schemas, APIs, data access, testing value, and project profile compliance.
---

# Strict Code Review

Use this when a task, feature slice, or PR is ready for review.

## Review scope

Review the actual diff and relevant surrounding code. Do not rely on the implementer's summary.

Check:

- correctness and edge cases;
- modern TypeScript type safety;
- schema validation and type inference;
- API/data-fetching conventions from the active profile;
- data access efficiency and mutation safety;
- meaningful tests and verification;
- logging, env, exports, and file layout conventions;
- simplicity and maintainability.

## Using the reviewer

Call `pragmatic_subagent` with:

```json
{
  "agent": "strict-reviewer",
  "profile": "default",
  "task": "Review the diff from <base> to <head>. Include relevant plan/profile context and changed files."
}
```

Use `profile: "fieldy"` for Fieldy work.

## Findings

Treat Critical findings as blockers. Treat Important findings as must-fix unless you can explain why the reviewer is wrong with code or test evidence. Minor findings are optional cleanup.

Do not accept vague findings. A useful finding names the file/symbol, explains the failure mode, and recommends a concrete fix.
