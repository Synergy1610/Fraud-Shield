# Project Plan: Fraud Shield — AI Scam Detection Platform

Implementation plan derived from `docs/PROJECT_SPEC.md`. The spec owns product decisions; this plan owns how they are built.

## Tech Stack & Architecture

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js (current stable, App Router) + React + TypeScript | One project, one deploy; server route keeps the API key off the client |
| Styling | Tailwind CSS | Fast, consistent responsive UI |
| Validation | zod | Validates the AI's JSON before it reaches the UI; also validates request input |
| AI | Key-driven provider chain: DeepSeek → Groq → Gemini | Isolated behind `lib/ai/`; providers without a key are skipped; DeepSeek is a temporary hackathon provider |
| PDF | jsPDF | Generated in the browser from report data, never from a page screenshot |
| Hosting | Vercel | Spec default; runs the Next.js server route |
| Database / Auth | None | Spec: no storage, no accounts |

**Architecture:** a single Next.js app. The browser renders the form and report. `app/api/analyze/route.ts` is the only server route: it validates input, extracts URLs, runs deterministic checks, calls the AI provider, validates the returned report, and returns JSON. The provider module is the only place that knows about Gemini, so the model or provider can be swapped without touching the UI or the route.

```
Browser ── POST /api/analyze ──▶ Route
                                   ├─ validate input
                                   ├─ extract URLs + deterministic checks (lib/url-checks.ts)
                                   ├─ analyzeSubmission() (lib/ai/provider.ts → gemini.ts)
                                   └─ validate Report with zod
                                        │
Browser ◀── { report, urlChecks } ◀─────┘
   └─ render ReportView, download PDF (lib/pdf.ts)
```

**Local environment verified:** Node 26.13.1, npm 11.20.0, pnpm 12.21.0. Repository is empty apart from the spec; no existing conventions to preserve.

**Assumptions:** Vercel as host; single input box; PDF generated client-side; model chosen on the day and set via env; max input ~5,000 characters; examples included; privacy notice included; best-effort rate limiting.

## Time Budget

- **Source:** `docs/PROJECT_SPEC.md` records "roughly 3 hours, flexible (not confirmed as hard)". The user asked for a **40-minute** evaluation slice during planning.
- **Resolved budget:** 180 minutes, soft target.
- **Build tasks (T-001–T-013):** 137 min.
- **Reserved evaluation / verification slice (T-014):** 40 min.
- **Slack:** 3 min.
- **Total:** 177 min planned against 180 min.

No hard deadline is assumed. If time runs short, cut T-012 and T-013 (16 min) before touching T-014.

## Milestones

| # | Milestone | Tasks | Est. | Flag | Done when |
|---|---|---|---|---|---|
| MS1 | **Walking skeleton** | T-001–T-006 | 68m | must demo | A public URL accepts a pasted message and shows a minimal AI report end to end |
| MS2 | **Full report experience** | T-007–T-008 | 20m | must demo | All nine sections render, with loading, error, empty states, examples and privacy note |
| MS3 | **URL intelligence** | T-009–T-010 | 22m | must demo | Pasted links and inline links produce visible rule-based findings |
| MS4 | **Keep the report** | T-011 | 11m | must demo | One click downloads the full report as a PDF |
| MS5 | **Ship & verify** | T-012–T-014 | 56m | must ship | Guards in place, polished UI, README, deployed, all acceptance criteria verified |

MS1 is the vertical slice: ugly but working end to end, deployed before polish.

## Task Breakdown

Estimates are minutes against the soft 180-minute budget. IDs are fixed and listed in dependency order.

### T-001 — Scaffold Next.js app

- **Scope:** Create the Next.js app (TypeScript, Tailwind, App Router), remove starter content, set page metadata, confirm `.env.local` is gitignored. Not: any analysis logic, API route, or finished UI.
- **Owner:** full-stack
- **Owned files:** `package.json`, `tsconfig.json`, `next.config.*`, Tailwind/PostCSS config, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `public/`, `.gitignore`
- **Dependencies:** none
- **Interfaces/contracts:** none
- **Integration requirements:** `npm run build` must pass before the first commit
- **Estimate:** 8 min
- **Acceptance criteria:** dev server renders a placeholder page; production build succeeds; `.env.local` is not tracked
- **Size:** S

### T-002 — Public repository and first deploy

- **Scope:** Confirm the GitHub repository is public, push the scaffold, import the project into Vercel, record the production URL. Not: custom domain, analytics, CI.
- **Owner:** devops
- **Owned files:** repository settings and deployment configuration only (no source files)
- **Dependencies:** T-001
- **Interfaces/contracts:** none
- **Integration requirements:** production deployment must build from the repo, not a local upload
- **External dependency:** GitHub repo public, Vercel account connected
- **Estimate:** 8 min
- **Acceptance criteria:** the production URL serves the placeholder page; the repository is publicly readable
- **Size:** S

