function parseNextLink(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const match = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
  return match ? match[1] : null;
}

export async function paginateAll<T>(
  firstUrl: string,
  headers: Record<string, string>
): Promise<T[]> {
  const results: T[] = [];
  let url: string | null = firstUrl;

  while (url) {
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`GitHub API ${res.status} for ${url}: ${text}`);
    }
    const data = (await res.json()) as T[];
    results.push(...data);
    url = parseNextLink(res.headers.get("link"));

    // small delay to avoid hammering rate limits
    if (url) await new Promise((r) => setTimeout(r, 100));
  }

  return results;
}
