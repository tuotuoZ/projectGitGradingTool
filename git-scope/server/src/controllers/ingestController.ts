import type { Request, Response } from "express";
import { ingestRepository, getIngestionRuns } from "../services/githubIngestService.js";
import { runHygieneAnalysis } from "../services/hygieneAnalysisService.js";

export async function postIngest(req: Request, res: Response) {
  const { repoId } = req.params;
  const { sprintId } = req.body as { sprintId?: string };

  const result = await ingestRepository(repoId, sprintId);
  if (!result.ok) return res.status(500).json({ error: result.error });

  // run hygiene analysis immediately after ingest
  await runHygieneAnalysis(repoId, sprintId);

  res.json(result.value);
}

export async function listIngestionRuns(req: Request, res: Response) {
  const runs = await getIngestionRuns(req.params.repoId);
  res.json(runs);
}
