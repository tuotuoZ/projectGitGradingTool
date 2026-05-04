import type { Request, Response } from "express";
import { getAuthors, mergeAuthors, unmergeAuthor } from "../services/authorService.js";

export async function listAuthors(req: Request, res: Response) {
  const result = await getAuthors(req.params.repoId);
  if (!result.ok) return res.status(404).json({ error: result.error });
  res.json(result.value);
}

export async function postMerge(req: Request, res: Response) {
  const { aliasKey, canonicalLogin } = req.body as { aliasKey: string; canonicalLogin: string };
  const result = await mergeAuthors(req.params.repoId, aliasKey, canonicalLogin);
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.status(201).json(result.value);
}

export async function deleteMergeEntry(req: Request, res: Response) {
  const result = await unmergeAuthor(req.params.repoId, decodeURIComponent(req.params.aliasKey));
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.json(result.value);
}
