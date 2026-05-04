type Score = {
  total: number;
  branch: number;
  workflow: number;
  commitMessages: number;
  cleanCode: number;
};

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.round((value / max) * 100);
  const color = pct >= 80 ? "bg-green-500" : pct >= 50 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="mb-2">
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="font-mono font-semibold">
          {value}/{max}
        </span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full">
        <div
          className={`h-2 rounded-full ${color} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function HygieneScoreCard({ score }: { score: Score }) {
  const totalColor =
    score.total >= 80
      ? "text-green-600"
      : score.total >= 50
      ? "text-yellow-600"
      : "text-red-600";

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-lg font-bold mb-1">Git Hygiene Score</h2>
      <p className={`text-5xl font-black mb-4 ${totalColor}`}>{score.total}</p>
      <ScoreBar label="Branch Naming" value={score.branch} max={25} />
      <ScoreBar label="PR Workflow" value={score.workflow} max={30} />
      <ScoreBar label="Commit Messages" value={score.commitMessages} max={25} />
      <ScoreBar label="Clean Code" value={score.cleanCode} max={20} />
      <p className="text-xs text-gray-400 mt-3 italic">
        Diagnostic score only. Combine with demo, code quality, and peer review before grading.
      </p>
    </div>
  );
}
