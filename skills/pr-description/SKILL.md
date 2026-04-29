---
name: pr-description
description: Use before opening a pull request or handing off completed work. Produces human-readable PR descriptions explaining what, how, why, why this approach, tests, and risks.
---

# PR Description

Use this after implementation and review, before creating or updating a PR.

## Goal

The PR description should help a reviewer understand the work quickly and help a future maintainer understand the decision later. It should not be a generic summary or a copied commit list.

## Gather evidence

Inspect the actual diff and verification:

- base branch and head branch;
- changed files and important modules;
- commits if they are meaningful;
- tests/checks that were run;
- plan/design notes if available;
- review findings and how they were resolved.

If using a subagent, call `pragmatic_subagent` with `agent: "pr-writer"` and the active profile.

## Required PR body

Use these sections:

## What changed

Describe the concrete behavior, API, data, UI, or maintenance changes.

## How it was implemented

Explain the implementation mechanics: important files, data flow, schemas, service boundaries, migrations, queues, client calls, or other relevant details.

## Why it was needed

Explain the bug, product need, operational issue, codebase problem, or developer-experience reason behind the work.

## Why this approach

Explain why this implementation was chosen over obvious alternatives. Include constraints, tradeoffs, compatibility concerns, or reasons not to overbuild.

## Testing and verification

List exactly what was run and what it proved. If something important was not run, say so clearly.

## Risks

Name risks, rollout concerns, reviewer focus areas, or follow-up work.

## Quality bar

A good PR description is specific enough that a reviewer can start reviewing without asking "what is this actually doing?" and a maintainer can revisit the PR months later and understand the decision.
