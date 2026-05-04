import { Router } from "express";
import {
  postRepo,
  listRepos,
  getRepo,
  patchRepo,
  postSprint,
  listSprints,
} from "../controllers/repoController.js";
import {
  listAuthors,
  postMerge,
  deleteMergeEntry,
} from "../controllers/authorController.js";

const router = Router();

router.post("/", postRepo);
router.get("/", listRepos);
router.get("/:repoId", getRepo);
router.patch("/:repoId", patchRepo);
router.post("/:repoId/sprints", postSprint);
router.get("/:repoId/sprints", listSprints);
router.get("/:repoId/authors", listAuthors);
router.post("/:repoId/authors/merge", postMerge);
router.delete("/:repoId/authors/merge/:aliasKey", deleteMergeEntry);

export default router;
