import type { Metadata } from "next";
import { StoryClient } from "@/components/StoryClient";
import { isValidUsername, parseYear } from "@/lib/dates";
import { notFound } from "next/navigation";

type Props = { params: { user: string }; searchParams: { year?: string } };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  const year = parseYear(searchParams.year) ?? new Date().getUTCFullYear();
  const q = `user=${encodeURIComponent(params.user)}&year=${year}`;
  return {
    title: `@${params.user}'s ${year} Git Wrapped`,
    description: `Commits, pull requests and reviews: @${params.user}'s ${year} in code.`,
    openGraph: { images: [{ url: `/api/card?${q}&format=og`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [`/api/card?${q}&format=og`] },
  };
}

export default function StoryPage({ params, searchParams }: Props) {
  const user = decodeURIComponent(params.user);
  const year = parseYear(searchParams.year);
  if (!isValidUsername(user) || year === null) notFound();
  return <StoryClient user={user} year={year} />;
}
