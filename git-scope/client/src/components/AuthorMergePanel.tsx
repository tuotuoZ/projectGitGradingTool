import { useEffect, useState, useCallback } from "react";
import { api } from "../api/client";

type DiscoveredAuthor = {
  key: string;
  kind: "login" | "name" | "email";
  commitCount: number;
};

type MergeEntry = {
  id: string;
  aliasKey: string;
  canonicalLogin: string;
};

type AuthorData = {
  authors: DiscoveredAuthor[];
  merges: MergeEntry[];
};

type Props = {
  repoId: string;
  onMergeChange: () => void; // called after any merge/unmerge so parent reloads dashboard
};

const kindLabel: Record<string, string> = {
  login: "GitHub login",
  name: "commit name",
  email: "email",
};

const kindColor: Record<string, string> = {
  login: "bg-blue-100 text-blue-700",
  name: "bg-purple-100 text-purple-700",
  email: "bg-gray-100 text-gray-600",
};

export function AuthorMergePanel({ repoId, onMergeChange }: Props) {
  const [data, setData] = useState<AuthorData | null>(null);
  const [alias, setAlias] = useState("");
  const [canonical, setCanonical] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    api.get<AuthorData>(`/repositories/${repoId}/authors`).then(setData).catch(() => {});
  }, [repoId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  async function handleMerge() {
    if (!alias || !canonical || alias === canonical) return;
    setSaving(true);
    setError("");
    try {
      await api.post(`/repositories/${repoId}/authors/merge`, {
        aliasKey: alias,
        canonicalLogin: canonical,
      });
      setAlias("");
      setCanonical("");
      load();
      onMergeChange();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleUnmerge(aliasKey: string) {
    try {
      await api.get(`/repositories/${repoId}/authors`); // warmup — actual call below
      const res = await fetch(`/api/repositories/${repoId}/authors/merge/${encodeURIComponent(aliasKey)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      load();
      onMergeChange();
    } catch (e) {
      setError(String(e));
    }
  }

  // all authors not currently acting as an alias (they can be merge targets)
  const mergedAliasKeys = new Set(data?.merges.map((m) => m.aliasKey) ?? []);
  const availableAuthors = data?.authors ?? [];
  const canonicalOptions = availableAuthors.filter((a) => !mergedAliasKeys.has(a.key));

  // group merges by canonical login for display
  const mergesByCanonical = new Map<string, MergeEntry[]>();
  for (const m of data?.merges ?? []) {
    const group = mergesByCanonical.get(m.canonicalLogin) ?? [];
    group.push(m);
    mergesByCanonical.set(m.canonicalLogin, group);
  }

  return (
    <div className="bg-white rounded-xl shadow">
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <div>
          <span className="font-bold text-gray-800">Author Identity Merging</span>
          {data && data.merges.length > 0 && (
            <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              {data.merges.length} active
            </span>
          )}
        </div>
        <span className="text-gray-400 text-sm">{open ? "▲ collapse" : "▼ expand"}</span>
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">
            If a student committed using multiple GitHub accounts or different git identities,
            merge their alternate identity into their primary one so all contributions are counted together.
          </p>

          {/* Merge form */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Merge an identity</h3>
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-48">
                <label className="block text-xs text-gray-500 mb-1">Alias (secondary identity)</label>
                <select
                  className="w-full border rounded px-3 py-2 text-sm"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                >
                  <option value="">— select alias —</option>
                  {availableAuthors
                    .filter((a) => a.key !== canonical)
                    .map((a) => (
                      <option key={a.key} value={a.key}>
                        {a.key} ({a.commitCount} commits, {kindLabel[a.kind]})
                      </option>
                    ))}
                </select>
              </div>

              <div className="text-gray-400 pb-2 font-bold">→</div>

              <div className="flex-1 min-w-48">
                <label className="block text-xs text-gray-500 mb-1">Canonical (primary identity)</label>
                <select
                  className="w-full border rounded px-3 py-2 text-sm"
                  value={canonical}
                  onChange={(e) => setCanonical(e.target.value)}
                >
                  <option value="">— select canonical —</option>
                  {canonicalOptions
                    .filter((a) => a.key !== alias)
                    .map((a) => (
                      <option key={a.key} value={a.key}>
                        {a.key} ({a.commitCount} commits, {kindLabel[a.kind]})
                      </option>
                    ))}
                </select>
              </div>

              <button
                onClick={handleMerge}
                disabled={saving || !alias || !canonical || alias === canonical}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded disabled:opacity-40"
              >
                {saving ? "Merging…" : "Merge"}
              </button>
            </div>

            {alias && canonical && alias !== canonical && (
              <p className="text-xs text-blue-700">
                Commits by <strong>{alias}</strong> will be attributed to <strong>{canonical}</strong> in all charts and tables.
              </p>
            )}
            {error && <p className="text-red-500 text-xs">{error}</p>}
          </div>

          {/* Current merges */}
          {mergesByCanonical.size > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Active merges</h3>
              <div className="space-y-2">
                {Array.from(mergesByCanonical.entries()).map(([canon, entries]) => (
                  <div key={canon} className="border rounded-lg p-3">
                    <p className="text-sm font-medium text-gray-800 mb-2">
                      Canonical: <span className="font-mono text-blue-700">{canon}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {entries.map((m) => {
                        const author = availableAuthors.find((a) => a.key === m.aliasKey);
                        return (
                          <span
                            key={m.aliasKey}
                            className="inline-flex items-center gap-1.5 bg-gray-100 rounded-full pl-3 pr-1.5 py-1 text-xs"
                          >
                            <span className={`px-1.5 py-0.5 rounded-full text-xs ${kindColor[author?.kind ?? "login"]}`}>
                              {kindLabel[author?.kind ?? "login"]}
                            </span>
                            <span className="font-mono">{m.aliasKey}</span>
                            <button
                              onClick={() => handleUnmerge(m.aliasKey)}
                              className="text-gray-400 hover:text-red-500 ml-1 text-xs font-bold leading-none"
                              title="Remove this merge"
                            >
                              ✕
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400 italic">No merges configured yet.</p>
          )}

          {/* All discovered authors for reference */}
          <details className="text-sm">
            <summary className="cursor-pointer text-gray-500 hover:text-gray-700 select-none">
              All discovered commit authors ({availableAuthors.length})
            </summary>
            <div className="mt-2 max-h-56 overflow-y-auto border rounded-lg divide-y">
              {availableAuthors.map((a) => (
                <div key={a.key} className="flex items-center justify-between px-3 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${kindColor[a.kind]}`}>
                      {kindLabel[a.kind]}
                    </span>
                    <span className="font-mono text-sm">{a.key}</span>
                    {mergedAliasKeys.has(a.key) && (
                      <span className="text-xs text-orange-600">
                        → {data?.merges.find((m) => m.aliasKey === a.key)?.canonicalLogin}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">{a.commitCount} commits</span>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
