import { prisma } from "./prismaClient.js";

export type UpsertBranchInput = {
  repositoryId: string;
  name: string;
  headSha?: string;
  branchType: string;
  namingValid: boolean;
};

export async function upsertBranch(input: UpsertBranchInput) {
  const now = new Date();
  return prisma.branch.upsert({
    where: { repositoryId_name: { repositoryId: input.repositoryId, name: input.name } },
    create: {
      repositoryId: input.repositoryId,
      name: input.name,
      headSha: input.headSha,
      branchType: input.branchType,
      namingValid: input.namingValid,
      firstSeenAt: now,
      lastSeenAt: now,
    },
    update: {
      headSha: input.headSha,
      branchType: input.branchType,
      namingValid: input.namingValid,
      lastSeenAt: now,
    },
  });
}

export async function getBranchesByRepo(repositoryId: string) {
  return prisma.branch.findMany({ where: { repositoryId } });
}
