import type { CommitEntry } from "../types/dashboard";

export function CommitMessageTable({ commits }: { commits: CommitEntry[] }) {
  const invalid = commits.filter((c) => !c.semanticValid || c.possibleDirectPush);

  if (invalid.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-bold mb-2">Commit Messages</h2>
        <p className="text-green-600 text-sm">All commit messages are valid.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-lg font-bold mb-3">
        Flagged Commits{" "}
        <span className="text-sm font-normal text-gray-400">({invalid.length})</span>
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="pb-2 pr-3">SHA</th>
              <th className="pb-2 pr-3">Message</th>
              <th className="pb-2 pr-3">Author</th>
              <th className="pb-2 pr-3">Date</th>
              <th className="pb-2">Flags</th>
            </tr>
          </thead>
          <tbody>
            {invalid.map((c) => (
              <tr key={c.sha} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-2 pr-3 font-mono text-gray-400 text-xs">{c.shortSha}</td>
                <td className="py-2 pr-3 max-w-xs truncate" title={c.message}>
                  {c.message}
                </td>
                <td className="py-2 pr-3 text-gray-600">{c.authorDisplayName}</td>
                <td className="py-2 pr-3 text-xs text-gray-400">
                  {new Date(c.committedAt).toLocaleDateString()}
                </td>
                <td className="py-2">
                  {!c.semanticValid && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 mr-1">
                      Bad message
                    </span>
                  )}
                  {c.possibleDirectPush && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                      Direct push?
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
