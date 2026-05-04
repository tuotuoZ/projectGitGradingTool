import type { Request, Response } from "express";
import {
  addRepository,
  getAllRepositories,
  getRepository,
  patchRepository,
  addSprint,
  getSprints,
} from "../services/repoService.js";

export async function postRepo(req: Request, res: Response) {
  const result = await addRepository(req.body);
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.status(201).json(result.value);
}

export async function listRepos(_req: Request, res: Response) {
  const result = await getAllRepositories();
  if (!result.ok) return res.status(500).json({ error: result.error });
  res.json(result.value);
}

export async function getRepo(req: Request, res: Response) {
  const result = await getRepository(req.params.repoId);
  if (!result.ok) return res.status(404).json({ error: result.error });
  res.json(result.value);
}

export async function patchRepo(req: Request, res: Response) {
  const result = await patchRepository(req.params.repoId, req.body);
  if (!result.ok) return res.status(404).json({ error: result.error });
  res.json(result.value);
}

export async function postSprint(req: Request, res: Response) {
  const result = await addSprint(req.params.repoId, req.body);
  if (!result.ok) return res.status(400).json({ error: result.error });
  res.status(201).json(result.value);
}

export async function listSprints(req: Request, res: Response) {
  const result = await getSprints(req.params.repoId);
  if (!result.ok) return res.status(500).json({ error: result.error });
  res.json(result.value);
}
