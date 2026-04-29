import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readText(relativePath: string): string {
  return readFileSync(path.join(rootDir, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return existsSync(path.join(rootDir, relativePath));
}

function parseFrontmatter(markdown: string): Record<string, string> {
  if (!markdown.startsWith("---\n")) {
    return {};
  }

  const end = markdown.indexOf("\n---", 4);
  if (end === -1) {
    return {};
  }

  const lines = markdown.slice(4, end).split(/\r?\n/);
  const entries: Array<[string, string]> = [];

  for (const line of lines) {
    const separator = line.indexOf(":");
    if (separator === -1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    const value = line
      .slice(separator + 1)
      .trim()
      .replace(/^['\"]|['\"]$/g, "");
    entries.push([key, value]);
  }

  return Object.fromEntries(entries);
}

describe("pi package contract", () => {
  it("declares loadable Pi resources that exist on disk", () => {
    const manifest = JSON.parse(readText("package.json")) as {
      pi?: { extensions?: string[]; skills?: string[] };
    };

    expect(manifest.pi?.extensions).toEqual(["./extensions/pragmatic-subagent.ts"]);
    expect(manifest.pi?.skills).toEqual(["./skills"]);

    for (const extensionPath of manifest.pi?.extensions ?? []) {
      expect(exists(extensionPath)).toBe(true);
    }

    for (const skillPath of manifest.pi?.skills ?? []) {
      expect(exists(skillPath)).toBe(true);
    }
  });

  it("ships valid Agent Skills metadata", () => {
    const skillsDir = path.join(rootDir, "skills");
    const skillNames = readdirSync(skillsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    expect(skillNames).toEqual([
      "meaningful-testing",
      "pr-description",
      "pragmatic-implementation",
      "pragmatic-planning",
      "pragmatic-superpowers",
      "strict-code-review",
    ]);

    for (const skillName of skillNames) {
      const skillMarkdown = readText(`skills/${skillName}/SKILL.md`);
      const frontmatter = parseFrontmatter(skillMarkdown);

      expect(frontmatter.name).toBe(skillName);
      expect(frontmatter.description?.length).toBeGreaterThan(40);
      expect(frontmatter.description?.length).toBeLessThanOrEqual(1024);
    }
  });

  it("ships broad, non-granular subagent profiles", () => {
    const expectedAgents = ["implementer", "pr-writer", "strict-reviewer", "test-reviewer"];

    for (const agentName of expectedAgents) {
      const markdown = readText(`agents/${agentName}.md`);
      const frontmatter = parseFrontmatter(markdown);

      expect(frontmatter.name).toBe(agentName);
      expect(frontmatter.description?.length).toBeGreaterThan(40);
      expect(frontmatter.tools).toMatch(/read/);
      expect(markdown).toContain("## Operating mode");
      expect(markdown).toContain("## Output contract");
    }

    expect(readText("agents/implementer.md")).toContain("coherent feature slice");
    expect(readText("agents/strict-reviewer.md")).toContain("modern TypeScript");
    expect(readText("agents/test-reviewer.md")).toContain("regression");
    expect(readText("agents/pr-writer.md")).toContain("why it was done the way it was done");
  });

  it("keeps PR description guidance genuinely useful to humans", () => {
    const skill = readText("skills/pr-description/SKILL.md");
    const writer = readText("agents/pr-writer.md");
    const combined = `${skill}\n${writer}`;

    for (const phrase of [
      "What changed",
      "How it was implemented",
      "Why it was needed",
      "Why this approach",
      "Testing and verification",
      "Risks",
    ]) {
      expect(combined).toContain(phrase);
    }
  });

  it("includes the Fieldy profile conventions that make reviews strict", () => {
    const profile = readText("profiles/fieldy.md");

    for (const phrase of [
      "Thin routers",
      "route → input → output → handler",
      "Options-object parameters",
      "Drizzle is the fluent builder",
      "columns:",
      ".returning({ id })",
      "No repositories",
      "No `any`",
      "no `console.log`",
      "Zod",
      "oRPC",
      "React Query",
    ]) {
      expect(profile).toContain(phrase);
    }
  });
});
