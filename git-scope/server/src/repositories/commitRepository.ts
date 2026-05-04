import { prisma } from "./prismaClient.js";

export type UpsertCommitInput = {
  repositoryId: string;
  sha: string;
  message: string;
  authorLogin?: string | null;
  authorName?: string | null;
  authorEmail?: string | null;
  committedAt: Date;
  discoveredBranches: string[];
  semanticValid: boolean;
  vagueMessage: boolean;
  associatedPrNumbers?: number[];
  isPossibleDirectPush?: boolean;
};

export async function upsertCommit(input: UpsertCommitInput) {
  const trim = (v?: string | null) => v?.trim() || null;
  return prisma.commit.upsert({
    where: { repositoryId_sha: { repositoryId: input.repositoryId, sha: input.sha } },
    create: {
      repositoryId: input.repositoryId,
      sha: input.sha,
      message: input.message,
      authorLogin: trim(input.authorLogin),
      authorName: trim(input.authorName),
      authorEmail: trim(input.authorEmail),
      committedAt: input.committedAt,
      discoveredBranchesJson: JSON.stringify(input.discoveredBranches),
      semanticValid: input.semanticValid,
      vagueMessage: input.vagueMessage,
      associatedPrNumbersJson: JSON.stringify(input.associatedPrNumbers ?? []),
      isPossibleDirectPush: input.isPossibleDirectPush ?? false,
    },
    update: {
      discoveredBranchesJson: JSON.stringify(input.discoveredBranches),
      semanticValid: input.semanticValid,
      vagueMessage: input.vagueMessage,
      associatedPrNumbersJson: JSON.stringify(input.associatedPrNumbers ?? []),
      isPossibleDirectPush: input.isPossibleDirectPush ?? false,
    },
  });
}

export async function getCommitsByRepo(
  repositoryId: string,
  since?: Date,
  until?: Date
) {
  return prisma.commit.findMany({
    where: {
      repositoryId,
      ...(since || until
        ? {
            committedAt: {
              ...(since ? { gte: since } : {}),
              ...(until ? { lte: until } : {}),
            },
          }
        : {}),
    },
    orderBy: { committedAt: "asc" },
  });
}
