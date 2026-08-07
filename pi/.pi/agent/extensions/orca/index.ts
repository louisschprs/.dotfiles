import { StringEnum } from "@earendil-works/pi-ai";
import type { ExecResult, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type, type Static } from "typebox";

const DEFAULT_COMMAND_TIMEOUT_MS = 120_000;
const DEFAULT_WAIT_TIMEOUT_MS = 900_000;
const MAX_WAIT_TIMEOUT_MS = 900_000;
const MAX_EXEC_TIMEOUT_MS = MAX_WAIT_TIMEOUT_MS + 5_000;
const MAX_OUTPUT_CHARS = 50_000;
const MAX_TEXT_LENGTH = 50_000;
const MAX_ID_LENGTH = 500;

const REVIEW_MESSAGE_TYPES = ["status", "question", "escalation"] as const;
const MESSAGE_TYPES = [
  "status",
  "dispatch",
  "worker_done",
  "merge_ready",
  "escalation",
  "handoff",
  "question",
  "decision_gate",
  "heartbeat",
] as const;
const MESSAGE_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const TASK_STATUSES = ["pending", "ready", "dispatched", "completed", "failed", "blocked"] as const;
const OUTCOMES = ["succeeded", "failed"] as const;
const WAIT_TYPES = ["worker_done", "escalation", "question"] as const;
const AGENT_IDS = ["claude", "codex", "omp", "pi", "grok", "gemini", "opencode"] as const;
const SETUP_MODES = ["run", "skip", "inherit"] as const;
const EFFORTS = ["low", "medium", "high", "xhigh"] as const;

const REVIEW_PARAMETERS = Type.Object({
  action: StringEnum(["send", "ask", "worker_done"] as const),
  to: Type.Optional(Type.String({ maxLength: MAX_ID_LENGTH })),
  subject: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  body: Type.Optional(Type.String({ maxLength: MAX_TEXT_LENGTH })),
  messageType: Type.Optional(StringEnum(REVIEW_MESSAGE_TYPES)),
  priority: Type.Optional(StringEnum(MESSAGE_PRIORITIES)),
  threadId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  question: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  options: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 500 }), { maxItems: 20 })),
  timeoutMs: Type.Optional(Type.Integer({ minimum: 1, maximum: MAX_WAIT_TIMEOUT_MS })),
  taskId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  dispatchId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  outcome: Type.Optional(StringEnum(OUTCOMES)),
  filesModified: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH }), { maxItems: 200 })),
  reportPath: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
});

type ReviewInput = Static<typeof REVIEW_PARAMETERS>;

type MessageInput = {
  to?: string;
  subject?: string;
  body?: string;
  messageType?: string;
  priority?: string;
  threadId?: string;
  payload?: Record<string, unknown>;
};

const ORCHESTRATOR_PARAMETERS = Type.Object({
  action: StringEnum([
    "status",
    "run_create",
    "task_create",
    "task_list",
    "task_update",
    "worker_start",
    "worker_show",
    "worker_read",
    "worker_stop",
    "worker_release",
    "check",
    "send",
    "ask",
    "dispatch_show",
    "gate_create",
    "gate_resolve",
  ] as const),
  objective: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  spec: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  deps: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH }), { maxItems: 100 })),
  parentTaskId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  taskId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  taskStatus: Type.Optional(StringEnum(TASK_STATUSES)),
  result: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  ready: Type.Optional(Type.Boolean()),
  brief: Type.Optional(Type.Boolean()),
  dispatchId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  worktree: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  agent: Type.Optional(StringEnum(AGENT_IDS)),
  name: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  repo: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  setup: Type.Optional(StringEnum(SETUP_MODES)),
  environment: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  terminal: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  model: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  effort: Type.Optional(StringEnum(EFFORTS)),
  limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 200 })),
  cursor: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  wait: Type.Optional(Type.Boolean()),
  types: Type.Optional(Type.Array(StringEnum(WAIT_TYPES), { minItems: 1, maxItems: WAIT_TYPES.length })),
  ack: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  peek: Type.Optional(Type.Boolean()),
  format: Type.Optional(Type.Boolean()),
  to: Type.Optional(Type.String({ maxLength: MAX_ID_LENGTH })),
  subject: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  body: Type.Optional(Type.String({ maxLength: MAX_TEXT_LENGTH })),
  messageType: Type.Optional(StringEnum(MESSAGE_TYPES)),
  priority: Type.Optional(StringEnum(MESSAGE_PRIORITIES)),
  threadId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  payload: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  question: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  options: Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 500 }), { maxItems: 20 })),
  timeoutMs: Type.Optional(Type.Integer({ minimum: 1, maximum: MAX_WAIT_TIMEOUT_MS })),
  gateId: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_ID_LENGTH })),
  gateQuestion: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
  resolution: Type.Optional(Type.String({ minLength: 1, maxLength: MAX_TEXT_LENGTH })),
});

