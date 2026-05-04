import { Router } from "express";
import { postIngest, listIngestionRuns } from "../controllers/ingestController.js";

const router = Router({ mergeParams: true });

router.post("/ingest", postIngest);
router.get("/ingestion-runs", listIngestionRuns);

export default router;
