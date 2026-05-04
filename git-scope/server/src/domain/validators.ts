import type { BranchType } from "./types.js";

const TASK_BRANCH = /^task\/[a-z0-9]+(-[a-z0-9]+)*$/;
const FIX_BRANCH = /^fix\/[a-z0-9]+(-[a-z0-9]+)*$/;
const STABLE_BRANCHES = new Set(["main", "dev"]);

const SEMANTIC_COMMIT_REGEX =
  /^(feat|fix|style|refactor|test|docs|chore): [a-z0-9].{4,69}$/i;

const VAGUE_MESSAGES = new Set([
  "update",
  "updates",
  "fix",
  "fixed",
  "stuff",
  "things",
  "wip",
  "asdf",
  "final",
  "final version",
  "changes",
  "more changes",
  "test",
]);

export function classifyBranch(name: string): BranchType {
  if (name === "main") return "main";
  if (name === "dev") return "dev";
  if (TASK_BRANCH.test(name)) return "task";
  if (FIX_BRANCH.test(name)) return "fix";
  return "other";
}

export function isBranchNamingValid(name: string): boolean {
  return STABLE_BRANCHES.has(name) || TASK_BRANCH.test(name) || FIX_BRANCH.test(name);
}

export function isSemanticCommit(message: string): boolean {
  const firstLine = message.split("\n")[0];
  return SEMANTIC_COMMIT_REGEX.test(firstLine);
}

export function isVagueCommit(message: string): boolean {
  const firstLine = message.split("\n")[0].trim().toLowerCase();
  if (VAGUE_MESSAGES.has(firstLine)) return true;
  // also strip prefix like "chore: update" → "update"
  const prefixStripped = firstLine.replace(/^[a-z]+:\s*/i, "").trim();
  return VAGUE_MESSAGES.has(prefixStripped);
}

export function isMergeCommit(message: string): boolean {
  return message.startsWith("Merge ");
}
