import { ok, err, type Result } from "../domain/result.js";
import { getGitHubClient } from "../integrations/githubClient.js";
import { upsertCommit } from "../repositories/commitRepository.js";
import { upsertBranch } from "../repositories/branchRepository.js";
import { upsertPR, upsertPRReviews, upsertPRFiles } from "../repositories/pullRequestRepository.js";
import { classifyBranch, isBranchNamingValid, isSemanticCommit, isVagueCommit, isMergeCommit } from "../domain/validators.js";
import { inferLayer } from "./cleanCodeScannerService.js";
import { prisma } from "../repositories/prismaClient.js";

export async function ingestRepository(
  repositoryId: string,
  sprintId?: string
): Promise<Result<{ message: string }>> {
  const repo = await prisma.repository.findUnique({ where: { id: repositoryId } });
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });

  let sprint = null;
  if (sprintId) {
    sprint = await prisma.sprint.findUnique({ where: { id: sprintId } });
  }

  const run = await prisma.ingestionRun.create({
    data: { repositoryId, status: "pending" },
  });

  try {
    const gh = getGitHubClient();
    const since = sprint?.startAt?.toISOString();
    const until = sprint?.endAt?.toISOString();

    // 1. Ingest branches
    const branches = await gh.getBranches(repo.owner, repo.name);
    for (const b of branches) {
      await upsertBranch({
        repositoryId,
        name: b.name,
        headSha: b.commit.sha,
        branchType: classifyBranch(b.name),
        namingValid: isBranchNamingValid(b.name),
      });
    }

    // 2. Ingest commits from all branches (dedup by sha)
    const allPRsRaw = await gh.getPullRequests(repo.owner, repo.name);
    const prsBySha = new Map<string, number[]>();

    // build SHA -> PR number map from PR commits
    for (const pr of allPRsRaw) {
      const prCommits = await gh.getPRCommits(repo.owner, repo.name, pr.number);
      for (const c of prCommits) {
        const existing = prsBySha.get(c.sha) ?? [];
        existing.push(pr.number);
        prsBySha.set(c.sha, existing);
      }
    }

    // Ingest commits from main and dev branches, plus any task/fix branches
    const relevantBranches = branches.filter(
      (b) =>
        b.name === repo.mainBranch ||
        b.name === repo.devBranch ||
        b.name.startsWith("task/") ||
        b.name.startsWith("fix/")
    );

    const processedShas = new Set<string>();

    for (const branch of relevantBranches) {
      const commits = await gh.getCommits(repo.owner, repo.name, branch.name, since, until);
      for (const c of commits) {
        if (processedShas.has(c.sha)) continue;
        processedShas.add(c.sha);

        const msg = c.commit.message;
        const prNumbers = prsBySha.get(c.sha) ?? [];
        const isDirectPush =
          (branch.name === repo.mainBranch || branch.name === repo.devBranch) &&
          prNumbers.length === 0 &&
          !isMergeCommit(msg) &&
          (c.author?.login ?? "").toLowerCase() !== "github-actions[bot]";

        await upsertCommit({
          repositoryId,
          sha: c.sha,
          message: msg,
          authorLogin: c.author?.login,
          authorName: c.commit.author?.name,
          authorEmail: c.commit.author?.email,
          committedAt: new Date(c.commit.author?.date ?? c.commit.committer?.date ?? Date.now()),
          discoveredBranches: [branch.name],
          semanticValid: isMergeCommit(msg) ? true : isSemanticCommit(msg),
          vagueMessage: isVagueCommit(msg),
          associatedPrNumbers: prNumbers,
          isPossibleDirectPush: isDirectPush,
        });
      }
    }

    // 3. Ingest PRs with reviews and files
    for (const prRaw of allPRsRaw) {
      const prDetail = await gh.getPullRequest(repo.owner, repo.name, prRaw.number);
      const reviews = await gh.getPRReviews(repo.owner, repo.name, prRaw.number);
      const files = await gh.getPRFiles(repo.owner, repo.name, prRaw.number);

      const author = prDetail.user?.login ?? null;
      const approvals = reviews.filter(
        (r) => r.state === "APPROVED" && r.user?.login !== author
      );
      const hasExternalApproval = approvals.length > 0;
      const selfMerged = prDetail.merged_at !== null && prDetail.merged_by?.login === author;
      const selfMergedWithoutApproval = selfMerged && !hasExternalApproval;

      const sourceBranchValid = isBranchNamingValid(prDetail.head.ref);
      // task PRs should target dev; dev->main is ok as sprint integration PR
      const targetValid =
        prDetail.base.ref === repo.devBranch ||
        (prDetail.head.ref === repo.devBranch && prDetail.base.ref === repo.mainBranch) ||
        prDetail.base.ref === repo.mainBranch; // be permissive; flag via finding instead

      const pr = await upsertPR({
        repositoryId,
        number: prDetail.number,
        title: prDetail.title,
        authorLogin: author,
        state: prDetail.state,
        sourceBranch: prDetail.head.ref,
        targetBranch: prDetail.base.ref,
        createdAt: new Date(prDetail.created_at),
        updatedAt: prDetail.updated_at ? new Date(prDetail.updated_at) : null,
        closedAt: prDetail.closed_at ? new Date(prDetail.closed_at) : null,
        mergedAt: prDetail.merged_at ? new Date(prDetail.merged_at) : null,
        mergedByLogin: prDetail.merged_by?.login,
        additions: prDetail.additions,
        deletions: prDetail.deletions,
        changedFiles: prDetail.changed_files,
        hasExternalApproval,
        selfMergedWithoutApproval,
        targetValid,
        sourceBranchValid,
      });

      await upsertPRReviews(
        pr.id,
        reviews.map((r) => ({
          reviewerLogin: r.user?.login,
          state: r.state,
          submittedAt: r.submitted_at ? new Date(r.submitted_at) : null,
          bodySnippet: r.body,
        }))
      );

      await upsertPRFiles(
        pr.id,
        files.map((f) => ({
          path: f.filename,
          status: f.status,
          additions: f.additions,
          deletions: f.deletions,
          changes: f.changes,
          inferredLayer: inferLayer(f.filename),
        }))
      );
    }

    const rateLimit = gh.lastRateLimit;

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "success",
        finishedAt: new Date(),
        message: `Ingested ${processedShas.size} commits, ${branches.length} branches, ${allPRsRaw.length} PRs`,
        rateLimitJson: rateLimit ? JSON.stringify(rateLimit) : null,
      },
    });

    return ok({ message: `Ingestion complete: ${processedShas.size} commits, ${allPRsRaw.length} PRs` });
  } catch (e) {
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: "failed", finishedAt: new Date(), message: String(e) },
    });
    return err({ code: "INGEST_ERROR", message: String(e) });
  }
}

export async function getIngestionRuns(repositoryId: string) {
  return prisma.ingestionRun.findMany({
    where: { repositoryId },
    orderBy: { startedAt: "desc" },
    take: 20,
  });
}
