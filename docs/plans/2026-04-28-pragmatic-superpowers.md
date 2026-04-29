# Pragmatic Superpowers Pi Package Implementation Plan

> **Goal:** Build a standalone, globally reusable Pi package inspired by `obra/superpowers`, tuned for pragmatic testing, coarse-grained subagents, strict modern TypeScript review, and genuinely useful PR descriptions.

**Architecture:** The package is mostly skills, agent prompts, and reusable profiles. A small TypeScript extension registers a `pragmatic_subagent` tool that can dispatch broad implementation/review/PR-writing agents in isolated `pi -p` subprocesses without loading noisy workflow extensions. Tests validate package structure, skill metadata, agent prompt contracts, and prompt-building helpers.

**Package name:** `pi-pragmatic-superpowers` while the local directory remains `/Users/adomas/Projects/pi-superpowers`.

---

## File layout

- `package.json` — Pi manifest, scripts, peer/dev dependencies.
- `tsconfig.json` — strict ESM TypeScript config.
- `README.md` — install/use guidance and philosophy.
- `extensions/pragmatic-subagent.ts` — subagent dispatch extension.
- `agents/*.md` — broad role prompts: implementer, strict reviewer, test reviewer, PR writer.
- `profiles/default.md` — generic quality profile.
- `profiles/fieldy.md` — Fieldy-specific conventions.
- `skills/*/SKILL.md` — reusable methodology skills.
- `tests/*.test.ts` — meaningful package contract and helper tests.

## Tasks

1. Write package validation tests first.
   - Tests should fail while package files are missing.
   - Validate manifest resources exist, skills have valid frontmatter, agents declare name/tools, and Fieldy/PR guidance includes required content.
2. Add package scaffold.
   - Create `package.json`, `tsconfig.json`, `.gitignore`, and README.
3. Implement `pragmatic_subagent` extension.
   - Export helper functions for unit tests.
   - Parse simple markdown frontmatter.
   - Build a bounded system prompt from agent prompt + optional profile + task context.
   - Spawn `pi -p --no-extensions --no-skills --tools <agent tools>` for single or parallel tasks.
4. Add broad agent prompts.
   - Implementer owns coherent feature slices and asks for missing context.
   - Strict reviewer audits modern TypeScript, Zod, oRPC, React Query, data access, and maintainability.
   - Test reviewer evaluates whether tests are useful and regression-catching.
   - PR writer produces human-readable descriptions: what/how/why/why-this-way/testing/risks.
5. Add reusable skills and Fieldy profile.
   - Skills describe pragmatic planning, implementation, meaningful testing, strict review, and PR writing.
   - Fieldy profile captures the repo-specific rules provided by the user.
6. Verify.
   - Install dependencies.
   - Run tests and typecheck.
   - Initialize git repo if needed and leave a clean, reviewable scaffold.
