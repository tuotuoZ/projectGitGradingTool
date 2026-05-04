import type { HygieneFinding } from "@prisma/client";

export type ScoreBreakdown = {
  total: number;
  branch: number;
  workflow: number;
  commitMessages: number;
  cleanCode: number;
};

export function computeHygieneScore(findings: HygieneFinding[]): ScoreBreakdown {
  let branch = 25;
  let workflow = 30;
  let commitMessages = 25;
  let cleanCode = 20;

  for (const f of findings) {
    const penalty = f.severity === "critical" ? 5 : f.severity === "warning" ? 2 : 0;
    if (f.category === "branch") branch = Math.max(0, branch - penalty);
    else if (f.category === "direct-push" || f.category === "review")
      workflow = Math.max(0, workflow - penalty);
    else if (f.category === "commit-message")
      commitMessages = Math.max(0, commitMessages - penalty);
    else if (f.category === "clean-code")
      cleanCode = Math.max(0, cleanCode - penalty);
  }

  return {
    branch,
    workflow,
    commitMessages,
    cleanCode,
    total: branch + workflow + commitMessages + cleanCode,
  };
}
