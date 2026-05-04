import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";
import type { DashboardSummary, Repository } from "../types/dashboard";
import { HygieneScoreCard } from "../components/HygieneScoreCard";
import { CommitTimelineChart } from "../components/CommitTimelineChart";
import { PullRequestTracker } from "../components/PullRequestTracker";
import { ReviewMatrix } from "../components/ReviewMatrix";
import { BranchComplianceTable } from "../components/BranchComplianceTable";
import { CommitMessageTable } from "../components/CommitMessageTable";
import { FindingBadge } from "../components/FindingBadge";
import { AuthorMergePanel } from "../components/AuthorMergePanel";

type Branch = {
  id: string;
  name: string;
  branchType: string;
  namingValid: boolean;
  headSha?: string | null;
};

function StatCard({
  label,
  value,
  color = "text-gray-900",
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <div className="bg-white rounded-xl shadow p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-black mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function buildQuery(since: string, until: string) {
  const params = new URLSearchParams();
  if (since) params.set("since", new Date(since).toISOString());
  if (until) {
    // set until to end-of-day so an inclusive date range works naturally
    const d = new Date(until);
    d.setHours(23, 59, 59, 999);
    params.set("until", d.toISOString());
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function SprintDashboardPage() {
  const { repoId } = useParams<{ repoId: string }>();
  const [repo, setRepo] = useState<Repository | null>(null);
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [ingesting, setIngesting] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!repoId) return;
    api
      .get<Repository & { branches?: Branch[] }>(`/repositories/${repoId}`)
      .then((r) => {
        setRepo(r);
        if (r.branches) setBranches(r.branches);
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
  }, [repoId]);

  const loadDashboard = useCallback(() => {
    if (!repoId) return;
    const qs = buildQuery(since, until);
    api
      .get<DashboardSummary>(`/repositories/${repoId}/dashboard${qs}`)
      .then(setDashboard)
      .catch(() => setDashboard(null));
  }, [repoId, since, until]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleIngest() {
    if (!repoId) return;
    setIngesting(true);
    setError("");
    try {
      await api.post(`/repositories/${repoId}/ingest`, {});
      loadDashboard();
    } catch (e) {
      setError(String(e));
    } finally {
      setIngesting(false);
    }
  }

  function clearDates() {
    setSince("");
    setUntil("");
  }

  if (loading) return <div className="p-10 text-gray-400">Loading…</div>;
  if (!repo) return <div className="p-10 text-red-500">Repository not found.</div>;

  const qs = buildQuery(since, until);
  const hasDateFilter = since || until;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {repo.owner}/{repo.name}
          </h1>
          <p className="text-gray-500 text-sm">Git Hygiene Dashboard</p>
        </div>

        <div className="flex flex-wrap gap-3 items-end">
          {/* Date range pickers */}
          <div className="flex items-end gap-2 bg-white border rounded-lg px-3 py-2 shadow-sm">
            <div>
              <label className="block text-xs text-gray-500 mb-1">From</label>
              <input
                type="date"
                className="text-sm border-0 p-0 focus:outline-none"
                value={since}
                onChange={(e) => setSince(e.target.value)}
              />
            </div>
            <span className="text-gray-300 pb-0.5">—</span>
            <div>
              <label className="block text-xs text-gray-500 mb-1">To</label>
              <input
                type="date"
                className="text-sm border-0 p-0 focus:outline-none"
                value={until}
                onChange={(e) => setUntil(e.target.value)}
              />
            </div>
            {hasDateFilter && (
              <button
                onClick={clearDates}
                className="text-xs text-gray-400 hover:text-gray-700 pb-0.5 ml-1"
                title="Clear date filter"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={handleIngest}
            disabled={ingesting}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded disabled:opacity-50"
          >
            {ingesting ? "Ingesting…" : "Refresh Data"}
          </button>

          <a
            href={`/api/repositories/${repoId}/export.csv${qs}`}
            className="text-sm border rounded px-3 py-2 hover:bg-gray-50 bg-white shadow-sm"
          >
            Export CSV
          </a>
        </div>
      </div>

      {hasDateFilter && (
        <div className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-3 py-2">
          Showing data from {since || "the beginning"} to {until || "now"}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {dashboard ? (
        <>
          {/* Score + stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <div className="col-span-2 md:col-span-2">
              <HygieneScoreCard score={dashboard.score} />
            </div>
            <StatCard label="Commits" value={dashboard.totals.commits} />
            <StatCard label="Pull Requests" value={dashboard.totals.pullRequests} />
            <StatCard label="Reviews" value={dashboard.totals.reviews} />
            <StatCard
              label="Direct Push?"
              value={dashboard.byStudent.reduce((s, st) => s + st.possibleDirectPushes, 0)}
              color={
                dashboard.byStudent.reduce((s, st) => s + st.possibleDirectPushes, 0) > 0
                  ? "text-red-500"
                  : "text-green-600"
              }
            />
            <StatCard
              label="Findings"
              value={dashboard.totals.findings}
              color={dashboard.totals.findings > 0 ? "text-yellow-600" : "text-green-600"}
            />
          </div>

          {/* Student contribution table */}
          <div className="bg-white rounded-xl shadow p-5">
            <h2 className="text-lg font-bold mb-3">Student Contributions</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2 pr-4">Student</th>
                    <th className="pb-2 pr-4">Commits</th>
                    <th className="pb-2 pr-4">Valid Msgs</th>
                    <th className="pb-2 pr-4">Invalid Msgs</th>
                    <th className="pb-2 pr-4">PRs Opened</th>
                    <th className="pb-2 pr-4">PRs Reviewed</th>
                    <th className="pb-2 pr-4">Approvals Given</th>
                    <th className="pb-2">Direct Push?</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.byStudent.map((s) => (
                    <tr key={s.githubLogin} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 pr-4">
                        <Link
                          to={`/repos/${repoId}/students/${s.githubLogin}${qs}`}
                          className="text-blue-600 hover:underline font-medium"
                        >
                          {s.displayName}
                        </Link>
                        <span className="text-gray-400 text-xs ml-1">@{s.githubLogin}</span>
                      </td>
                      <td className="py-2 pr-4">{s.commits}</td>
                      <td className="py-2 pr-4 text-green-600">{s.validCommitMessages}</td>
                      <td
                        className={`py-2 pr-4 ${s.invalidCommitMessages > 0 ? "text-red-500 font-semibold" : ""}`}
                      >
                        {s.invalidCommitMessages}
                      </td>
                      <td className="py-2 pr-4">{s.prsOpened}</td>
                      <td className="py-2 pr-4">{s.prsReviewed}</td>
                      <td className="py-2 pr-4">{s.approvalsGiven}</td>
                      <td
                        className={`py-2 ${s.possibleDirectPushes > 0 ? "text-red-500 font-semibold" : "text-gray-400"}`}
                      >
                        {s.possibleDirectPushes > 0 ? s.possibleDirectPushes : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400 mt-2 italic">
              Commit count and lines changed are imperfect measures. Combine with demo and code
              quality.
            </p>
          </div>

          {/* Author identity merging */}
          <AuthorMergePanel repoId={repoId!} onMergeChange={loadDashboard} />

          {/* Commit timeline */}
          <CommitTimelineChart
            commits={dashboard.commitTimeline}
            sprintStart={since ? new Date(since).toISOString() : undefined}
            sprintEnd={until ? new Date(until).toISOString() : undefined}
          />

          {/* PRs */}
          <PullRequestTracker prs={dashboard.pullRequests} />

          {/* Review matrix */}
          <ReviewMatrix prs={dashboard.pullRequests} />

          {/* Branch compliance */}
          <BranchComplianceTable branches={branches} />

          {/* Flagged commits */}
          <CommitMessageTable commits={dashboard.commitTimeline} />

          {/* Findings */}
          {dashboard.findings.length > 0 && (
            <div className="bg-white rounded-xl shadow p-5">
              <h2 className="text-lg font-bold mb-3">
                Hygiene Findings{" "}
                <span className="text-sm font-normal text-gray-400">
                  ({dashboard.findings.length})
                </span>
              </h2>
              {dashboard.findings.map((f, i) => (
                <FindingBadge key={i} finding={f} />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-xl shadow p-10 text-center">
          <p className="text-gray-400 mb-4">No data yet. Run ingestion to fetch GitHub data.</p>
          <button
            onClick={handleIngest}
            disabled={ingesting}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded"
          >
            {ingesting ? "Ingesting…" : "Fetch Repository Data"}
          </button>
        </div>
      )}
    </div>
  );
}
