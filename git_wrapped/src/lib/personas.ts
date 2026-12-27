import { CONFIG } from "./config";
import type { Persona, WrappedData } from "./types";

const P = {
  reviewer: { id: "reviewer", label: "The Reviewer", blurb: "You make everyone else's code better. The team ships safer because of you." },
  shipper: { id: "shipper", label: "The Shipper", blurb: "Pull requests open, pull requests merge. You turn ideas into released code." },
  marathoner: { id: "marathoner", label: "The Marathoner", blurb: "Day after day after day. Your streak is the stuff of legend." },
  "weekend-warrior": { id: "weekend-warrior", label: "The Weekend Warrior", blurb: "Saturdays and Sundays are for side projects. Respect the hustle." },
  sprinter: { id: "sprinter", label: "The Sprinter", blurb: "You work in bursts: a couple of intense months did most of the lifting." },
  "steady-builder": { id: "steady-builder", label: "The Steady Builder", blurb: "No drama, just consistent progress. Quietly building all year long." },
} satisfies Record<string, Persona>;

type Input = Pick<WrappedData, "commits" | "pullRequests" | "reviews">;

export function pickPersona({ commits, pullRequests, reviews }: Input): Persona {
  const c = CONFIG.persona;
  if (reviews.total >= c.reviewerMinReviews && reviews.total > commits.total * c.reviewerToCommitRatio) return P.reviewer;
  if (pullRequests.total > c.shipperMinPrs && pullRequests.mergeRate > c.shipperMergeRate) return P.shipper;
  if (commits.longestStreak >= c.marathonerStreak) return P.marathoner;
  const activity = commits.byWeekday.reduce((a, b) => a + b, 0);
  if (activity >= c.weekendMinContributions && commits.weekendShare > c.weekendShare) return P["weekend-warrior"];
  const months = [...commits.byMonth].sort((a, b) => b - a);
  const monthTotal = months.reduce((a, b) => a + b, 0);
  if (monthTotal >= c.sprinterMinCommits && (months[0] + months[1]) / monthTotal > c.sprinterTopMonthsShare) return P.sprinter;
  return P["steady-builder"];
}

export function commitVibe(streak: number, total: number): string {
  if (total === 0) return "Fresh start";
  if (streak >= CONFIG.vibe.commitStreak) return "Consistency king";
  if (total >= 1500) return "Commit machine";
  if (total >= 500) return "Steady committer";
  return "Quality over quantity";
}

export function prVibe(total: number, mergeRate: number, medianLines: number | null): string {
  const v = CONFIG.vibe;
  if (total < v.minForVibe) return "Just getting started";
  if (medianLines !== null && medianLines > v.bigPrLines) return "Big-bang shipper";
  if (mergeRate >= v.mergeMachineRate) return "Merge machine";
  if (medianLines !== null && medianLines < v.smallPrLines) return "Small-batch pro";
  return "Balanced shipper";
}

export function reviewVibe(total: number, approved: number, changes: number, commented: number): string {
  const v = CONFIG.vibe;
  if (total < v.minForVibe) return "Warming up";
  if (changes / total > v.gatekeeperShare) return "The Gatekeeper";
  if (approved / total > v.rubberStampShare) return "The Rubber Stamp";
  if (commented / total > v.mentorShare) return "The Mentor";
  return "Balanced reviewer";
}
