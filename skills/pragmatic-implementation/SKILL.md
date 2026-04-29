---
name: pragmatic-implementation
description: Use when executing a plan with this package. Delegates broad feature slices to pragmatic_subagent and coordinates meaningful testing plus strict review loops.
---

# Pragmatic Implementation

Use this to execute a plan without losing context or over-splitting work.

## Process

1. Read the plan and active project profile.
2. Group work into coherent feature slices if the plan is too granular.
3. For each slice, dispatch `pragmatic_subagent` with `agent: "implementer"` and enough context:
   - goal;
   - relevant plan excerpt;
   - profile name;
   - files likely involved;
   - testing/verification expectations;
   - constraints and known risks.
4. If the implementer reports `NEEDS_CONTEXT`, provide missing context and re-dispatch. Do not ask it to guess.
5. Run or inspect verification.
6. Dispatch `strict-reviewer` for implementation quality.
7. Dispatch `test-reviewer` when test scope is non-obvious or the change touches important behavior.
8. Fix important findings before moving to the next slice.

## Subagent distribution

Prefer fewer, stronger tasks:

- one subagent for a router + service + mapper change that must be reasoned about together;
- one reviewer for the full diff of a slice;
- one test reviewer for the behavior affected by a slice.

Avoid:

- one subagent per file when the files form one behavior;
- parallel implementers editing the same area;
- review prompts that only include a summary instead of the actual diff/base/head/files.

## Completion

Before calling the work done:

- all Critical and Important review findings are fixed or explicitly rejected with technical reasoning;
- meaningful tests or verification have been run;
- the final diff matches the project profile;
- `/skill:pr-description` has enough information to write a useful PR body.
