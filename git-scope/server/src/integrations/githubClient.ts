import { env } from "../config/env.js";
import { paginateAll } from "./pagination.js";

const BASE = "https://api.github.com";

export type GHCommit = {
  sha: string;
  commit: {
    message: string;
    author: { name: string; email: string; date: string } | null;
    committer: { name: string; email: string; date: string } | null;
  };
  author: { login: string } | null;
  committer: { login: string } | null;
  parents: { sha: string }[];
};

export type GHBranch = {
  name: string;
  commit: { sha: string };
};

export type GHPullRequest = {
  number: number;
  title: string;
  state: string;
  user: { login: string } | null;
  head: { ref: string; sha: string };
  base: { ref: string };
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  merged_at: string | null;
  merged_by: { login: string } | null;
  additions?: number;
  deletions?: number;
  changed_files?: number;
};

export type GHReview = {
  id: number;
  user: { login: string } | null;
  state: string;
  submitted_at: string | null;
  body: string;
};

export type GHFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
};

export type GHRateLimit = {
  limit: number;
  remaining: number;
  reset: number;
};

class GitHubClient {
  private headers: Record<string, string>;
  public lastRateLimit: GHRateLimit | null = null;

  constructor(token: string) {
    this.headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async fetch<T>(url: string): Promise<{ data: T; linkHeader: string | null }> {
    const res = await fetch(url, { headers: this.headers });

    const remaining = res.headers.get("x-ratelimit-remaining");
    const limit = res.headers.get("x-ratelimit-limit");
    const reset = res.headers.get("x-ratelimit-reset");
    if (remaining !== null && limit !== null && reset !== null) {
      this.lastRateLimit = {
        limit: parseInt(limit),
        remaining: parseInt(remaining),
        reset: parseInt(reset),
      };
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`GitHub API ${res.status} for ${url}: ${text}`);
    }

    const data = (await res.json()) as T;
    return { data, linkHeader: res.headers.get("link") };
  }

  async getRepo(owner: string, repo: string) {
    const { data } = await this.fetch<{ default_branch: string }>(
      `${BASE}/repos/${owner}/${repo}`
    );
    return data;
  }

  async getBranches(owner: string, repo: string): Promise<GHBranch[]> {
    return paginateAll<GHBranch>(
      `${BASE}/repos/${owner}/${repo}/branches?per_page=100`,
      this.headers
    );
  }

  async getCommits(
    owner: string,
    repo: string,
    branch: string,
    since?: string,
    until?: string
  ): Promise<GHCommit[]> {
    let url = `${BASE}/repos/${owner}/${repo}/commits?sha=${branch}&per_page=100`;
    if (since) url += `&since=${since}`;
    if (until) url += `&until=${until}`;
    return paginateAll<GHCommit>(url, this.headers);
  }

  async getCommitPRs(owner: string, repo: string, sha: string): Promise<GHPullRequest[]> {
    try {
      const { data } = await this.fetch<GHPullRequest[]>(
        `${BASE}/repos/${owner}/${repo}/commits/${sha}/pulls`
      );
      return data;
    } catch {
      return [];
    }
  }

  async getPullRequests(owner: string, repo: string): Promise<GHPullRequest[]> {
    return paginateAll<GHPullRequest>(
      `${BASE}/repos/${owner}/${repo}/pulls?state=all&sort=updated&direction=desc&per_page=100`,
      this.headers
    );
  }

  async getPullRequest(owner: string, repo: string, number: number): Promise<GHPullRequest> {
    const { data } = await this.fetch<GHPullRequest>(
      `${BASE}/repos/${owner}/${repo}/pulls/${number}`
    );
    return data;
  }

  async getPRCommits(owner: string, repo: string, number: number): Promise<GHCommit[]> {
    return paginateAll<GHCommit>(
      `${BASE}/repos/${owner}/${repo}/pulls/${number}/commits?per_page=100`,
      this.headers
    );
  }

  async getPRFiles(owner: string, repo: string, number: number): Promise<GHFile[]> {
    return paginateAll<GHFile>(
      `${BASE}/repos/${owner}/${repo}/pulls/${number}/files?per_page=100`,
      this.headers
    );
  }

  async getPRReviews(owner: string, repo: string, number: number): Promise<GHReview[]> {
    return paginateAll<GHReview>(
      `${BASE}/repos/${owner}/${repo}/pulls/${number}/reviews?per_page=100`,
      this.headers
    );
  }

  async getFileContent(
    owner: string,
    repo: string,
    path: string,
    ref: string
  ): Promise<string | null> {
    try {
      const { data } = await this.fetch<{ content?: string; encoding?: string }>(
        `${BASE}/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${ref}`
      );
      if (data.content && data.encoding === "base64") {
        return Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf-8");
      }
      return null;
    } catch {
      return null;
    }
  }

  async getTree(owner: string, repo: string, branch: string): Promise<{ path: string; type: string }[]> {
    try {
      const { data } = await this.fetch<{ tree: { path: string; type: string }[] }>(
        `${BASE}/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`
      );
      return data.tree ?? [];
    } catch {
      return [];
    }
  }
}

export function getGitHubClient(): GitHubClient {
  // Always read from process.env so token changes take effect without restart
  const token = process.env.GITHUB_TOKEN ?? env.GITHUB_TOKEN;
  return new GitHubClient(token);
}
