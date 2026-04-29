import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "typebox";

const DEFAULT_REVIEW_TOOLS = ["read", "grep", "find", "ls", "bash"] as const;
const MAX_OUTPUT_CHARS = 120_000;
const DEFAULT_MAX_PARALLEL = 2;
const MAX_PARALLEL = 4;

export interface PromptDocument {
  frontmatter: Record<string, string>;
  body: string;
}

export interface AgentConfig {
  name: string;
  description: string;
  tools: string[];
  prompt: string;
  sourcePath: string;
}

export interface SubagentTaskInput {
  agent: string;
  task: string;
  cwd?: string;
  profile?: string;
  context?: string;
}

export interface SubagentToolInput {
  agent?: string;
  task?: string;
  tasks?: SubagentTaskInput[];
  cwd?: string;
  profile?: string;
  context?: string;
  maxParallel?: number;
}

export interface TaskResult {
  agent: string;
  task: string;
  cwd: string;
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface SubagentDetails {
  results: TaskResult[];
}

interface BuildPromptInput {
  agent: AgentConfig;
  task: string;
  profileName?: string;
  profileText?: string;
  context?: string;
}

interface ResolvedTask {
  input: SubagentTaskInput;
  agent: AgentConfig;
  cwd: string;
  profileName?: string;
  profileText?: string;
}

const TaskInputSchema = Type.Object({
  agent: Type.String({ description: "Bundled agent name: implementer, strict-reviewer, test-reviewer, or pr-writer." }),
  task: Type.String({ description: "Full task instructions. Include enough context for the subagent to work independently." }),
  cwd: Type.Optional(Type.String({ description: "Working directory for this task. Defaults to current Pi cwd." })),
  profile: Type.Optional(Type.String({ description: "Optional bundled profile name, e.g. default or fieldy. Use none to skip." })),
  context: Type.Optional(Type.String({ description: "Extra coordinator-supplied context for this task." })),
});

const SubagentParamsSchema = Type.Object({
  agent: Type.Optional(Type.String({ description: "Agent name for single-task mode." })),
  task: Type.Optional(Type.String({ description: "Task for single-task mode." })),
  tasks: Type.Optional(Type.Array(TaskInputSchema, { description: "Parallel task list. Keep tasks broad and context-rich." })),
  cwd: Type.Optional(Type.String({ description: "Working directory for single-task mode or default for all tasks." })),
  profile: Type.Optional(Type.String({ description: "Bundled profile name applied to tasks unless overridden. Default: default." })),
  context: Type.Optional(Type.String({ description: "Shared context applied to tasks unless overridden." })),
  maxParallel: Type.Optional(Type.Number({ minimum: 1, maximum: MAX_PARALLEL, description: "Parallelism cap. Default: 2, max: 4." })),
});

export function parsePromptDocument(markdown: string): PromptDocument {
  if (!markdown.startsWith("---\n")) {
    return { frontmatter: {}, body: markdown.trim() };
  }

  const end = markdown.indexOf("\n---", 4);
  if (end === -1) {
    return { frontmatter: {}, body: markdown.trim() };
  }

  const frontmatterText = markdown.slice(4, end);
  const body = markdown.slice(end + "\n---".length).trim();
  const entries: Array<[string, string]> = [];

  for (const line of frontmatterText.split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator === -1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    const value = line
      .slice(separator + 1)
      .trim()
      .replace(/^['\"]|['\"]$/g, "");

    if (key.length > 0) {
      entries.push([key, value]);
    }
  }

  return { frontmatter: Object.fromEntries(entries), body };
}

export function normalizeToolList(tools: string | undefined): string[] {
  const source = tools ?? DEFAULT_REVIEW_TOOLS.join(",");
  const unique: string[] = [];

  for (const tool of source.split(",")) {
    const normalized = tool.trim();
    if (normalized.length > 0 && !unique.includes(normalized)) {
      unique.push(normalized);
    }
  }

  return unique.length > 0 ? unique : [...DEFAULT_REVIEW_TOOLS];
}

export function packageRootFromExtensionUrl(extensionUrl: string): string {
  return path.resolve(path.dirname(fileURLToPath(extensionUrl)), "..");
}

export function buildSubagentPrompt(input: BuildPromptInput): string {
  const sections: string[] = [
    "# Pragmatic Subagent Invocation",
    "",
    "You are running as an isolated subagent. Do not assume access to the coordinator session history, hidden reasoning, queued messages, or previous tool results. Use only the instructions below and the files you inspect yourself.",
    "",
    "The coordinator should have given you a broad, coherent feature slice or review target. If the task is under-specified, say exactly what context is missing instead of guessing.",
    "",
    input.agent.prompt.trim(),
  ];

  if (input.profileName && input.profileText) {
    sections.push("", `# Profile: ${input.profileName}`, "", input.profileText.trim());
  }

  if (input.context?.trim()) {
    sections.push("", "# Coordinator Context", "", input.context.trim());
  }

  sections.push(
    "",
    "# Task",
    "",
    input.task.trim(),
    "",
    "# Required Response",
    "",
    "Return a concise but complete result. If you changed code, list files changed and verification run. If you reviewed code, separate Critical, Important, and Minor findings. If you wrote a PR description, provide the final body ready to paste.",
  );

  return `${sections.join("\n").trim()}\n`;
}

export function summarizeTaskResult(result: TaskResult): string {
  const status = result.exitCode === 0 ? "succeeded" : "failed";
  const output = result.stdout.trim() || result.stderr.trim() || "(no output)";

  return [`### ${result.agent} ${status}`, "", `Task: ${result.task}`, "", output].join("\n");
}

function isSafeResourceName(name: string): boolean {
  return /^[a-z0-9][a-z0-9-]*$/.test(name);
}

function readBundledText(packageRoot: string, directory: "agents" | "profiles", name: string): string | undefined {
  if (!isSafeResourceName(name)) {
    return undefined;
  }

  const fullPath = path.join(packageRoot, directory, `${name}.md`);
  if (!existsSync(fullPath)) {
    return undefined;
  }

  return readFileSync(fullPath, "utf8");
}

function loadAgent(packageRoot: string, agentName: string): AgentConfig | undefined {
  const markdown = readBundledText(packageRoot, "agents", agentName);
  if (!markdown) {
    return undefined;
  }

  const document = parsePromptDocument(markdown);
  const name = document.frontmatter.name ?? agentName;
  const description = document.frontmatter.description ?? `Pragmatic subagent: ${name}`;
  const tools = normalizeToolList(document.frontmatter.tools);

  return {
    name,
    description,
    tools,
    prompt: document.body,
    sourcePath: path.join(packageRoot, "agents", `${agentName}.md`),
  };
}

function loadProfile(packageRoot: string, profileName: string | undefined): { name: string; text: string } | undefined {
  const requested = profileName ?? "default";
  if (requested === "none") {
    return undefined;
  }

  const text = readBundledText(packageRoot, "profiles", requested);
  if (!text) {
    return undefined;
  }

  return { name: requested, text };
}

function getTaskInputs(params: SubagentToolInput): SubagentTaskInput[] | string {
  const hasParallelTasks = (params.tasks?.length ?? 0) > 0;
  const hasSingleTask = Boolean(params.agent && params.task);

  if (hasParallelTasks && hasSingleTask) {
    return "Provide either { agent, task } or tasks[], not both.";
  }

  if (hasParallelTasks) {
    return params.tasks ?? [];
  }

  if (hasSingleTask && params.agent && params.task) {
    const task: SubagentTaskInput = {
      agent: params.agent,
      task: params.task,
    };

    if (params.cwd) {
      task.cwd = params.cwd;
    }
    if (params.profile) {
      task.profile = params.profile;
    }
    if (params.context) {
      task.context = params.context;
    }

    return [task];
  }

  return "Provide a single task with { agent, task } or a non-empty tasks[] array.";
}

function resolveTasks(params: SubagentToolInput, ctxCwd: string, packageRoot: string): ResolvedTask[] | string {
  const taskInputs = getTaskInputs(params);
  if (typeof taskInputs === "string") {
    return taskInputs;
  }

  const resolved: ResolvedTask[] = [];

  for (const input of taskInputs) {
    const agent = loadAgent(packageRoot, input.agent);
    if (!agent) {
      return `Unknown pragmatic subagent: ${input.agent}`;
    }

    const profile = loadProfile(packageRoot, input.profile ?? params.profile);
    const cwd = path.resolve(input.cwd ?? params.cwd ?? ctxCwd);
    const task: ResolvedTask = { input, agent, cwd };

    if (profile) {
      task.profileName = profile.name;
      task.profileText = profile.text;
    }

    resolved.push(task);
  }

  return resolved;
}

function appendBounded(current: string, chunk: string): string {
  const next = current + chunk;
  if (next.length <= MAX_OUTPUT_CHARS) {
    return next;
  }

  return `[truncated to last ${MAX_OUTPUT_CHARS} chars]\n${next.slice(-MAX_OUTPUT_CHARS)}`;
}

async function runPiSubprocess(resolvedTask: ResolvedTask, sharedContext: string | undefined, signal: AbortSignal | undefined): Promise<TaskResult> {
  const contextParts = [sharedContext, resolvedTask.input.context].filter((part): part is string => Boolean(part?.trim()));
  const promptInput: BuildPromptInput = {
    agent: resolvedTask.agent,
    task: resolvedTask.input.task,
  };

  if (resolvedTask.profileName && resolvedTask.profileText) {
    promptInput.profileName = resolvedTask.profileName;
    promptInput.profileText = resolvedTask.profileText;
  }

  if (contextParts.length > 0) {
    promptInput.context = contextParts.join("\n\n");
  }

  const systemPrompt = buildSubagentPrompt(promptInput);
  const args = [
    "-p",
    "--no-extensions",
    "--no-skills",
    "--tools",
    resolvedTask.agent.tools.join(","),
    "--system-prompt",
    systemPrompt,
    resolvedTask.input.task,
  ];

  return new Promise<TaskResult>((resolve) => {
    const child = spawn("pi", args, {
      cwd: resolvedTask.cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (exitCode: number) => {
      if (settled) {
        return;
      }
      settled = true;
      signal?.removeEventListener("abort", abort);
      resolve({
        agent: resolvedTask.agent.name,
        task: resolvedTask.input.task,
        cwd: resolvedTask.cwd,
        exitCode,
        stdout,
        stderr,
      });
    };

    const abort = () => {
      stderr = appendBounded(stderr, "\nAborted by coordinator.\n");
      child.kill("SIGTERM");
    };

    signal?.addEventListener("abort", abort, { once: true });

    child.stdout.on("data", (chunk: Buffer) => {
      stdout = appendBounded(stdout, chunk.toString("utf8"));
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr = appendBounded(stderr, chunk.toString("utf8"));
    });

    child.on("error", (error: Error) => {
      stderr = appendBounded(stderr, error.message);
      finish(1);
    });

    child.on("close", (code: number | null, signalName: NodeJS.Signals | null) => {
      if (signalName) {
        stderr = appendBounded(stderr, `\nProcess terminated by ${signalName}.\n`);
      }
      finish(code ?? 1);
    });
  });
}

async function mapWithLimit<TInput, TOutput>(items: TInput[], limit: number, fn: (item: TInput) => Promise<TOutput>): Promise<TOutput[]> {
  const results: Array<TOutput | undefined> = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      const item = items[currentIndex];
      if (item === undefined) {
        continue;
      }
      results[currentIndex] = await fn(item);
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return results.map((result) => {
    if (result === undefined) {
      throw new Error("Subagent worker finished without producing a result.");
    }
    return result;
  });
}

export default function pragmaticSubagentExtension(pi: ExtensionAPI): void {
  const packageRoot = packageRootFromExtensionUrl(import.meta.url);

  pi.registerTool({
    name: "pragmatic_subagent",
    label: "Pragmatic Subagent",
    description:
      "Dispatch broad, context-rich subagents for implementation, strict review, meaningful test review, or PR writing. Use coherent feature slices rather than tiny tasks.",
    promptSnippet: "Dispatch broad pragmatic subagents with isolated context for implementation, strict review, test review, or PR descriptions.",
    promptGuidelines: [
      "Use pragmatic_subagent for broad feature slices or full-diff reviews; do not split work into tiny single-function tasks.",
      "When using pragmatic_subagent, include the relevant plan excerpt, changed-file list, profile name, and verification expectations in the task text.",
    ],
    parameters: SubagentParamsSchema,

    async execute(_toolCallId, params: SubagentToolInput, signal, onUpdate, ctx) {
      const resolved = resolveTasks(params, ctx.cwd, packageRoot);
      if (typeof resolved === "string") {
        return {
          content: [{ type: "text", text: resolved }],
          details: { results: [] },
          isError: true,
        };
      }

      const requestedParallel = params.maxParallel ?? DEFAULT_MAX_PARALLEL;
      const parallelLimit = Math.max(1, Math.min(MAX_PARALLEL, Math.floor(requestedParallel)));
      const results: TaskResult[] = [];

      const completed = await mapWithLimit(resolved, parallelLimit, async (task) => {
        const result = await runPiSubprocess(task, params.context, signal);
        results.push(result);
        onUpdate?.({
          content: [{ type: "text", text: `${results.length}/${resolved.length} pragmatic subagent task(s) complete...` }],
          details: { results: [...results] },
        });
        return result;
      });

      const failed = completed.filter((result) => result.exitCode !== 0);
      const summary = completed.map(summarizeTaskResult).join("\n\n---\n\n");

      return {
        content: [{ type: "text", text: summary }],
        details: { results: completed },
        isError: failed.length > 0,
      };
    },
  });
}
