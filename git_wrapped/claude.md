# Git Wrapped

Spotify Wrapped for GitHub usernames. Focus metrics: commits, pull requests, reviews. Full details in `spec.md`.

## Status
v1 built per `spec.md` (see section 13 for deviations).

## Tech Stack (proposed, see spec.md section 7)
- Node.js 18.20.4 (downgrade deps, never upgrade Node)
- Next.js 14 App Router, TypeScript strict, Tailwind 3, Framer Motion
- Plain `fetch` to GitHub GraphQL, server-side only; token never reaches client

## Dev Commands
```bash
npm install
npm run dev        # http://localhost:3100
npm test           # vitest, aggregation + persona logic
npm run typecheck && npm run lint
```
Set `GITHUB_TOKEN` in `.env.local` for real data. Without it the app serves deterministic demo data.

## Commits
**MANDATORY: one task = one commit.** A task is one requested change, however many files it touches. Example: a component style update that edits two files is a single commit with both files. Commit as soon as the task is complete. Never split a task into per-file commits, and never batch multiple tasks into one commit.

## Standards
- Aggregation logic pure + unit tested (Vitest)
- Persona thresholds live in one config file
- Follow root `CLAUDE.md` design + accessibility rules