type OrchestratorInput = Static<typeof ORCHESTRATOR_PARAMETERS>;

function getRole(): "reviewer" | "orchestrator" | undefined {
  if (!process.env.ORCA_PANE_KEY && !process.env.ORCA_CLI_COMMAND) return undefined;

  const role = process.env.PI_ORCA_ROLE?.trim().toLowerCase();
  if (role === "reviewer" || role === "orchestrator") return role;
  return undefined;
}

function getOrcaCommand(): string {
  const configuredCommand = process.env.ORCA_CLI_COMMAND?.trim();
  if (configuredCommand) return configuredCommand;
  if (process.env.ORCA_DEV_REPO_ROOT) return "orca-dev";
  if (process.env.ORCA_PANE_KEY || process.env.ORCA_AGENT_LAUNCH_TOKEN) return "orca";
  if (process.platform === "linux") return "orca-ide";
  return "orca";
}

function requireText(value: string | undefined, field: string, maxLength = MAX_TEXT_LENGTH): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${field} is required`);
  }
  if (value.length > maxLength) {
    throw new Error(`${field} exceeds the ${maxLength}-character limit`);
  }
  if (value.includes("\u0000")) {
    throw new Error(`${field} contains a NUL character`);
  }
  return value;
}

function optionalText(value: string | undefined, field: string, maxLength = MAX_TEXT_LENGTH): string | undefined {
  if (value === undefined) return undefined;
  return requireText(value, field, maxLength);
}

function requireId(value: string | undefined, field: string): string {
  return requireText(value, field, MAX_ID_LENGTH);
}

function requireTimeout(value: number | undefined, fallback: number): number {
  const timeout = value ?? fallback;
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > MAX_WAIT_TIMEOUT_MS) {
    throw new Error(`timeoutMs must be an integer between 1 and ${MAX_WAIT_TIMEOUT_MS}`);
  }
  return timeout;
}

function validateRecipient(value: string, allowGroups: boolean): string {
  const recipient = requireText(value, "to", MAX_ID_LENGTH);
  const isAddress = /^(?:run|dispatch):[A-Za-z0-9_.:/-]+$/.test(recipient);
  const isGroup = /^@[A-Za-z0-9_-]+$/.test(recipient);
  if (!isAddress && !(allowGroups && isGroup)) {
    throw new Error("to must be a run:<id>, dispatch:<id>, or an allowed @group address");
  }
  return recipient;
}

function serializeObject(value: Record<string, unknown> | undefined, field: string): string | undefined {
  if (value === undefined) return undefined;
  try {
    return JSON.stringify(value);
  } catch (error) {
    throw new Error(`${field} must be JSON-serializable: ${String(error)}`);
  }
}

function serializeArray(value: string[] | undefined, field: string): string | undefined {
  if (value === undefined) return undefined;
  return JSON.stringify(value.map((item) => requireText(item, field, MAX_ID_LENGTH)));
}

function appendOptional(args: string[], flag: string, value: string | number | undefined): void {
  if (value !== undefined) args.push(flag, String(value));
}

function appendBoolean(args: string[], flag: string, value: boolean | undefined): void {
  if (value) args.push(flag);
}

function appendMessageArgs(args: string[], input: MessageInput, allowGroups: boolean): void {
  const subject = requireText(input.subject, "subject");
  const body = requireText(input.body, "body");
  args.push("--subject", subject, "--body", body);

  if (input.to !== undefined) args.push("--to", validateRecipient(input.to, allowGroups));
  appendOptional(args, "--type", input.messageType);
  appendOptional(args, "--priority", input.priority);
  appendOptional(args, "--thread-id", optionalText(input.threadId, "threadId", MAX_ID_LENGTH));

  const payload = serializeObject(input.payload, "payload");
  appendOptional(args, "--payload", payload);
  args.push("--json");
}

function appendAskOptions(args: string[], options: string[] | undefined): void {
  if (options === undefined) return;
  if (options.length === 0) throw new Error("options must contain at least one choice");
  args.push("--options", options.map((option) => requireText(option, "options", 500)).join(","));
}

function appendGateOptions(args: string[], options: string[] | undefined): void {
  if (options === undefined) return;
  if (options.length === 0) throw new Error("options must contain at least one choice");
  const serialized = serializeArray(options, "options");
  if (serialized) args.push("--options", serialized);
}

function removeBlockedTools(pi: ExtensionAPI, blockedToolNames: readonly string[]): void {
  const blocked = new Set(blockedToolNames);
  const activeTools = pi.getActiveTools();
  const allowedTools = activeTools.filter((toolName) => !blocked.has(toolName));
  if (allowedTools.length !== activeTools.length) pi.setActiveTools(allowedTools);
}

function formatOutput(result: ExecResult): string {
  const stdout = result.stdout.trim();
  const stderr = result.stderr.trim();
  const output = [stdout, stderr ? `[orca stderr]\n${stderr}` : ""].filter(Boolean).join("\n\n");
  if (!output) return "(orca returned no output)";
  if (output.length <= MAX_OUTPUT_CHARS) return output;
  return `${output.slice(0, MAX_OUTPUT_CHARS)}\n\n[output truncated at ${MAX_OUTPUT_CHARS} characters]`;
}

async function runOrca(
  pi: ExtensionAPI,
  orcaCommand: string,
  args: string[],
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<string> {
  const result = await pi.exec(orcaCommand, args, {
    signal,
    timeout: Math.min(timeoutMs + 5_000, MAX_EXEC_TIMEOUT_MS),
  });

  if (result.killed) {
    throw new Error("Orca command was cancelled or timed out");
  }
  if (result.code !== 0) {
    throw new Error(`Orca command failed with exit code ${result.code}:\n${formatOutput(result)}`);
  }
  return formatOutput(result);
}

function buildReviewArgs(input: ReviewInput, workerDoneSent: boolean): { args: string[]; timeoutMs: number; marksWorkerDone: boolean } {
  switch (input.action) {
    case "send": {
      const args = ["orchestration", "send"];
      appendMessageArgs(args, input, false);
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS, marksWorkerDone: false };
    }
    case "ask": {
      const question = requireText(input.question, "question");
      const timeoutMs = requireTimeout(input.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS);
      const args = ["orchestration", "ask", "--question", question];
      appendAskOptions(args, input.options);
      args.push("--timeout-ms", String(timeoutMs), "--json");
      return { args, timeoutMs, marksWorkerDone: false };
    }
    case "worker_done": {
      if (workerDoneSent) throw new Error("worker_done may only be sent once per Pi session");
      const args = [
        "orchestration",
        "send",
        "--type",
        "worker_done",
        "--subject",
        requireText(input.subject, "subject"),
        "--body",
        requireText(input.body, "body"),
        "--task-id",
        requireId(input.taskId, "taskId"),
        "--dispatch-id",
        requireId(input.dispatchId, "dispatchId"),
        "--outcome",
        input.outcome ?? "succeeded",
      ];
      if (input.filesModified !== undefined) {
        const files = input.filesModified.map((file) => requireText(file, "filesModified", MAX_ID_LENGTH));
        if (files.length > 0) args.push("--files-modified", files.join(","));
      }
      appendOptional(args, "--report-path", optionalText(input.reportPath, "reportPath", MAX_ID_LENGTH));
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS, marksWorkerDone: true };
    }
    default:
      throw new Error(`Unsupported reviewer action: ${String(input.action)}`);
  }
}

function buildOrchestratorArgs(input: OrchestratorInput): { args: string[]; timeoutMs: number } {
  switch (input.action) {
    case "status":
      return { args: ["status", "--json"], timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    case "run_create":
      return {
        args: ["orchestration", "run-create", "--objective", requireText(input.objective, "objective"), "--json"],
        timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      };
    case "task_create": {
      const args = ["orchestration", "task-create", "--spec", requireText(input.spec, "spec")];
      const deps = serializeArray(input.deps, "deps");
      appendOptional(args, "--deps", deps);
      appendOptional(args, "--parent", optionalText(input.parentTaskId, "parentTaskId", MAX_ID_LENGTH));
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "task_list": {
      const args = ["orchestration", "task-list"];
      appendOptional(args, "--status", input.taskStatus);
      appendBoolean(args, "--ready", input.ready);
      appendBoolean(args, "--brief", input.brief);
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "task_update": {
      if (!input.taskStatus) throw new Error("taskStatus is required for task_update");
      const args = [
        "orchestration",
        "task-update",
        "--id",
        requireId(input.taskId, "taskId"),
        "--status",
        input.taskStatus,
      ];
      const result = serializeObject(input.result, "result");
      appendOptional(args, "--result", result);
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "worker_start": {
      const agent = input.agent;
      if (!agent) throw new Error("agent is required for worker_start");
      const args = [
        "orchestration",
        "worker-start",
        "--task",
        requireId(input.taskId, "taskId"),
        "--worktree",
        requireId(input.worktree, "worktree"),
        "--agent",
        agent,
      ];
      appendOptional(args, "--name", optionalText(input.name, "name", MAX_ID_LENGTH));
      appendOptional(args, "--repo", optionalText(input.repo, "repo", MAX_ID_LENGTH));
      appendOptional(args, "--setup", input.setup);
      appendOptional(args, "--on", optionalText(input.environment, "environment", MAX_ID_LENGTH));
      appendOptional(args, "--terminal", optionalText(input.terminal, "terminal", MAX_ID_LENGTH));
      appendOptional(args, "--model", optionalText(input.model, "model", MAX_ID_LENGTH));
      appendOptional(args, "--effort", input.effort);
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "worker_show":
      return {
        args: ["orchestration", "worker-show", "--dispatch", requireId(input.dispatchId, "dispatchId"), "--json"],
        timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      };
    case "worker_read": {
      const args = ["orchestration", "worker-read", "--dispatch", requireId(input.dispatchId, "dispatchId")];
      appendOptional(args, "--limit", input.limit);
      appendOptional(args, "--cursor", optionalText(input.cursor, "cursor", MAX_ID_LENGTH));
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "worker_stop":
      return {
        args: ["orchestration", "worker-stop", "--dispatch", requireId(input.dispatchId, "dispatchId"), "--json"],
        timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      };
    case "worker_release":
      return {
        args: ["orchestration", "worker-release", "--dispatch", requireId(input.dispatchId, "dispatchId"), "--json"],
        timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      };
    case "check": {
      const args = ["orchestration", "check"];
      appendOptional(args, "--ack", optionalText(input.ack, "ack", MAX_ID_LENGTH));
      appendBoolean(args, "--peek", input.peek);
      appendBoolean(args, "--format", input.format);
      appendBoolean(args, "--wait", input.wait);
      const types = input.types ?? WAIT_TYPES;
      args.push("--types", types.join(","));
      const timeoutMs = input.wait ? requireTimeout(input.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS) : DEFAULT_COMMAND_TIMEOUT_MS;
      if (input.wait) args.push("--timeout-ms", String(timeoutMs));
      args.push("--json");
      return { args, timeoutMs };
    }
    case "send": {
      const args = ["orchestration", "send"];
      appendMessageArgs(args, input, true);
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "ask": {
      const question = requireText(input.question, "question");
      const timeoutMs = requireTimeout(input.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS);
      const args = ["orchestration", "ask", "--question", question];
      appendAskOptions(args, input.options);
      args.push("--timeout-ms", String(timeoutMs), "--json");
      return { args, timeoutMs };
    }
    case "dispatch_show": {
      const taskId = input.taskId !== undefined;
      const dispatchId = input.dispatchId !== undefined;
      if (taskId === dispatchId) {
        throw new Error("dispatch_show requires exactly one of taskId or dispatchId");
      }
      const args = ["orchestration", "dispatch-show", taskId ? "--task" : "--dispatch", requireId(taskId ? input.taskId : input.dispatchId, taskId ? "taskId" : "dispatchId"), "--json"];
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "gate_create": {
      const args = [
        "orchestration",
        "gate-create",
        "--task",
        requireId(input.taskId, "taskId"),
        "--question",
        requireText(input.gateQuestion, "gateQuestion"),
      ];
      appendGateOptions(args, input.options);
      args.push("--json");
      return { args, timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS };
    }
    case "gate_resolve":
      return {
        args: [
          "orchestration",
          "gate-resolve",
          "--id",
          requireId(input.gateId, "gateId"),
          "--resolution",
          requireText(input.resolution, "resolution"),
          "--json",
        ],
        timeoutMs: DEFAULT_COMMAND_TIMEOUT_MS,
      };
    default:
      throw new Error(`Unsupported orchestrator action: ${String(input.action)}`);
  }
}

function registerReviewTool(pi: ExtensionAPI, orcaCommand: string): void {
  let workerDoneSent = false;

  pi.on("session_start", () => {
    removeBlockedTools(pi, ["bash", "edit", "write", "orca_orchestrate"]);
  });

  pi.registerTool({
    name: "orca_review",
    label: "Orca Review",
    description:
      "Role-gated Orca coordination for review agents. Allowed actions are send, ask, and one worker_done report. This tool never exposes shell, terminal, worker launch, worktree, or arbitrary command execution.",
    promptSnippet: "Report review findings or ask the Orca coordinator a blocking question",
    parameters: REVIEW_PARAMETERS,
    async execute(_toolCallId, params, signal) {
      const input = params as ReviewInput;
      const built = buildReviewArgs(input, workerDoneSent);
      const output = await runOrca(pi, orcaCommand, built.args, signal, built.timeoutMs);
      if (built.marksWorkerDone) workerDoneSent = true;
      return {
        content: [{ type: "text", text: output }],
        details: { role: "reviewer", action: input.action },
      };
    },
  });
}

function registerOrchestratorTool(pi: ExtensionAPI, orcaCommand: string): void {
  pi.on("session_start", () => {
    removeBlockedTools(pi, ["bash", "orca_review"]);
  });

  pi.registerTool({
    name: "orca_orchestrate",
    label: "Orca Orchestrate",
    description:
      "Role-gated Orca orchestration for coordinator agents. Provides structured status, Run/task/worker lifecycle, messages, waits, dispatch inspection, and decision gates. It never accepts a shell command or exposes raw terminal execution.",
    promptSnippet: "Coordinate Orca workers, tasks, messages, waits, and gates",
    parameters: ORCHESTRATOR_PARAMETERS,
    async execute(_toolCallId, params, signal) {
      const input = params as OrchestratorInput;
      const built = buildOrchestratorArgs(input);
      const output = await runOrca(pi, orcaCommand, built.args, signal, built.timeoutMs);
      return {
        content: [{ type: "text", text: output }],
        details: { role: "orchestrator", action: input.action },
      };
    },
  });
}

export default function (pi: ExtensionAPI): void {
  const role = getRole();
  if (role === "reviewer") {
    registerReviewTool(pi, getOrcaCommand());
  } else if (role === "orchestrator") {
    registerOrchestratorTool(pi, getOrcaCommand());
  }
}
