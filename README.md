# Fraud Shield

An AI-assisted scam check: paste a suspicious message or link and get a clear risk assessment, the tactics behind it, and practical next steps.

**Live:** https://promptwars-quadai.vercel.app

## What it does

- Accepts SMS, WhatsApp, email, or URL submissions in **any language**; the report is written in **English**.
- Returns risk level, verdict, scam category, direct observations, evidence, suspicious requests, recommended actions, things to avoid, and confidence.
- Runs deterministic URL checks locally (IP hosts, shorteners, look-alike TLDs, `@` tricks, odd ports, credential keywords) and feeds the signals to the AI.
- Does **not** visit websites, inspect page contents, or check domain reputation. URL signals are indicators, not proof.
- Generates a downloadable PDF report in the browser.
- No accounts, no database, no server-side storage.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4, IBM Plex Sans/Serif/Mono, Lucide icons
- zod for request and report validation
- jsPDF for client-side PDF generation
- Deployed on Vercel

## AI providers

The backend uses a key-driven chain, tried in order:

```
DeepSeek (temporary hackathon provider) → Groq (optional) → Gemini
```

Providers without a key are skipped. The DeepSeek key is a temporary hackathon measure; removing it from Vercel and `.env.local` needs no code change.

## Local setup

```bash
npm install
cp .env.example .env.local   # add at least one provider key
npm run dev
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DEEPSEEK_API_KEY` | optional | Temporary primary provider |
| `DEEPSEEK_MODEL` | optional | Defaults to `deepseek-flash` |
| `GROQ_API_KEY` | optional | Middle fallback provider |
| `GROQ_MODEL` | optional | Defaults to `llama-3.3-70b-versatile` |
| `GEMINI_API_KEY` | optional | Last-resort fallback |
| `GEMINI_MODEL` | optional | Defaults to `gemini-3.8-flash` |

At least one provider key is required. Keys are server-side only and never committed.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | Lint |
| `npm run typecheck` | TypeScript check |

There is no automated test suite yet; use the checks above plus the manual cases in `docs/PROJECT_PLAN.md`.

## Privacy and safety

- Submitted content is sent to the configured AI provider for analysis and is not stored by the app.
- The UI warns users not to paste passwords, card numbers, or OTPs.
- The report cannot prove a message is a scam or that a link is safe.
- The URL section explicitly states that no website was visited and no reputation database was queried.

## Deployment

```bash
npx vercel --prod
```

Git auto-deploy is not connected yet; deploy manually or connect the GitHub repo in Vercel.

## Docs

- `docs/PROJECT_SPEC.md` — product requirements
- `docs/PROJECT_PLAN.md` — stack, milestones, task map and risks
