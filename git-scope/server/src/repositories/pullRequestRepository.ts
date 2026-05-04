import { prisma } from "./prismaClient.js";

export type UpsertPRInput = {
  repositoryId: string;
  number: number;
  title: string;
  authorLogin?: string | null;
  state: string;
  sourceBranch: string;
  targetBranch: string;
  createdAt: Date;
  updatedAt?: Date | null;
  closedAt?: Date | null;
  mergedAt?: Date | null;
  mergedByLogin?: string | null;
  additions?: number | null;
  deletions?: number | null;
  changedFiles?: number | null;
  hasExternalApproval?: boolean;
  selfMergedWithoutApproval?: boolean;
  targetValid?: boolean;
  sourceBranchValid?: boolean;
};

export async function upsertPR(input: UpsertPRInput) {
  return prisma.pullRequest.upsert({
    where: { repositoryId_number: { repositoryId: input.repositoryId, number: input.number } },
    create: {
      repositoryId: input.repositoryId,
      number: input.number,
      title: input.title,
      authorLogin: input.authorLogin,
      state: input.state,
      sourceBranch: input.sourceBranch,
      targetBranch: input.targetBranch,
      createdAt: input.createdAt,
      updatedAt: input.updatedAt,
      closedAt: input.closedAt,
      mergedAt: input.mergedAt,
      mergedByLogin: input.mergedByLogin,
      additions: input.additions,
      deletions: input.deletions,
      changedFiles: input.changedFiles,
      hasExternalApproval: input.hasExternalApproval ?? false,
      selfMergedWithoutApproval: input.selfMergedWithoutApproval ?? false,
      targetValid: input.targetValid ?? true,
      sourceBranchValid: input.sourceBranchValid ?? true,
    },
    update: {
      title: input.title,
      state: input.state,
      updatedAt: input.updatedAt,
      closedAt: input.closedAt,
      mergedAt: input.mergedAt,
      mergedByLogin: input.mergedByLogin,
      additions: input.additions,
      deletions: input.deletions,
      changedFiles: input.changedFiles,
      hasExternalApproval: input.hasExternalApproval ?? false,
      selfMergedWithoutApproval: input.selfMergedWithoutApproval ?? false,
      targetValid: input.targetValid ?? true,
      sourceBranchValid: input.sourceBranchValid ?? true,
    },
  });
}

export async function upsertPRReviews(
  prId: string,
  reviews: { reviewerLogin?: string | null; state: string; submittedAt?: Date | null; bodySnippet?: string }[]
) {
  await prisma.pullRequestReview.deleteMany({ where: { pullRequestId: prId } });
  if (reviews.length === 0) return;
  await prisma.pullRequestReview.createMany({
    data: reviews.map((r) => ({
      pullRequestId: prId,
      reviewerLogin: r.reviewerLogin,
      state: r.state,
      submittedAt: r.submittedAt,
      bodySnippet: r.bodySnippet?.slice(0, 200),
    })),
  });
}

export async function upsertPRFiles(
  prId: string,
  files: { path: string; status: string; additions: number; deletions: number; changes: number; inferredLayer: string }[]
) {
  await prisma.pullRequestFile.deleteMany({ where: { pullRequestId: prId } });
  if (files.length === 0) return;
  await prisma.pullRequestFile.createMany({
    data: files.map((f) => ({ ...f, pullRequestId: prId })),
  });
}

export async function getPRsByRepo(repositoryId: string, since?: Date, until?: Date) {
  return prisma.pullRequest.findMany({
    where: {
      repositoryId,
      ...(since || until
        ? {
            createdAt: {
              ...(since ? { gte: since } : {}),
              ...(until ? { lte: until } : {}),
            },
          }
        : {}),
    },
    include: { reviews: true, files: true },
    orderBy: { createdAt: "asc" },
  });
}
