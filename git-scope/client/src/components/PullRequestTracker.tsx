import { useState } from "react";
import type { PREntry } from "../types/dashboard";

const flagLabels: Record<string, string> = {
  "invalid-source-branch": "Invalid branch",
  "target-should-be-dev": "Should target dev",
  "self-merged-no-approval": "Self-merged",
  "no-approval": "No approval",
  "huge-pr": "Large PR",
};

function FlagPill({ flag }: { flag: string }) {
  const label = flagLabels[flag] ?? flag;
  const color =
    flag === "self-merged-no-approval"
      ? "bg-red-100 text-red-700"
      : flag === "no-approval" || flag === "invalid-source-branch"
      ? "bg-yellow-100 text-yellow-700"
      : "bg-gray-100 text-gray-600";
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${color} mr-1`}>{label}</span>
  );
}

export function PullRequestTracker({ prs }: { prs: PREntry[] }) {
  const [filter, setFilter] = useState("");

  const filtered = prs.filter((p) => {
    if (!filter) return true;
    if (filter === "missing-approval") return !p.hasExternalApproval && p.mergedAt !== null;
    if (filter === "self-merged") return p.selfMergedWithoutApproval;
    if (filter === "invalid-branch") return !p.sourceBranch.startsWith("task/") && !p.sourceBranch.startsWith("fix/") && p.sourceBranch !== "dev" && p.sourceBranch !== "main";
    if (filter === "unmerged") return p.mergedAt === null;
    return true;
  });

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Pull Requests</h2>
        <select
          className="border border-gray-300 rounded px-2 py-1 text-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All</option>
          <option value="missing-approval">Missing approval</option>
          <option value="self-merged">Self-merged</option>
          <option value="invalid-branch">Invalid source branch</option>
          <option value="unmerged">Unmerged</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-400 text-sm text-center py-6">No pull requests match the filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-2 pr-3">#</th>
                <th className="pb-2 pr-3">Title</th>
                <th className="pb-2 pr-3">Author</th>
                <th className="pb-2 pr-3">Source</th>
                <th className="pb-2 pr-3">Target</th>
                <th className="pb-2 pr-3">State</th>
                <th className="pb-2">Flags</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pr) => (
                <tr key={pr.number} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-3 font-mono text-gray-500">#{pr.number}</td>
                  <td className="py-2 pr-3 max-w-xs truncate" title={pr.title}>
                    {pr.title}
                  </td>
                  <td className="py-2 pr-3 text-gray-600">{pr.authorLogin ?? "—"}</td>
                  <td className="py-2 pr-3 font-mono text-xs text-blue-700">{pr.sourceBranch}</td>
                  <td className="py-2 pr-3 font-mono text-xs text-purple-700">{pr.targetBranch}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        pr.mergedAt
                          ? "bg-purple-100 text-purple-700"
                          : pr.state === "open"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {pr.mergedAt ? "merged" : pr.state}
                    </span>
                  </td>
                  <td className="py-2">
                    {pr.flags.map((f) => (
                      <FlagPill key={f} flag={f} />
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
