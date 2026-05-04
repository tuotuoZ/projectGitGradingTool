import type { Request, Response } from "express";
import { getDashboard } from "../services/dashboardService.js";
import { getCommitsByRepo } from "../repositories/commitRepository.js";
import { getPRsByRepo } from "../repositories/pullRequestRepository.js";
import { getFindings } from "../services/hygieneAnalysisService.js";
import { prisma } from "../repositories/prismaClient.js";

function parseDateOpts(req: Request) {
  return {
    sprintId: req.query.sprintId as string | undefined,
    since: req.query.since as string | undefined,
    until: req.query.until as string | undefined,
  };
}

export async function dashboard(req: Request, res: Response) {
  const { repoId } = req.params;
  const result = await getDashboard(repoId, parseDateOpts(req));
  if (!result.ok) return res.status(404).json({ error: result.error });
  res.json(result.value);
}

export async function commits(req: Request, res: Response) {
  const { repoId } = req.params;
  const { since, until, sprintId } = parseDateOpts(req);
  let sinceDate: Date | undefined = since ? new Date(since) : undefined;
  let untilDate: Date | undefined = until ? new Date(until) : undefined;
  if (sprintId && !since && !until) {
    const sprint = await prisma.sprint.findUnique({ where: { id: sprintId } });
    if (sprint) { sinceDate = sprint.startAt; untilDate = sprint.endAt; }
  }
  const data = await getCommitsByRepo(repoId, sinceDate, untilDate);
  res.json(data);
}

export async function pullRequests(req: Request, res: Response) {
  const { repoId } = req.params;
  const { since, until, sprintId } = parseDateOpts(req);
  let sinceDate: Date | undefined = since ? new Date(since) : undefined;
  let untilDate: Date | undefined = until ? new Date(until) : undefined;
  if (sprintId && !since && !until) {
    const sprint = await prisma.sprint.findUnique({ where: { id: sprintId } });
    if (sprint) { sinceDate = sprint.startAt; untilDate = sprint.endAt; }
  }
  const data = await getPRsByRepo(repoId, sinceDate, untilDate);
  res.json(data);
}

export async function findings(req: Request, res: Response) {
  const { repoId } = req.params;
  const { sprintId } = parseDateOpts(req);
  const data = await getFindings(repoId, sprintId);
  res.json(data.map((f) => ({ ...f, evidence: JSON.parse(f.evidenceJson) })));
}

export async function studentProfile(req: Request, res: Response) {
  const { repoId, githubLogin } = req.params;
  const dashResult = await getDashboard(repoId, parseDateOpts(req));
  if (!dashResult.ok) return res.status(404).json({ error: dashResult.error });
  const student = dashResult.value.byStudent.find((s) => s.githubLogin === githubLogin);
  if (!student) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Student not found" } });
  const commits = dashResult.value.commitTimeline.filter((c) => c.authorLogin === githubLogin);
  const prs = dashResult.value.pullRequests.filter((p) => p.authorLogin === githubLogin);
  res.json({ ...student, commits, prs, allFindings: dashResult.value.findings });
}

export async function exportCsv(req: Request, res: Response) {
  const { repoId } = req.params;
  const result = await getDashboard(repoId, parseDateOpts(req));
  if (!result.ok) return res.status(404).json({ error: result.error });
  const d = result.value;

  const rows = [
    ["Student", "Commits", "Valid Msgs", "Invalid Msgs", "PRs Opened", "PRs Reviewed", "Approvals Given", "Direct Push Warnings"],
    ...d.byStudent.map((s) => [
      s.displayName,
      s.commits,
      s.validCommitMessages,
      s.invalidCommitMessages,
      s.prsOpened,
      s.prsReviewed,
      s.approvalsGiven,
      s.possibleDirectPushes,
    ]),
  ];

  const csv = rows.map((r) => r.join(",")).join("\n");
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=gitscope-${repoId}.csv`);
  res.send(csv);
}
