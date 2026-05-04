import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { api } from "../api/client";
import type { CommitEntry, PREntry, Finding } from "../types/dashboard";
import { FindingBadge } from "../components/FindingBadge";
import { CommitTimelineChart } from "../components/CommitTimelineChart";

type ProfileData = {
  githubLogin: string;
  displayName: string;
  commits: number;
  validCommitMessages: number;
  invalidCommitMessages: number;
  prsOpened: number;
  prsReviewed: number;
  approvalsGiven: number;
  possibleDirectPushes: number;
  cleanCodeWarnings: number;
  commitTimeline: CommitEntry[];
  prs: PREntry[];
  allFindings: Finding[];
};

export function StudentProfilePage() {
  const { repoId, githubLogin } = useParams<{ repoId: string; githubLogin: string }>();
  const [searchParams] = useSearchParams();
  const since = searchParams.get("since") ?? undefined;
  const until = searchParams.get("until") ?? undefined;
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!repoId || !githubLogin) return;
    const params = new URLSearchParams();
    if (since) params.set("since", since);
    if (until) params.set("until", until);
    const qs = params.toString() ? `?${params.toString()}` : "";
    const url = `/repositories/${repoId}/students/${githubLogin}${qs}`;
    api.get<ProfileData>(url)
      .then(setProfile)
      .finally(() => setLoading(false));
  }, [repoId, githubLogin, sprintId]);

  if (loading) return <div className="p-10 text-gray-400">Loading…</div>;
  if (!profile) return <div className="p-10 text-red-500">Student not found.</div>;

  const studentFindings = profile.allFindings.filter((f) => {
    const ev = f.evidence as Record<string, unknown>;
    return ev?.author === githubLogin || ev?.reviewerLogin === githubLogin;
  });

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center gap-3">
        <Link to={`/repos/${repoId}`} className="text-blue-600 hover:underline text-sm">
          ← Back to dashboard
        </Link>
      </div>

      <h1 className="text-2xl font-bold">
        {profile.displayName}
        <span className="text-gray-400 font-normal text-lg ml-2">@{profile.githubLogin}</span>
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Commits", value: profile.commits },
          { label: "Valid Messages", value: profile.validCommitMessages },
          { label: "Invalid Messages", value: profile.invalidCommitMessages },
          { label: "PRs Opened", value: profile.prsOpened },
          { label: "PRs Reviewed", value: profile.prsReviewed },
          { label: "Approvals Given", value: profile.approvalsGiven },
          { label: "Direct Push?", value: profile.possibleDirectPushes },
          { label: "Clean Code Warnings", value: profile.cleanCodeWarnings },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl shadow p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {profile.commitTimeline.length > 0 && (
        <CommitTimelineChart commits={profile.commitTimeline} />
      )}

      {studentFindings.length > 0 && (
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-bold mb-3">Findings for this student</h2>
          {studentFindings.map((f, i) => (
            <FindingBadge key={i} finding={f} />
          ))}
        </div>
      )}

      {profile.prs.length > 0 && (
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="text-lg font-bold mb-3">Pull Requests</h2>
          <div className="space-y-2">
            {profile.prs.map((pr) => (
              <div key={pr.number} className="flex items-center justify-between border-b py-2 text-sm">
                <span className="font-mono text-gray-400 mr-2">#{pr.number}</span>
                <span className="flex-1 truncate">{pr.title}</span>
                <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${pr.mergedAt ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"}`}>
                  {pr.mergedAt ? "merged" : pr.state}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
