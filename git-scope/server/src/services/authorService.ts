import { ok, err, type Result } from "../domain/result.js";
import {
  getDiscoveredAuthors,
  listMerges,
  createMerge,
  deleteMerge,
  type DiscoveredAuthor,
} from "../repositories/authorRepository.js";
import { prisma } from "../repositories/prismaClient.js";

export async function getAuthors(repositoryId: string): Promise<Result<{
  authors: DiscoveredAuthor[];
  merges: { id: string; aliasKey: string; canonicalLogin: string }[];
}>> {
  const repo = await prisma.repository.findUnique({ where: { id: repositoryId } });
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });

  const [authors, merges] = await Promise.all([
    getDiscoveredAuthors(repositoryId),
    listMerges(repositoryId),
  ]);

  return ok({ authors, merges });
}

export async function mergeAuthors(
  repositoryId: string,
  aliasKey: string,
  canonicalLogin: string
): Promise<Result<unknown>> {
  if (!aliasKey || !canonicalLogin) {
    return err({ code: "VALIDATION_ERROR", message: "aliasKey and canonicalLogin are required" });
  }
  if (aliasKey === canonicalLogin) {
    return err({ code: "VALIDATION_ERROR", message: "Cannot merge an author with themselves" });
  }
  const repo = await prisma.repository.findUnique({ where: { id: repositoryId } });
  if (!repo) return err({ code: "NOT_FOUND", message: "Repository not found" });

  const merge = await createMerge(repositoryId, aliasKey, canonicalLogin);
  return ok(merge);
}

export async function unmergeAuthor(
  repositoryId: string,
  aliasKey: string
): Promise<Result<unknown>> {
  await deleteMerge(repositoryId, aliasKey);
  return ok({ deleted: true });
}
