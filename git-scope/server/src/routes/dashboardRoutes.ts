import { Router } from "express";
import {
  dashboard,
  commits,
  pullRequests,
  findings,
  studentProfile,
  exportCsv,
} from "../controllers/dashboardController.js";

const router = Router({ mergeParams: true });

router.get("/dashboard", dashboard);
router.get("/commits", commits);
router.get("/pull-requests", pullRequests);
router.get("/findings", findings);
router.get("/students/:githubLogin", studentProfile);
router.get("/export.csv", exportCsv);

export default router;
