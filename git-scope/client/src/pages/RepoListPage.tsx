import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Repository } from "../types/dashboard";

export function RepoListPage() {
  const [repos, setRepos] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Repository[]>("/repositories")
      .then(setRepos)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Repositories</h1>
        <Link
          to="/repos/new"
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded text-sm"
        >
          + Add Repository
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading…</p>
      ) : repos.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-10 text-center">
          <p className="text-gray-400 mb-4">No repositories yet.</p>
          <Link to="/repos/new" className="text-blue-600 hover:underline">
            Add your first repository
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {repos.map((r) => (
            <Link
              key={r.id}
              to={`/repos/${r.id}`}
              className="block bg-white rounded-xl shadow p-5 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-blue-700">
                    {r.owner}/{r.name}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {r.teamMembers?.length ?? 0} members · {r.sprints?.length ?? 0} sprints
                  </p>
                </div>
                <span className="text-gray-300 text-xl">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
