import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";

type MemberRow = { githubLogin: string; displayName: string };

function parseGitHubUrl(input: string): { owner: string; name: string } | null {
  const cleaned = input.trim().replace(/\.git$/, "");
  // https://github.com/owner/repo  or  github.com/owner/repo  or  owner/repo
  const match = cleaned.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([^/]+)\/([^/]+)/) ??
                cleaned.match(/^([^/]+)\/([^/]+)$/);
  if (!match) return null;
  return { owner: match[1], name: match[2] };
}

export function RepoSetupPage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [mainBranch, setMainBranch] = useState("main");
  const [devBranch, setDevBranch] = useState("dev");
  const [members, setMembers] = useState<MemberRow[]>([{ githubLogin: "", displayName: "" }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleUrlChange(val: string) {
    setRepoUrl(val);
    setUrlError(val && !parseGitHubUrl(val) ? "Enter a GitHub URL or owner/repo" : "");
  }

  function addMember() {
    setMembers([...members, { githubLogin: "", displayName: "" }]);
  }

  function updateMember(i: number, field: keyof MemberRow, value: string) {
    setMembers(members.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  }

  function removeMember(i: number) {
    setMembers(members.filter((_, idx) => idx !== i));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseGitHubUrl(repoUrl);
    if (!parsed) {
      setUrlError("Enter a GitHub URL like https://github.com/owner/repo");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const repo = await api.post<{ id: string }>("/repositories", {
        owner: parsed.owner,
        name: parsed.name,
        mainBranch,
        devBranch,
        teamMembers: members.filter((m) => m.githubLogin.trim()),
      });
      navigate(`/repos/${repo.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  const parsed = parseGitHubUrl(repoUrl);

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold mb-6">Add Repository</h1>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-sm text-yellow-800">
        This dashboard provides evidence for Git workflow review. It should not be used as a fully
        automated grade. Combine this evidence with the demo, code quality, and peer review.
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium mb-1">GitHub Repository URL</label>
          <input
            className={`w-full border rounded px-3 py-2 text-sm font-mono ${urlError ? "border-red-400" : ""}`}
            value={repoUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="https://github.com/umass-cs-326/team-event-board"
            required
            autoFocus
          />
          {urlError && <p className="text-red-500 text-xs mt-1">{urlError}</p>}
          {parsed && !urlError && (
            <p className="text-green-600 text-xs mt-1">
              owner: <strong>{parsed.owner}</strong> · repo: <strong>{parsed.name}</strong>
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Main branch</label>
            <input
              className="w-full border rounded px-3 py-2 text-sm"
              value={mainBranch}
              onChange={(e) => setMainBranch(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Dev branch</label>
            <input
              className="w-full border rounded px-3 py-2 text-sm"
              value={devBranch}
              onChange={(e) => setDevBranch(e.target.value)}
            />
          </div>
        </div>

        <hr />
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-700">Team Members <span className="font-normal text-gray-400 text-sm">(optional)</span></h2>
          <button
            type="button"
            onClick={addMember}
            className="text-sm text-blue-600 hover:underline"
          >
            + Add member
          </button>
        </div>

        {members.map((m, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input
              className="flex-1 border rounded px-3 py-2 text-sm"
              placeholder="GitHub login"
              value={m.githubLogin}
              onChange={(e) => updateMember(i, "githubLogin", e.target.value)}
            />
            <input
              className="flex-1 border rounded px-3 py-2 text-sm"
              placeholder="Display name"
              value={m.displayName}
              onChange={(e) => updateMember(i, "displayName", e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeMember(i)}
              className="text-red-400 hover:text-red-600 text-sm"
            >
              ✕
            </button>
          </div>
        ))}

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading || !!urlError}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded text-sm disabled:opacity-50"
        >
          {loading ? "Saving…" : "Save & Continue"}
        </button>
      </form>
    </div>
  );
}
