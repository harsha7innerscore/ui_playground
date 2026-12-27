import { NextResponse } from "next/server";
import { isValidUsername, parseYear } from "@/lib/dates";
import { GitHubError } from "@/lib/github";
import { getWrapped } from "@/lib/wrapped";
import type { ApiError } from "@/lib/types";

export const dynamic = "force-dynamic";

const fail = (status: number, body: ApiError) => NextResponse.json(body, { status });

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const user = (searchParams.get("user") ?? "").trim();
  const year = parseYear(searchParams.get("year"));
  if (!isValidUsername(user)) return fail(400, { error: "not_found", message: "That doesn't look like a GitHub username." });
  if (year === null) return fail(400, { error: "upstream", message: "Pick a year between 2008 and this year." });

  try {
    const data = await getWrapped(user, year);
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    if (e instanceof GitHubError) {
      const status = e.kind === "not_found" ? 404 : e.kind === "rate_limited" ? 429 : e.kind === "unsupported" ? 422 : 502;
      return fail(status, { error: e.kind, message: e.message });
    }
    return fail(502, { error: "upstream", message: "Something went wrong talking to GitHub." });
  }
}
