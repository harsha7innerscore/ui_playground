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
Set `GITHUB_TOKEN` in `.env.local` for real data. Without it the app serves deterministic demo data. Organization and private work needs a classic token (see `.env.example`).

## Task Management & Git Integration
When todos created:
1. After each todo completed, commit immediately
2. Use completed todo text as commit message
3. Follow conventional commit format when appropriate
4. Atomic commits for clean history
5. NEVER batch multiple completed todos before committing — commit after each
6. One todo = one commit, however many files it changes. Example: a component style update that edits two files is a single commit with both files

## Standards
- Aggregation logic pure + unit tested (Vitest)
- Persona thresholds live in one config file
- Follow root `CLAUDE.md` design + accessibility rules
