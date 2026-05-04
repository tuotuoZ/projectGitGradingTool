import { prisma } from "./prismaClient.js";

export type CreateFindingInput = {
  repositoryId: string;
  sprintId?: string;
  severity: string;
  category: string;
  title: string;
  detail: string;
  evidence: unknown;
};

export async function clearFindings(repositoryId: string, sprintId?: string) {
  await prisma.hygieneFinding.deleteMany({
    where: { repositoryId, ...(sprintId ? { sprintId } : {}) },
  });
}

export async function createFinding(input: CreateFindingInput) {
  return prisma.hygieneFinding.create({
    data: {
      repositoryId: input.repositoryId,
      sprintId: input.sprintId,
      severity: input.severity,
      category: input.category,
      title: input.title,
      detail: input.detail,
      evidenceJson: JSON.stringify(input.evidence),
    },
  });
}

export async function getFindingsByRepo(repositoryId: string, sprintId?: string) {
  return prisma.hygieneFinding.findMany({
    where: { repositoryId, ...(sprintId ? { sprintId } : {}) },
    orderBy: [{ severity: "asc" }, { createdAt: "asc" }],
  });
}
