import { prisma } from "./prismaClient.js";
import { ok, err, type Result } from "../domain/result.js";

export type CreateRepoInput = {
  owner: string;
  name: string;
  mainBranch?: string;
  devBranch?: string;
  teamMembers?: { githubLogin: string; displayName: string }[];
};

export async function createOrUpdateRepo(
  input: CreateRepoInput
): Promise<Result<{ id: string }>> {
  try {
    const repo = await prisma.repository.upsert({
      where: { owner_name: { owner: input.owner, name: input.name } },
      create: {
        owner: input.owner,
        name: input.name,
        mainBranch: input.mainBranch ?? "main",
        devBranch: input.devBranch ?? "dev",
      },
      update: {
        mainBranch: input.mainBranch ?? "main",
        devBranch: input.devBranch ?? "dev",
      },
    });

    if (input.teamMembers) {
      for (const m of input.teamMembers) {
        await prisma.teamMember.upsert({
          where: {
            repositoryId_githubLogin: {
              repositoryId: repo.id,
              githubLogin: m.githubLogin,
            },
          },
          create: {
            repositoryId: repo.id,
            githubLogin: m.githubLogin,
            displayName: m.displayName,
          },
          update: { displayName: m.displayName },
        });
      }
    }

    return ok({ id: repo.id });
  } catch (e) {
    return err({ code: "DB_ERROR", message: String(e) });
  }
}

export async function listRepos() {
  return prisma.repository.findMany({
    include: { teamMembers: true, sprints: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRepoById(id: string) {
  return prisma.repository.findUnique({
    where: { id },
    include: { teamMembers: true, sprints: true, branches: true },
  });
}

export async function updateRepo(
  id: string,
  data: Partial<{ mainBranch: string; devBranch: string }>
) {
  return prisma.repository.update({ where: { id }, data });
}
