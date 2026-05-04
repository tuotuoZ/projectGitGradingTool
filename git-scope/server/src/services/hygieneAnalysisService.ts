import { ok, type Result } from "../domain/result.js";
import { getCommitsByRepo } from "../repositories/commitRepository.js";
import { getBranchesByRepo } from "../repositories/branchRepository.js";
import { getPRsByRepo } from "../repositories/pullRequestRepository.js";
import { clearFindings, createFinding, getFindingsByRepo } from "../repositories/findingRepository.js";
import { prisma } from "../repositories/prismaClient.js";

export async function runHygieneAnalysis(
  repositoryId: string,
  sprintId?: string
): Promise<Result<{ findingsCount: number }>> {
  const repo = await prisma.repository.findUnique({ where: { id: repositoryId } });
  if (!repo) return ok({ findingsCount: 0 });

  let since: Date | undefined;
  let until: Date | undefined;
  if (sprintId) {
    const sprint = await prisma.sprint.findUnique({ where: { id: sprintId } });
    if (sprint) {
      since = sprint.startAt;
      until = sprint.endAt;
    }
  }

  await clearFindings(repositoryId, sprintId);

  const branches = await getBranchesByRepo(repositoryId);
  const commits = await getCommitsByRepo(repositoryId, since, until);
  const prs = await getPRsByRepo(repositoryId, since, until);

  let count = 0;

  // --- Branch naming findings ---
  for (const b of branches) {
    if (!b.namingValid) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "warning",
        category: "branch",
        title: "Branch name does not follow course convention",
        detail: `Expected task/<short-description> or fix/<short-description>. Found: ${b.name}`,
        evidence: { branchName: b.name },
      });
      count++;
    }
  }

  // --- Commit message findings ---
  for (const c of commits) {
    if (!c.semanticValid) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "warning",
        category: "commit-message",
        title: "Commit message does not follow semantic convention",
        detail: `Expected prefix: feat|fix|style|refactor|test|docs|chore. Message: "${c.message.split("\n")[0].slice(0, 80)}"`,
        evidence: { sha: c.sha, message: c.message.split("\n")[0], author: c.authorLogin },
      });
      count++;
    }
    if (c.vagueMessage) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "warning",
        category: "commit-message",
        title: "Vague commit message",
        detail: `Commit message is too generic: "${c.message.split("\n")[0].slice(0, 80)}"`,
        evidence: { sha: c.sha, message: c.message.split("\n")[0], author: c.authorLogin },
      });
      count++;
    }
    if (c.isPossibleDirectPush) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "critical",
        category: "direct-push",
        title: "Possible direct push to main/dev",
        detail: `This commit appears on main/dev without a linked pull request. This may indicate a direct push. Verify in GitHub before deducting points.`,
        evidence: { sha: c.sha, message: c.message.split("\n")[0], author: c.authorLogin, branches: JSON.parse(c.discoveredBranchesJson) },
      });
      count++;
    }
  }

  // --- PR review findings ---
  for (const pr of prs) {
    if (pr.mergedAt && pr.selfMergedWithoutApproval) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "critical",
        category: "review",
        title: "PR merged without teammate approval",
        detail: `This PR appears to have been merged by its author (${pr.authorLogin}) without a teammate approval. Course workflow expects at least one teammate review before merge.`,
        evidence: { prNumber: pr.number, title: pr.title, author: pr.authorLogin, mergedBy: pr.mergedByLogin },
      });
      count++;
    }

    if (pr.mergedAt && !pr.hasExternalApproval && !pr.selfMergedWithoutApproval) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "warning",
        category: "review",
        title: "PR merged without any approval",
        detail: `PR #${pr.number} was merged without an APPROVED review from a teammate.`,
        evidence: { prNumber: pr.number, title: pr.title, author: pr.authorLogin },
      });
      count++;
    }

    // task PR targeting main instead of dev
    if (
      pr.sourceBranch.startsWith("task/") ||
      pr.sourceBranch.startsWith("fix/")
    ) {
      if (pr.targetBranch === repo.mainBranch) {
        await createFinding({
          repositoryId,
          sprintId,
          severity: "warning",
          category: "review",
          title: "Task/fix PR targets main instead of dev",
          detail: `PR #${pr.number} from ${pr.sourceBranch} targets ${repo.mainBranch}. Task branches should target ${repo.devBranch}.`,
          evidence: { prNumber: pr.number, sourceBranch: pr.sourceBranch, targetBranch: pr.targetBranch },
        });
        count++;
      }
    }

    // huge PR flag
    if ((pr.changedFiles ?? 0) > 10 || (pr.additions ?? 0) + (pr.deletions ?? 0) > 500) {
      await createFinding({
        repositoryId,
        sprintId,
        severity: "info",
        category: "review",
        title: "Large PR",
        detail: `PR #${pr.number} has ${pr.changedFiles} changed files and ${(pr.additions ?? 0) + (pr.deletions ?? 0)} total line changes. Large PRs are harder to review.`,
        evidence: { prNumber: pr.number, changedFiles: pr.changedFiles, additions: pr.additions, deletions: pr.deletions },
      });
      count++;
    }
  }

  return ok({ findingsCount: count });
}

export async function getFindings(repositoryId: string, sprintId?: string) {
  return getFindingsByRepo(repositoryId, sprintId);
}
