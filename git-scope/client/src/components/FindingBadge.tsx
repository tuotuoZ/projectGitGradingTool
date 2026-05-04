import type { Finding } from "../types/dashboard";

const severityStyles = {
  info: "bg-blue-100 text-blue-800 border-blue-200",
  warning: "bg-yellow-100 text-yellow-800 border-yellow-200",
  critical: "bg-red-100 text-red-800 border-red-200",
};

const severityLabel = {
  info: "Info",
  warning: "Warning",
  critical: "Critical",
};

export function FindingBadge({ finding }: { finding: Finding }) {
  const style = severityStyles[finding.severity];
  return (
    <div className={`border rounded-lg p-3 mb-2 ${style}`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xs font-bold uppercase tracking-wide">
          {severityLabel[finding.severity]}
        </span>
        <span className="text-xs text-gray-500">{finding.category}</span>
      </div>
      <p className="font-medium text-sm">{finding.title}</p>
      <p className="text-xs mt-1 opacity-80">{finding.detail}</p>
    </div>
  );
}
