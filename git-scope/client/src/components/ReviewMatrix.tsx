import type { PREntry } from "../types/dashboard";

export function ReviewMatrix({ prs }: { prs: PREntry[] }) {
  const authors = Array.from(new Set(prs.map((p) => p.authorLogin).filter(Boolean))) as string[];
  const reviewers = Array.from(
    new Set(
      prs.flatMap((p) => (p.reviews ?? []).map((r) => r.reviewerLogin).filter(Boolean))
    )
  ) as string[];

  const allPeople = Array.from(new Set([...authors, ...reviewers])).sort();

  const matrix: Record<string, Record<string, number>> = {};
  for (const person of allPeople) {
    matrix[person] = {};
    for (const reviewer of allPeople) matrix[person][reviewer] = 0;
  }

  for (const pr of prs) {
    if (!pr.authorLogin) continue;
    for (const review of pr.reviews ?? []) {
      if (!review.reviewerLogin) continue;
      if (review.reviewerLogin === pr.authorLogin) continue;
      if (review.state === "APPROVED" || review.state === "COMMENTED" || review.state === "CHANGES_REQUESTED") {
        matrix[pr.authorLogin][review.reviewerLogin] =
          (matrix[pr.authorLogin][review.reviewerLogin] ?? 0) + 1;
      }
    }
  }

  if (allPeople.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-bold mb-3">Review Matrix</h2>
        <p className="text-gray-400 text-sm">No review data available.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow p-5 overflow-x-auto">
      <h2 className="text-lg font-bold mb-1">Review Matrix</h2>
      <p className="text-xs text-gray-400 mb-3">Row = PR author, Column = Reviewer. Cell = number of reviews given.</p>
      <table className="text-sm">
        <thead>
          <tr>
            <th className="text-left pr-4 pb-2 text-gray-500">Author \ Reviewer</th>
            {allPeople.map((p) => (
              <th key={p} className="px-3 pb-2 text-gray-600 font-medium text-center">
                {p}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {allPeople.map((author) => (
            <tr key={author} className="border-t border-gray-100">
              <td className="pr-4 py-2 text-gray-700 font-medium">{author}</td>
              {allPeople.map((reviewer) => {
                const count = matrix[author]?.[reviewer] ?? 0;
                const isSelf = author === reviewer;
                return (
                  <td
                    key={reviewer}
                    className={`px-3 py-2 text-center ${
                      isSelf
                        ? "bg-gray-100 text-gray-300"
                        : count > 0
                        ? "bg-green-50 text-green-700 font-semibold"
                        : "text-gray-300"
                    }`}
                  >
                    {isSelf ? "—" : count || "0"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
