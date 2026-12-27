# Git Wrapped

Spotify Wrapped for GitHub usernames. Focus metrics: commits, pull requests, reviews. Full details in `spec.md`.

## Status
Spec phase. No code yet.

## Tech Stack (proposed, see spec.md section 7)
- Node.js 18.20.4 (downgrade deps, never upgrade Node)
- Next.js 14 App Router, TypeScript strict, Tailwind 3, Framer Motion
- `@octokit/graphql` server-side only; token never reaches client

## Dev Commands
TBD after scaffold (M0).

## Standards
- Aggregation logic pure + unit tested (Vitest)
- Persona thresholds live in one config file
- Follow root `CLAUDE.md` design + accessibility rules
