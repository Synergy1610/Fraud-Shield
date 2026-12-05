# Fraud Shield

**Paste a suspicious message or link. Get a clear risk assessment, the tactics behind it, and what to do next — in plain English, from a message in any language.**

Built for the **PromptWars X Quad AI** hackathon.

[Live demo (Vercel)](https://promptwars-quadai.vercel.app) · [Live demo (Cloud Run)](https://fraud-shield-588012402311.asia-south1.run.app)

![Fraud Shield home page](docs/screenshots/home-light.png)

---

## Why it exists

Scam messages are engineered to create urgency and sound official. Most people do not need a lecture on cybersecurity — they need a fast, honest second opinion:

- **What is the risk?** Low, suspicious, or high.
- **Why?** The exact observations and tactics in the message.
- **What should I do?** Concrete next steps, and what to avoid.
- **How sure is the tool?** Confidence is shown separately from risk.

Fraud Shield is deliberately honest about its limits. It explains risk signals; it cannot prove that a message is a scam or that a link is safe.

## Screenshots

| Home | Analysis report |
|---|---|
| ![Home](docs/screenshots/home-light.png) | ![Report](docs/screenshots/report-light.png) |

| Home (mobile) | Report (mobile) |
|---|---|
| ![Home mobile](docs/screenshots/home-mobile-light.png) | ![Report mobile](docs/screenshots/report-mobile-light.png) |

## Features

- **Any language in, English out.** Paste an SMS, WhatsApp message, email, or URL in any language; the report is written in English.
- **Structured, scannable reports.** Risk level, verdict, likely scam category, direct observations, why it matters, suspicious requests, recommended actions, things to avoid, and confidence — each in its own section.
- **Deterministic URL checks.** Local rules flag IP hosts, shorteners, look-alike TLDs, `@` tricks, odd ports, missing HTTPS, and credential keywords before the AI ever sees the text.
- **Honest confidence.** Risk and confidence are independent, so a high-risk call can still carry low confidence when information is thin.
- **Prompt-injection aware.** Submitted text is treated as untrusted data and JSON-encoded; instructions hidden inside a message are reported as a red flag, not followed.
- **Downloadable PDF.** Generated in the browser from the report data.
- **No accounts, no database, no server-side storage.**
- **Editorial UI.** IBM Plex type, warm paper palette, deep teal accent, and a reading-first layout that works from 360 px to 1440 px.

## How it works

```text
Browser
  │  POST /api/analyze  { text }
  ▼
Next.js route handler
  ├─ validates the request (zod) and enforces a rate limit
  ├─ extracts URLs and runs deterministic structural checks
  ├─ sends the text + URL signals to the AI provider
  ├─ validates the model's JSON against a strict schema
  └─ returns { report, urlChecks }
  ▼
Report UI  ──  sections, risk bands, confidence, PDF download
```

The AI call sits behind `lib/ai/provider.ts`, so providers can be swapped without touching the route or the UI.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, IBM Plex Sans / Serif / Mono, Lucide icons |
| Validation | zod (request, URL signals, and AI report) |
| AI | Google Gemini (primary), Groq (optional fallback) |
| PDF | jsPDF, generated client-side |
| Hosting | Vercel and Google Cloud Run |

## Getting started

**Requirements:** Node.js 20.9+ and a Gemini API key ([Google AI Studio](https://aistudio.google.com/apikey)).

```bash
git clone https://github.com/Synergy1610/Fraud-Shield.git
cd Fraud-Shield
npm install
cp .env.example .env.local   # add GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | **yes** | Primary AI provider |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.5-flash` |
| `GROQ_API_KEY` | no | Optional fallback provider |
| `GROQ_MODEL` | no | Defaults to `llama-3.3-70b-versatile` |

Keys are server-side only. They are never sent to the browser and never committed. At least one provider key is required.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | Lint |
| `npm run typecheck` | TypeScript check |

## API

### `POST /api/analyze`

```json
{ "text": "URGENT: your account will be blocked. Verify at http://example.xyz" }
```

Returns `200` with:

```json
{
  "report": {
    "riskLevel": "high",
    "verdict": "…",
    "scamCategory": "…",
    "redFlags": ["…"],
    "evidence": "…",
    "suspiciousRequests": ["…"],
    "recommendedActions": ["…"],
    "thingsToAvoid": ["…"],
    "confidence": { "level": "high", "explanation": "…" }
  },
  "urlChecks": [
    {
      "url": "http://example.xyz",
      "signals": [{ "code": "UNUSUAL_TLD", "label": "…" }]
    }
  ]
}
```

Errors use `{ "error": { "code": "…", "message": "…" } }` with codes such as `INVALID_INPUT`, `TOO_LARGE`, `RATE_LIMITED`, `AI_INVALID`, and `AI_FAILED`.

## Deployment

### Vercel

```bash
npx vercel --prod
```

Set `GEMINI_API_KEY` in the project's environment variables first.

### Google Cloud Run

The repository includes a multi-stage `Dockerfile` and `.gcloudignore` for Cloud Run:

```bash
gcloud builds submit \
  --tag asia-south1-docker.pkg.dev/PROJECT_ID/fraud-shield/app:latest .

gcloud run deploy fraud-shield \
  --image asia-south1-docker.pkg.dev/PROJECT_ID/fraud-shield/app:latest \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --timeout 60 \
  --set-secrets=GEMINI_API_KEY=gemini-api-key:latest
```

Store `GEMINI_API_KEY` in Secret Manager and grant the runtime service account `roles/secretmanager.secretAccessor`.

## Privacy and safety

- Submitted content is sent to the configured AI provider for analysis and is not stored by the app.
- The UI warns users not to paste passwords, card numbers, or one-time passwords.
- URL checks are structural only. **No website is visited, no page content is inspected, and no domain reputation database is queried.**
- A report explains risk signals; it cannot prove a message is a scam or that a link is safe.
- The service is rate-limited per client.

## Project structure

```text
app/
  api/analyze/route.ts     # validation, rate limit, URL checks, AI call
  layout.tsx               # fonts and metadata
  page.tsx                 # hero, form, how it works, footer
  globals.css              # theme tokens and base styles
components/
  SubmissionForm.tsx       # input, examples, error handling
  ReportView.tsx           # report layout
  ReportSkeleton.tsx       # loading state
  RiskBadge.tsx
  DownloadButton.tsx
lib/
  ai/                      # provider chain, prompt, Gemini, Groq
  schemas.ts               # zod contracts
  url-checks.ts            # deterministic URL rules
  rate-limit.ts
  pdf.ts
docs/
  PROJECT_SPEC.md          # product requirements
  PROJECT_PLAN.md          # architecture, milestones, risks
  screenshots/             # light-mode captures
Dockerfile                 # Cloud Run image
```

## Hackathon

Fraud Shield was built for **PromptWars X Quad AI**. The original brief was to make scam checking fast, understandable, and honest about uncertainty — with a report a non-technical person could act on immediately.

## Docs

- [`docs/PROJECT_SPEC.md`](docs/PROJECT_SPEC.md) — product requirements
- [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) — stack, milestones, task map, and risks
