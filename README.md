# Fraud Shield

AI-assisted scam detection: paste a suspicious message or link and get a clear explanation of the risks, the tactics behind it, and what to do next.

**Status:** project skeleton. The analysis form and report are not implemented yet.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4
- zod for schema validation, jsPDF for client-side report downloads
- Google Gemini behind a single provider module

## Setup

```bash
npm install
cp .env.example .env.local   # then add your Gemini API key
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | Lint |
| `npm run typecheck` | TypeScript check |

No test suite exists yet; use `npm run lint`, `npm run typecheck` and `npm run build`.

## Deployment

- Production: https://promptwars-quadai.vercel.app
- Vercel project: `promptwars-quadai` (personal scope)
- Deploys are manual (`npx vercel --prod`) until a GitHub login connection is added to the Vercel account for automatic deploys.

## Docs

- `docs/PROJECT_SPEC.md` — product requirements
- `docs/PROJECT_PLAN.md` — stack, milestones and task map
