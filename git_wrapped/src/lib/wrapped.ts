import { aggregate } from "./aggregate";
import { cacheGet, cacheSet } from "./cache";
import { fetchContributions, GitHubError } from "./github";
import { mockContributions } from "./mock";
import type { WrappedData } from "./types";

export async function getWrapped(login: string, year: number): Promise<WrappedData> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return aggregate(mockContributions(login, year), { demo: true });

  const key = `${login.toLowerCase()}:${year}`;
  const cached = cacheGet<WrappedData>(key);
  if (cached?.fresh) return cached.value;

  try {
    const raw = await fetchContributions(login, year, token);
    const data = aggregate(raw);
    cacheSet(key, data);
    return data;
  } catch (e) {
    if (e instanceof GitHubError && e.kind === "rate_limited" && cached) return cached.value;
    throw e;
  }
}