### T-003 — Report and request contracts

- **Scope:** Define zod schemas and inferred TypeScript types for the report, the request, and URL checks. Create `.env.example`.
- **Owned files:** `lib/schemas.ts`, `.env.example`
- **Dependencies:** none (uses T-001's TypeScript setup)
- **Interfaces/contracts:**

```
Report = {
  riskLevel: "low" | "suspicious" | "high",
  verdict: string,
  scamCategory: string,
  redFlags: string[],
  evidence: string,
  suspiciousRequests: string[],
  recommendedActions: string[],
  thingsToAvoid: string[],
  confidence: { level: "low" | "medium" | "high", explanation: string }
}

AnalyzeInput = { text: string; urlChecks: UrlCheck[] }
UrlCheck     = { url: string; signals: { code: string; label: string }[] }
AnalyzeResponse = { report: Report; urlChecks: UrlCheck[] }
```

- **Integration requirements:** every later task imports these types; changing them requires updating this contract first
- **Estimate:** 8 min
- **Acceptance criteria:** a valid fixture parses; a malformed fixture is rejected; TypeScript compiles
- **Size:** S

### T-004 — Gemini provider module

- **Scope:** Implement `analyzeSubmission` behind a provider interface. Use structured JSON output with a response schema; put the analysis rules in the system instruction (nine report parts, evidence vs. suspicion, no "safe" claims, no reputation-check claims, English output for any input language). Read the model from `GEMINI_MODEL`. Retry once on invalid JSON, then throw a typed error.
- **Owner:** AI/backend
- **Owned files:** `lib/ai/provider.ts`, `lib/ai/gemini.ts`
- **Dependencies:** T-003
- **Interfaces/contracts:** `analyzeSubmission(input: AnalyzeInput): Promise<Report>`; typed errors `AiUnavailableError`, `AiInvalidResponseError`
- **Integration requirements:** consumed only by the route; the route must not import the Gemini SDK directly
- **External dependency:** `GEMINI_API_KEY` available
- **Estimate:** 16 min
- **Acceptance criteria:** a direct call with a sample scam message returns a schema-valid report; a missing key produces a typed failure, not a crash; invalid JSON is retried once and then fails cleanly
- **Size:** M

### T-005 — Analysis API route

- **Scope:** Implement `POST /api/analyze`: parse and validate the body, enforce the initial size cap, call the provider with empty `urlChecks`, validate the response with zod, map failures to the documented error codes.
- **Owner:** backend
- **Owned files:** `app/api/analyze/route.ts`
- **Dependencies:** T-003, T-004
- **Interfaces/contracts:**

```
POST /api/analyze  { text: string }
  200 { report, urlChecks }
  400 INVALID_INPUT | 413 TOO_LARGE | 429 RATE_LIMITED
  422 AI_INVALID   | 502 AI_FAILED
  error body: { error: { code, message } }
```

- **Integration requirements:** this route is the only server entry point; it must return JSON for every failure path
- **Estimate:** 12 min
- **Acceptance criteria:** valid request returns a schema-valid report; empty input returns 400; oversized input returns 413; a simulated provider failure returns 502 with a readable message
- **Size:** M

### T-006 — Form and minimal report (vertical slice)

- **Scope:** Client form with a textarea and Analyse button; POST to the route; loading state; minimal report showing risk level, verdict and category; error banner. Page shell only.
- **Owner:** frontend
- **Owned files:** `app/page.tsx`, `components/SubmissionForm.tsx`, `components/ReportView.tsx`
- **Dependencies:** T-005
- **Interfaces/contracts:** consumes `POST /api/analyze`; `ReportView` accepts `{ report, urlChecks }`
- **Integration requirements:** CP1 — verify the page-to-API contract against the deployed app
- **Estimate:** 16 min
- **Acceptance criteria:** pasting a sample message on the public URL shows a report; the loading state is visible; an API error is shown clearly and the form remains usable
- **Size:** M

### T-007 — Full nine-section report UI

- **Scope:** Render all nine report parts in order, with a colour-coded risk badge, a confidence block, and a link-checks block when `urlChecks` is non-empty. Semantic headings and responsive layout.
- **Owner:** frontend
- **Owned files:** `components/ReportView.tsx`, `components/RiskBadge.tsx`
- **Dependencies:** T-006
- **Interfaces/contracts:** consumes `Report` and `UrlCheck[]`
- **Integration requirements:** CP2 (with T-010) — report renders URL signals correctly
- **Estimate:** 12 min
- **Acceptance criteria:** all nine sections are visible for a sample report; risk levels are visually distinct; URL signals are listed when present; no horizontal overflow at 360px
- **Size:** M

### T-008 — Edge states, examples, privacy note

- **Scope:** Client-side validation, character counter, inline errors, three example submissions (phishing SMS, job scam, benign message), privacy note and a warning not to paste passwords, card numbers or OTPs.
- **Owner:** frontend
- **Owned files:** `components/SubmissionForm.tsx`, `app/page.tsx`
- **Dependencies:** T-006
- **Interfaces/contracts:** examples must use the same submit path as pasted content
- **Integration requirements:** examples must produce real analyses, not canned reports
- **Estimate:** 8 min
- **Acceptance criteria:** each example fills the input; empty submit shows an inline error without a request; counter reflects the limit; privacy and warning text are visible
- **Size:** S

### T-009 — URL extraction and deterministic checks

- **Scope:** Pure functions to extract URLs from text (dedupe, cap at 10, tolerate missing scheme) and to check each URL: IP-literal host, `@` in authority, punycode/look-alike characters, shortener hosts, unusual TLDs, missing HTTPS, excessive subdomains, long paths or queries, explicit port, embedded credentials. No network access.
- **Owner:** backend
- **Owned files:** `lib/url-checks.ts`
- **Dependencies:** T-003
- **Interfaces/contracts:** `extractUrls(text): string[]`; `checkUrl(url): UrlCheck`
- **Integration requirements:** must never perform DNS or HTTP requests
- **Estimate:** 15 min
- **Acceptance criteria:** a fixture list triggers the expected signal codes for each rule; a benign URL produces no signals; the module contains no network calls
- **Size:** M

### T-010 — Wire URL checks into analysis

- **Scope:** Route extracts URLs, runs checks, passes `urlChecks` to the provider, and returns them in the response.
- **Owner:** backend
- **Owned files:** `app/api/analyze/route.ts`
- **Dependencies:** T-005, T-009
- **Interfaces/contracts:** no contract change; `urlChecks` was always part of the response
- **Integration requirements:** CP2 — verify URL module, provider prompts, route and report UI together
- **Estimate:** 7 min
- **Acceptance criteria:** a URL-only submission returns signals and a report referencing them; a benign link is described as "no structural red flags", never "safe"; a message with inline links analyses both
- **Size:** S

### T-011 — PDF download

- **Scope:** Generate the report PDF in the browser with jsPDF: title, date/time, all nine sections, URL findings, and a footer explaining what the analysis does and does not cover. Multi-page and text-wrapped. Download button disabled until a report exists.
- **Owner:** frontend
- **Owned files:** `lib/pdf.ts`, `components/DownloadButton.tsx`, one integration line in `components/ReportView.tsx`
- **Dependencies:** T-007
- **Interfaces/contracts:** `downloadReportPdf(report, { urlChecks, generatedAt }): void`
- **Integration requirements:** CP3 — verify the PDF matches the on-screen report
- **Estimate:** 11 min
- **Acceptance criteria:** the button downloads a named PDF; the file contains all sections, the date and the disclaimer; text is readable and not clipped across pages
- **Size:** M

### T-012 — Request size and rate guards

- **Scope:** Body and character caps, maximum URL count, a best-effort in-memory per-IP fixed-window limit (about 10 requests/minute) returning 429 with `Retry-After`. Document that serverless limits are per instance.
- **Owner:** backend
- **Owned files:** `lib/rate-limit.ts`, `app/api/analyze/route.ts`
- **Dependencies:** T-005
- **Interfaces/contracts:** existing error codes only
- **Integration requirements:** CP4 — confirm normal flow is unaffected
- **Estimate:** 7 min
- **Acceptance criteria:** the 11th rapid request returns 429; oversized input returns 413; a normal single request still succeeds
- **Size:** S

### T-013 — Visual polish and mobile pass

- **Scope:** Tighten layout, spacing, typography and colour; add favicon and social metadata; verify keyboard focus, disabled states, and phone-width layout.
- **Owner:** frontend/design
- **Owned files:** `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `components/*.tsx` (styling only)
- **Dependencies:** MS2 complete
- **Interfaces/contracts:** none
- **Integration requirements:** no behaviour changes; re-run the main flow after styling
- **Estimate:** 9 min
- **Acceptance criteria:** no horizontal scroll at 360px; focus styles visible; title and description metadata set; the full flow still works
- **Size:** S

### T-014 — README, deploy, acceptance pass (evaluation slice)

- **Scope:** Write the README (overview, stack, setup, env vars, deploy, limitations, safety notes), run the final production deploy, and execute acceptance criteria AC1–AC11 with recorded evidence. Verify the API key is absent from the client bundle and the repository.
- **Owner:** devops/QA
- **Owned files:** `README.md`, deployment configuration
- **Dependencies:** T-001–T-013
- **Interfaces/contracts:** none
- **Integration requirements:** CP5 — final end-to-end pass on the public URL
- **Estimate:** 40 min
- **Acceptance criteria:** every acceptance criterion in `docs/PROJECT_SPEC.md` §10 is marked pass with evidence, or explicitly waived by the user; the app is publicly reachable; the repository is public; no key is exposed
- **Size:** M

## Integration & Shared Files

This is a solo build, so no two tasks edit concurrently. Files touched by more than one task are listed here, and the later touch is an explicit checkpoint.

| File | Tasks | Resolution |
|---|---|---|
| `app/page.tsx` | T-006 → T-008 → T-013 | Sequential; each task owns its own change |
| `components/SubmissionForm.tsx` | T-006 → T-008 → T-013 | Sequential |
| `components/ReportView.tsx` | T-006 → T-007 → T-011 → T-013 | Sequential; T-011 adds only the download control |
| `app/api/analyze/route.ts` | T-005 → T-010 → T-012 | Sequential; contract fixed in T-003 |
| `lib/ai/gemini.ts` | T-004 only | URL signals are already part of the input contract, so no later rewrite |

**Checkpoints:**

- **CP1 (after T-006):** page ↔ API contract works on the deployed URL.
- **CP2 (after T-010):** URL module ↔ provider ↔ route ↔ report UI work together.
- **CP3 (after T-011):** PDF matches the rendered report.
- **CP4 (after T-012):** guards do not break the normal flow.
- **CP5 (at T-014):** full acceptance pass on production.

## Dependencies & Setup

**Tools present:** Node 26.13.1, npm 11.20.0, pnpm 12.21.0.

**Packages:**

- Scaffold: `npx create-next-app@latest` (TypeScript, Tailwind, App Router)
- Runtime: `npm install zod jspdf @google/genai`

**Environment variables (`.env.local`, never committed):**

| Variable | Required | Purpose |
|---|---|---|
| `DEEPSEEK_API_KEY` | no | Temporary primary provider for the hackathon; remove after the event |
| `DEEPSEEK_MODEL` | no | DeepSeek model override; defaults to `deepseek-flash` |
| `GROQ_API_KEY` | no | Optional middle fallback provider |
| `GROQ_MODEL` | no | Groq model override; defaults to `llama-3.3-70b-versatile` |
| `GEMINI_API_KEY` | no | Last-resort fallback; free tier is 20 requests/day |
| `GEMINI_MODEL` | no | Model ID override; defaults to `gemini-3.8-flash` |

At least one provider key is required.

**Run commands:** `npm run dev`; `npm run build`; `npm run start`.

**External dependencies (blockers):**

- A working Gemini API key (blocks T-004).
- A public GitHub repository (already exists: `Synergy1610/promptwars-quadai`).
- A Vercel account connected to that repository (blocks T-002).

## Risks & Assumptions

| Risk / assumption | Mitigation |
|---|---|
| Gemini key or model ID unavailable on the day | Verify before T-004; model configurable via env; typed error surfaces clearly |
| Gemini outage or high-demand 503/504 | Key-driven fallback chain behind `lib/ai/provider.ts`; reports still validated by the same zod schema |
| Gemini free-tier daily quota (20 requests/model/day) | DeepSeek primary during the hackathon; Groq and Gemini are optional fallbacks |
| DeepSeek key must be removed after the event | Provider is skipped automatically when its key is absent; no code change needed |
| Model returns malformed JSON | zod validation plus one retry, then a clear 422 |
| Vercel function time limit | Keep prompts small; set an explicit `maxDuration` on the route |
| jsPDF layout clipping long text | Generate from report data with wrapping; verify on a long sample and on mobile |
| In-memory rate limiting is per instance on serverless | Accepted as best-effort; documented; size caps remain the primary guard |
| 3-hour soft budget | 137 build + 40 evaluation + 3 slack; cut T-012/T-013 first if behind, never the evaluation slice |
| URL analysis implying safety | Prompt and UI wording must say "no structural red flags", never "safe"; no reputation claims |
| API abuse / cost | Size caps, URL cap, best-effort rate limit |
| No storage | Nothing persists server-side; the PDF is generated client-side |
