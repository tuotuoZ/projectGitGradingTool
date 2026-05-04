import express from "express";
import cors from "cors";
import repoRoutes from "./routes/repoRoutes.js";
import ingestRoutes from "./routes/ingestRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/repositories", repoRoutes);
app.use("/api/repositories/:repoId", ingestRoutes);
app.use("/api/repositories/:repoId", dashboardRoutes);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: err.message } });
  }
);

export default app;
