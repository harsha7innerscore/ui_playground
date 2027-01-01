import { ImageResponse } from "next/og";
import { isValidUsername, parseYear } from "@/lib/dates";
import { nf } from "@/lib/format";
import { getWrapped } from "@/lib/wrapped";
import type { WrappedData } from "@/lib/types";

export const dynamic = "force-dynamic";

const LIME = "#a3e635";

function Stat({ label, value, size }: { label: string; value: number; size: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: size * 0.28, color: "rgba(250,250,247,0.75)", fontWeight: 600 }}>{label}</div>
      <div style={{ display: "flex", fontSize: size, color: LIME, fontWeight: 900, letterSpacing: -4, lineHeight: 1 }}>{nf.format(value)}</div>
    </div>
  );
}

const partialNote = (d: WrappedData) =>
  !d.demo && d.privateNotice.restricted > 0 ? `Partial counts: ${nf.format(d.privateNotice.restricted)} private contributions not included` : "";

function Header({ d, scale }: { d: WrappedData; scale: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28 * scale }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.user.avatarUrl} width={110 * scale} height={110 * scale} style={{ borderRadius: 999, border: `${5 * scale}px solid rgba(255,255,255,0.85)` }} alt="" />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 40 * scale, fontWeight: 800, color: "#fafaf7" }}>@{d.user.login}</div>
        <div style={{ display: "flex", fontSize: 30 * scale, fontWeight: 700, color: LIME }}>{d.persona.label}</div>
        <div style={{ display: "flex", fontSize: 28 * scale, fontWeight: 600, color: "#fafaf7" }}>{`${nf.format(d.contributions)} contributions`}</div>
      </div>
    </div>
  );
}

const extras = (d: WrappedData) => [
  { label: "Active days", value: String(d.activeDays) },
  { label: "Longest streak", value: `${d.commits.longestStreak} days` },
  { label: "PRs merged", value: `${Math.round(d.pullRequests.mergeRate * 100)}%` },
];

const languageLine = (d: WrappedData) => d.languages.slice(0, 3).map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join("  ·  ");

function Extra({ label, value, size }: { label: string; value: string; size: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: size * 0.45, fontWeight: 600, color: "rgba(250,250,247,0.75)" }}>{label}</div>
      <div style={{ display: "flex", fontSize: size, fontWeight: 900, color: "#fafaf7" }}>{value}</div>
    </div>
  );
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const user = (searchParams.get("user") ?? "").trim();
  const year = parseYear(searchParams.get("year"));
  if (!isValidUsername(user) || year === null) return new Response("Bad request", { status: 400 });

  let d: WrappedData;
  try {
    d = await getWrapped(user, year);
  } catch {
    return new Response("Could not load data", { status: 502 });
  }

  const story = searchParams.get("format") === "story";
  const width = story ? 1080 : 1200;
  const height = story ? 1920 : 630;
  const bg = "linear-gradient(160deg,#0b0b0f 0%,#052e1a 100%)";

  const body = story ? (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width, height, background: bg, padding: 90, color: "#fafaf7" }}>
      <div style={{ display: "flex", fontSize: 34, fontWeight: 800, letterSpacing: 8, textTransform: "uppercase", color: "rgba(250,250,247,0.75)" }}>{`Git Wrapped ${d.year}`}</div>
      <Header d={d} scale={1.6} />
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <Stat label="Commits" value={d.commits.total} size={180} />
        <Stat label="Pull requests" value={d.pullRequests.total} size={180} />
        <Stat label="Reviews" value={d.reviews.total} size={180} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {extras(d).map((e) => <Extra key={e.label} {...e} size={76} />)}
      </div>
      <div style={{ display: "flex", fontSize: 38, fontWeight: 700, color: LIME }}>{languageLine(d)}</div>
      <div style={{ display: "flex", fontSize: 32, fontWeight: 600, color: "rgba(250,250,247,0.6)" }}>{d.demo ? "Demo data · " : ""}{partialNote(d) || "git wrapped"}</div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width, height, background: bg, padding: 64, color: "#fafaf7" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Header d={d} scale={1} />
        <div style={{ display: "flex", fontSize: 28, fontWeight: 800, letterSpacing: 6, textTransform: "uppercase", color: "rgba(250,250,247,0.75)" }}>{`Git Wrapped ${d.year}`}</div>
      </div>
      <div style={{ display: "flex", gap: 90 }}>
        <Stat label="Commits" value={d.commits.total} size={130} />
        <Stat label="Pull requests" value={d.pullRequests.total} size={130} />
        <Stat label="Reviews" value={d.reviews.total} size={130} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", gap: 56 }}>
          {extras(d).map((e) => <Extra key={e.label} {...e} size={40} />)}
        </div>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: LIME }}>{languageLine(d)}</div>
      </div>
      <div style={{ display: "flex", fontSize: 24, fontWeight: 600, color: "rgba(250,250,247,0.6)" }}>{partialNote(d) || "git wrapped"}</div>
    </div>
  );

  const headers: Record<string, string> = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  if (searchParams.get("download")) headers["Content-Disposition"] = `attachment; filename="git-wrapped-${d.user.login}-${d.year}.png"`;
  return new ImageResponse(body, { width, height, headers });
}
