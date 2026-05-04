export type Repository = {
  id: string;
  owner: string;
  name: string;
  mainBranch: string;
  devBranch: string;
  teamMembers: { githubLogin: string; displayName: string }[];
  sprints: Sprint[];
};

export type Sprint = {
  id: string;
  name: string;
  startAt: string;
  endAt: string;
};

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
  byStudent: StudentSummary[];
  commitTimeline: CommitEntry[];
  pullRequests: PREntry[];
  findings: Finding[];
};

export type StudentSummary = {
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
};

export type CommitEntry = {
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
};

export type PREntry = {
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
  reviews?: { reviewerLogin?: string | null; state: string }[];
};

export type Finding = {
  severity: "info" | "warning" | "critical";
  category: string;
  title: string;
  detail: string;
  evidence: unknown;
};
