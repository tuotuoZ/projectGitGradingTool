export type BranchType = "main" | "dev" | "task" | "fix" | "other";

export type ReviewState =
  | "APPROVED"
  | "CHANGES_REQUESTED"
  | "COMMENTED"
  | "DISMISSED"
  | "PENDING";

export type FindingSeverity = "info" | "warning" | "critical";

export type FindingCategory =
  | "branch"
  | "direct-push"
  | "commit-message"
  | "review"
  | "clean-code";

export type InferredLayer =
  | "ui"
  | "route"
  | "controller"
  | "service"
  | "repository"
  | "model"
  | "test"
  | "docs"
  | "config"
  | "unknown";

export type DashboardSummary = {
  repository: { id: string; owner: string; name: string };
  sprint: { id: string; name: string; startAt: string; endAt: string };
  score: {
    total: number;
    branch: number;
    workflow: number;
    commitMessages: number;
    cleanCode: number;
  };
  totals: {
    commits: number;
    pullRequests: number;
    mergedPullRequests: number;
    reviews: number;
    findings: number;
  };
  byStudent: Array<{
    githubLogin: string;
    displayName: string;
    commits: number;
    validCommitMessages: number;
    invalidCommitMessages: number;
    prsOpened: number;
    prsReviewed: number;
    approvalsGiven: number;
    possibleDirectPushes: number;
    cleanCodeWarnings: number;
  }>;
  commitTimeline: Array<{
    sha: string;
    shortSha: string;
    authorLogin: string | null;
    authorDisplayName: string;
    committedAt: string;
    message: string;
    branchNames: string[];
    semanticValid: boolean;
    possibleDirectPush: boolean;
    prNumbers: number[];
  }>;
  pullRequests: Array<{
    number: number;
    title: string;
    authorLogin: string | null;
    sourceBranch: string;
    targetBranch: string;
    state: string;
    mergedAt: string | null;
    hasExternalApproval: boolean;
    selfMergedWithoutApproval: boolean;
    flags: string[];
  }>;
  findings: Array<{
    severity: FindingSeverity;
    category: string;
    title: string;
    detail: string;
    evidence: unknown;
  }>;
};
