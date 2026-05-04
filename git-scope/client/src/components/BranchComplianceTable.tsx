type Branch = {
  id: string;
  name: string;
  branchType: string;
  namingValid: boolean;
  headSha?: string | null;
};

export function BranchComplianceTable({ branches }: { branches: Branch[] }) {
  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-lg font-bold mb-3">Branch Compliance</h2>
      {branches.length === 0 ? (
        <p className="text-gray-400 text-sm">No branches found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-2 pr-4">Branch</th>
                <th className="pb-2 pr-4">Type</th>
                <th className="pb-2 pr-4">Naming</th>
                <th className="pb-2">Head SHA</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 font-mono text-blue-700">{b.name}</td>
                  <td className="py-2 pr-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      b.branchType === "task" ? "bg-blue-100 text-blue-700" :
                      b.branchType === "fix" ? "bg-orange-100 text-orange-700" :
                      b.branchType === "main" || b.branchType === "dev" ? "bg-gray-100 text-gray-600" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {b.branchType}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    {b.namingValid ? (
                      <span className="text-green-600 text-xs font-semibold">Valid</span>
                    ) : (
                      <span className="text-red-500 text-xs font-semibold">Invalid</span>
                    )}
                  </td>
                  <td className="py-2 font-mono text-xs text-gray-400">
                    {b.headSha?.slice(0, 7) ?? "—"}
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
