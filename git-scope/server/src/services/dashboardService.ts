import { ok, err, type Result } from "../domain/result.js";
import { getCommitsByRepo } from "../repositories/commitRepository.js";
import { getPRsByRepo } from "../repositories/pullRequestRepository.js";
import { getMergeMap } from "../repositories/authorRepository.js";
import { getFindings } from "./hygieneAnalysisService.js";
import { computeHygieneScore } from "../domain/scoring.js";
import { prisma } from "../repositories/prismaClient.js";
import type { DashboardSummary } from "../domain/types.js";

export async function getDashboard(
  repositoryId: string,
  opts: { sprintId?: string; since?: string; until?: string } = {}
): Promise<Result<DashboardSummary>> {
  const repo = await prisma.repository.findUnique({
    where: { id: repositoryId },
    include: { teamMembers: true },
  });
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });

  let sprint = null;
  let since: Date | undefined = opts.since ? new Date(opts.since) : undefined;
  let until: Date | undefined = opts.until ? new Date(opts.until) : undefined;

  if (opts.sprintId && !opts.since && !opts.until) {
    sprint = await prisma.sprint.findUnique({ where: { id: opts.sprintId } });
    if (sprint) {
      since = sprint.startAt;
      until = sprint.endAt;
    }
  }

  const [commits, prs, findingsRaw, mergeMap] = await Promise.all([
    getCommitsByRepo(repositoryId, since, until),
    getPRsByRepo(repositoryId, since, until),
    getFindings(repositoryId, opts.sprintId),
    getMergeMap(repositoryId),
  ]);

  // resolve a raw login/name/email to its canonical login via author merges
  function resolveAuthor(login: string | null, name: string | null, email: string | null): string | null {
    const l = login?.trim() || null;
    const n = name?.trim() || null;
    const e = email?.trim() || null;
    if (l && mergeMap.has(l)) return mergeMap.get(l)!;
    if (n && mergeMap.has(n)) return mergeMap.get(n)!;
    if (e && mergeMap.has(e)) return mergeMap.get(e)!;
    return l;
  }

  const memberMap = new Map(
    repo.teamMembers.map((m) => [m.githubLogin, m.displayName])
  );

  const score = computeHygieneScore(findingsRaw);

  const mergedPRs = prs.filter((p) => p.mergedAt !== null);
  const totalReviews = prs.reduce((sum, p) => sum + p.reviews.length, 0);

  // resolve each commit to its canonical author login
  const resolvedCommits = commits.map((c) => ({
    ...c,
    resolvedLogin: resolveAuthor(c.authorLogin, c.authorName, c.authorEmail),
  }));

  // byStudent — use resolved logins so merged aliases count under the canonical identity
  const studentLogins = new Set<string>([
    ...repo.teamMembers.map((m) => m.githubLogin),
    ...resolvedCommits.map((c) => c.resolvedLogin ?? "").filter(Boolean),
  ]);

  const byStudent = Array.from(studentLogins).map((login) => {
    const studentCommits = resolvedCommits.filter((c) => c.resolvedLogin === login);
    const resolvedPrAuthor = (p: { authorLogin: string | null }) =>
      resolveAuthor(p.authorLogin, null, null) ?? p.authorLogin;
    const studentPRs = prs.filter((p) => resolvedPrAuthor(p) === login);
    const reviewed = prs.filter((p) =>
      p.reviews.some((r) => r.reviewerLogin === login && r.reviewerLogin !== resolvedPrAuthor(p))
    );
    const approvals = prs.reduce(
      (sum, p) =>
        sum +
        p.reviews.filter(
          (r) =>
            r.reviewerLogin === login &&
            r.state === "APPROVED" &&
            r.reviewerLogin !== resolvedPrAuthor(p)
        ).length,
      0
    );
    const cleanCodeFindings = findingsRaw.filter(
      (f) =>
        f.category === "clean-code" &&
        (JSON.parse(f.evidenceJson) as { author?: string })?.author === login
    );

    return {
      githubLogin: login,
      displayName: memberMap.get(login) ?? login,
      commits: studentCommits.length,
      validCommitMessages: studentCommits.filter((c) => c.semanticValid).length,
      invalidCommitMessages: studentCommits.filter((c) => !c.semanticValid).length,
      prsOpened: studentPRs.length,
      prsReviewed: reviewed.length,
      approvalsGiven: approvals,
      possibleDirectPushes: studentCommits.filter((c) => c.isPossibleDirectPush).length,
      cleanCodeWarnings: cleanCodeFindings.length,
    };
  });

  const commitTimeline = resolvedCommits.map((c) => ({
    sha: c.sha,
    shortSha: c.sha.slice(0, 7),
    authorLogin: c.resolvedLogin,
    authorDisplayName:
      memberMap.get(c.resolvedLogin ?? "") ??
      memberMap.get(c.authorLogin ?? "") ??
      c.authorName ??
      c.resolvedLogin ??
      "unknown",
    committedAt: c.committedAt.toISOString(),
    message: c.message.split("\n")[0],
    branchNames: JSON.parse(c.discoveredBranchesJson) as string[],
    semanticValid: c.semanticValid,
    possibleDirectPush: c.isPossibleDirectPush,
    prNumbers: JSON.parse(c.associatedPrNumbersJson ?? "[]") as number[],
  }));

  const pullRequests = prs.map((p) => {
    const flags: string[] = [];
    if (!p.sourceBranchValid) flags.push("invalid-source-branch");
    if (!p.targetValid) flags.push("target-should-be-dev");
    if (p.selfMergedWithoutApproval) flags.push("self-merged-no-approval");
    if (!p.hasExternalApproval && p.mergedAt) flags.push("no-approval");
    if ((p.changedFiles ?? 0) > 10) flags.push("huge-pr");
    return {
      number: p.number,
      title: p.title,
      authorLogin: p.authorLogin,
      sourceBranch: p.sourceBranch,
      targetBranch: p.targetBranch,
      state: p.state,
      mergedAt: p.mergedAt?.toISOString() ?? null,
      hasExternalApproval: p.hasExternalApproval,
      selfMergedWithoutApproval: p.selfMergedWithoutApproval,
      flags,
      reviews: p.reviews.map((r) => ({
        reviewerLogin: r.reviewerLogin,
        state: r.state,
      })),
    };
  });

  const findings = findingsRaw.map((f) => ({
    severity: f.severity as "info" | "warning" | "critical",
    category: f.category,
    title: f.title,
    detail: f.detail,
    evidence: JSON.parse(f.evidenceJson),
  }));

  return ok({
    repository: { id: repo.id, owner: repo.owner, name: repo.name },
    sprint: sprint
      ? { id: sprint.id, name: sprint.name, startAt: sprint.startAt.toISOString(), endAt: sprint.endAt.toISOString() }
      : {
          id: "",
          name: since || until ? "Custom Range" : "All Time",
          startAt: since?.toISOString() ?? "",
          endAt: until?.toISOString() ?? "",
        },
    score,
    totals: {
      commits: commits.length,
      pullRequests: prs.length,
      mergedPullRequests: mergedPRs.length,
      reviews: totalReviews,
      findings: findingsRaw.length,
    },
    byStudent,
    commitTimeline,
    pullRequests,
    findings,
  });
}
