import { prisma } from "./prismaClient.js";

export type DiscoveredAuthor = {
  key: string;       // the identifier (login, name, or email)
  kind: "login" | "name" | "email";
  commitCount: number;
};

/** All distinct author identifiers found in commits for a repo. */
export async function getDiscoveredAuthors(repositoryId: string): Promise<DiscoveredAuthor[]> {
  const commits = await prisma.commit.findMany({
    where: { repositoryId },
    select: { authorLogin: true, authorName: true, authorEmail: true },
  });

  const counts = new Map<string, { kind: "login" | "name" | "email"; count: number }>();

  for (const c of commits) {
    if (c.authorLogin) {
      const e = counts.get(c.authorLogin);
      counts.set(c.authorLogin, { kind: "login", count: (e?.count ?? 0) + 1 });
    } else if (c.authorName) {
      const key = c.authorName;
      const e = counts.get(key);
      counts.set(key, { kind: "name", count: (e?.count ?? 0) + 1 });
    }
    if (c.authorEmail) {
      const e = counts.get(c.authorEmail);
      // only add email if no login/name already covers this slot
      if (!e) counts.set(c.authorEmail, { kind: "email", count: 1 });
      else counts.set(c.authorEmail, { kind: e.kind === "email" ? "email" : e.kind, count: e.count + 1 });
    }
  }

  return Array.from(counts.entries())
    .map(([key, { kind, count }]) => ({ key, kind, commitCount: count }))
    .sort((a, b) => b.commitCount - a.commitCount);
}

/** All active merges for a repo, as a Map<aliasKey → canonicalLogin>. */
export async function getMergeMap(repositoryId: string): Promise<Map<string, string>> {
  const merges = await prisma.authorMerge.findMany({ where: { repositoryId } });
  return new Map(merges.map((m) => [m.aliasKey, m.canonicalLogin]));
}

export async function listMerges(repositoryId: string) {
  return prisma.authorMerge.findMany({
    where: { repositoryId },
    orderBy: { canonicalLogin: "asc" },
  });
}

export async function createMerge(repositoryId: string, aliasKey: string, canonicalLogin: string) {
  return prisma.authorMerge.upsert({
    where: { repositoryId_aliasKey: { repositoryId, aliasKey } },
    create: { repositoryId, aliasKey, canonicalLogin },
    update: { canonicalLogin },
  });
}

export async function deleteMerge(repositoryId: string, aliasKey: string) {
  return prisma.authorMerge.deleteMany({
    where: { repositoryId, aliasKey },
  });
}
