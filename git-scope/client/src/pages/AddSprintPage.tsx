import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";

export function AddSprintPage() {
  const { repoId } = useParams<{ repoId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!repoId) return;
    setLoading(true);
    try {
      await api.post(`/repositories/${repoId}/sprints`, { name, startAt, endAt });
      navigate(`/repos/${repoId}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto py-10 px-4">
      <h1 className="text-xl font-bold mb-6">Add Sprint</h1>
      <form onSubmit={handleSubmit} className="space-y-4 bg-white rounded-xl shadow p-6">
        <div>
          <label className="block text-sm font-medium mb-1">Sprint name</label>
          <input
            className="w-full border rounded px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Sprint 2"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Start</label>
          <input
            type="datetime-local"
            className="w-full border rounded px-3 py-2 text-sm"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">End</label>
          <input
            type="datetime-local"
            className="w-full border rounded px-3 py-2 text-sm"
            value={endAt}
            onChange={(e) => setEndAt(e.target.value)}
            required
          />
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded text-sm"
        >
          {loading ? "Saving…" : "Save Sprint"}
        </button>
      </form>
    </div>
  );
}
