import { ok, err, type Result } from "../domain/result.js";
import {
  createOrUpdateRepo,
  listRepos,
  getRepoById,
  updateRepo,
  type CreateRepoInput,
} from "../repositories/repoRepository.js";
import { prisma } from "../repositories/prismaClient.js";

export async function addRepository(input: CreateRepoInput): Promise<Result<{ id: string }>> {
  if (!input.owner || !input.name) {
    return err({ code: "VALIDATION_ERROR", message: "owner and name are required" });
  }
  return createOrUpdateRepo(input);
}

export async function getAllRepositories() {
  return ok(await listRepos());
}

export async function getRepository(id: string): Promise<Result<unknown>> {
  const repo = await getRepoById(id);
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });
  return ok(repo);
}

export async function patchRepository(
  id: string,
  data: Partial<{ mainBranch: string; devBranch: string }>
): Promise<Result<unknown>> {
  try {
    const updated = await updateRepo(id, data);
    return ok(updated);
  } catch {
    return err({ code: "NOT_FOUND", message: "Repository not found" });
  }
}

export async function addSprint(
  repositoryId: string,
  input: { name: string; startAt: string; endAt: string }
): Promise<Result<unknown>> {
  const repo = await getRepoById(repositoryId);
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });
  try {
    const sprint = await prisma.sprint.create({
      data: {
        repositoryId,
        name: input.name,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
      },
    });
    return ok(sprint);
  } catch (e) {
    return err({ code: "DB_ERROR", message: String(e) });
  }
}

export async function getSprints(repositoryId: string): Promise<Result<unknown>> {
  const sprints = await prisma.sprint.findMany({
    where: { repositoryId },
    orderBy: { startAt: "asc" },
  });
  return ok(sprints);
}
