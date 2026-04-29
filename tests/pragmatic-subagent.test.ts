import { describe, expect, it } from "vitest";
import {
  buildSubagentPrompt,
  normalizeToolList,
  parsePromptDocument,
  summarizeTaskResult,
  type AgentConfig,
} from "../extensions/pragmatic-subagent.js";

describe("pragmatic subagent helpers", () => {
  it("parses prompt frontmatter without hiding the markdown body", () => {
    const document = parsePromptDocument(`---
name: strict-reviewer
description: Reviews code strictly
tools: read, grep, find, ls, bash
---
# Strict Reviewer

Review the code.`);

    expect(document.frontmatter).toEqual({
      name: "strict-reviewer",
      description: "Reviews code strictly",
      tools: "read, grep, find, ls, bash",
    });
    expect(document.body).toContain("# Strict Reviewer");
  });

  it("normalizes tool lists for pi --tools", () => {
    expect(normalizeToolList(" read, grep, read, bash ")).toEqual(["read", "grep", "bash"]);
    expect(normalizeToolList(undefined)).toEqual(["read", "grep", "find", "ls", "bash"]);
  });

  it("builds bounded prompts from agent, profile, and task context", () => {
    const agent: AgentConfig = {
      name: "pr-writer",
      description: "Writes useful PR descriptions",
      tools: ["read", "bash"],
      prompt: "# PR Writer\nExplain the work.",
      sourcePath: "/tmp/agents/pr-writer.md",
    };

    const prompt = buildSubagentPrompt({
      agent,
      task: "Write a PR description for the current diff.",
      profileName: "fieldy",
      profileText: "# Fieldy Profile\nUse oRPC and React Query conventions.",
      context: "Base branch: main",
    });

    expect(prompt).toContain("# PR Writer");
    expect(prompt).toContain("# Profile: fieldy");
    expect(prompt).toContain("Base branch: main");
    expect(prompt).toContain("Write a PR description for the current diff.");
    expect(prompt).toContain("Do not assume access to the coordinator session history");
  });

  it("summarizes subagent results without pretending failures succeeded", () => {
    expect(
      summarizeTaskResult({
        agent: "strict-reviewer",
        task: "Review diff",
        cwd: "/repo",
        exitCode: 1,
        stdout: "",
        stderr: "boom",
      }),
    ).toContain("failed");

    expect(
      summarizeTaskResult({
        agent: "pr-writer",
        task: "Write PR",
        cwd: "/repo",
        exitCode: 0,
        stdout: "Useful PR body",
        stderr: "",
      }),
    ).toContain("Useful PR body");
  });
});
