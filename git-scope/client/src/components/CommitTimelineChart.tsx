import { useMemo, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { CommitEntry } from "../types/dashboard";

const COLORS = [
  "#6366f1", "#f59e0b", "#10b981", "#ef4444", "#3b82f6",
  "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#84cc16",
];

type Props = {
  commits: CommitEntry[];
  sprintStart?: string;
  sprintEnd?: string;
};

type TooltipPayload = {
  payload: CommitEntry & { authorIndex: number };
};

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-xs max-w-xs">
      <p className="font-mono text-gray-500">{c.shortSha}</p>
      <p className="font-semibold mt-1 break-words">{c.message}</p>
      <p className="text-gray-500 mt-1">{c.authorDisplayName}</p>
      <p className="text-gray-400">{new Date(c.committedAt).toLocaleString()}</p>
      {c.branchNames.length > 0 && (
        <p className="text-blue-600 mt-1">Branch: {c.branchNames.join(", ")}</p>
      )}
      {c.prNumbers.length > 0 && (
        <p className="text-purple-600">PR: #{c.prNumbers.join(", #")}</p>
      )}
      {!c.semanticValid && (
        <p className="text-red-500 font-semibold mt-1">Invalid commit message</p>
      )}
      {c.possibleDirectPush && (
        <p className="text-orange-500 font-semibold">Possible direct push</p>
      )}
    </div>
  );
}

export function CommitTimelineChart({ commits, sprintStart, sprintEnd }: Props) {
  const [filterInvalid, setFilterInvalid] = useState(false);
  const [filterDirectPush, setFilterDirectPush] = useState(false);
  const [filterAuthor, setFilterAuthor] = useState("");

  const authors = useMemo(() => {
    const set = new Set(commits.map((c) => c.authorDisplayName));
    return Array.from(set).sort();
  }, [commits]);

  const filtered = useMemo(() => {
    return commits.filter((c) => {
      if (filterInvalid && c.semanticValid) return false;
      if (filterDirectPush && !c.possibleDirectPush) return false;
      if (filterAuthor && c.authorDisplayName !== filterAuthor) return false;
      return true;
    });
  }, [commits, filterInvalid, filterDirectPush, filterAuthor]);

  const authorIndexMap = useMemo(
    () => new Map(authors.map((a, i) => [a, i])),
    [authors]
  );

  const data = filtered.map((c) => ({
    ...c,
    x: new Date(c.committedAt).getTime(),
    y: authorIndexMap.get(c.authorDisplayName) ?? 0,
    authorIndex: authorIndexMap.get(c.authorDisplayName) ?? 0,
  }));

  const start = sprintStart ? new Date(sprintStart).getTime() : undefined;
  const end = sprintEnd ? new Date(sprintEnd).getTime() : undefined;

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-lg font-bold mb-3">Commit Timeline</h2>

      <div className="flex flex-wrap gap-3 mb-4 text-sm">
        <label className="flex items-center gap-1 cursor-pointer">
          <input
            type="checkbox"
            checked={filterInvalid}
            onChange={(e) => setFilterInvalid(e.target.checked)}
          />
          Show invalid only
        </label>
        <label className="flex items-center gap-1 cursor-pointer">
          <input
            type="checkbox"
            checked={filterDirectPush}
            onChange={(e) => setFilterDirectPush(e.target.checked)}
          />
          Show possible direct pushes only
        </label>
        <select
          className="border border-gray-300 rounded px-2 py-1 text-sm"
          value={filterAuthor}
          onChange={(e) => setFilterAuthor(e.target.value)}
        >
          <option value="">All authors</option>
          {authors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {data.length === 0 ? (
        <p className="text-gray-400 text-sm py-8 text-center">No commits match the current filters.</p>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(200, authors.length * 60 + 60)}>
          <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 120 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="x"
              type="number"
              domain={[start ?? "auto", end ?? "auto"]}
              scale="time"
              tickFormatter={(v) => new Date(v).toLocaleDateString()}
              name="Date"
            />
            <YAxis
              dataKey="y"
              type="number"
              domain={[-0.5, authors.length - 0.5]}
              ticks={authors.map((_, i) => i)}
              tickFormatter={(i) => authors[i] ?? ""}
              width={110}
            />
            <Tooltip content={<CustomTooltip />} />
            <Scatter data={data} shape="circle">
              {data.map((entry, idx) => {
                const color = entry.possibleDirectPush
                  ? "#f97316"
                  : !entry.semanticValid
                  ? "#ef4444"
                  : COLORS[entry.authorIndex % COLORS.length];
                return <Cell key={idx} fill={color} fillOpacity={0.85} r={6} />;
              })}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      )}

      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-orange-400" /> Possible direct push
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-red-400" /> Invalid commit message
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-full bg-indigo-400" /> Normal commit
        </span>
      </div>
    </div>
  );
}
