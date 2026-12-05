# Project Specification: Fraud Shield — AI Scam Detection Platform

## 1. Problem statement and goals

People receive scam attempts every day by SMS, WhatsApp, and email. The messages are getting harder to spot, especially as AI makes fake voices, faces, and official-sounding text cheap to produce. Most victims only realise something was wrong after they've paid or shared personal details.

**Goal:** a trustworthy, accessible website where anyone can paste a suspicious message or link and receive a clear explanation of the risks: what's suspicious about it, why, which tactic is being used, and what to do next.

**Core principle:** help people spot suspicious communications before they become victims.

**Non-goal:** this product does not claim to prove a message is a scam. It explains risk and uncertainty honestly.

## 2. Hackathon context and constraints

| Item | Value | Source |
|---|---|---|
| Event | PromptWars Bengaluru 2026 — "Fraud Shield: Fighting AI-Powered Scams" | user-confirmed |
| Chosen stage | Stage 01 — The Approach | user-confirmed |
| Team | Solo | user-confirmed |
| Time limit | Roughly 3 hours, flexible (not confirmed as hard) | user-confirmed |
| Must be publicly deployed | Yes | user-confirmed |
| Must have a public GitHub repository | Yes | user-confirmed |
| Must be built during the hackathon, not pre-built | Yes | user-confirmed |
| Planning scope | Specification only: no code, no AI prompt text, no build steps | user-confirmed |

## 3. Target users and core use cases

**Target users:** ordinary, non-technical people who have received a message or link that feels off. Many will be on a phone.

**Core use cases:**
- **UC1 — Check a message.** A user pastes an SMS, WhatsApp message, or email and gets a full report.
- **UC2 — Check a link.** A user pastes a URL that arrived in a message and gets a report focused on what the link's structure reveals.
- **UC3 — Check a message containing links.** A message with URLs embedded in it is analysed as text, and the links inside it are also checked.
- **UC4 — Keep the report.** A user downloads the report as a PDF to show a family member or keep as a record.
- **UC5 — Try a sample.** A user who has nothing to paste can run a built-in example to see how the tool works.

## 4. Functional requirements

Each requirement is labelled **user-confirmed**, **assumption**, or **suggestion** (not yet approved).

### 4.1 Submission
- **FR1.** The app accepts a text message, a URL, or both, in a single input. *(user-confirmed; "single input" is an assumption)*
- **FR2.** Input is validated on the server: size limits, type checks, and empty input rejected with a clear message. *(user-confirmed)*
- **FR3.** The user does not choose a scam category; the system identifies it. *(user-confirmed)*
- **FR4.** The app offers one-click example submissions so users can see how it works without pasting anything. *(suggestion)*
- **FR5.** Any language is accepted as input; the report is written in English. *(user-confirmed)*

### 4.2 Analysis
- **FR6.** The backend extracts URLs from the submission and runs fixed, rule-based checks on each one (for example: IP address instead of a domain, look-alike characters, unusual top-level domains, `@` in the address, URL shorteners). No site is visited and no reputation database is queried. *(user-confirmed)*
- **FR7.** Gemini receives the submission together with the URL check results and returns a structured report. *(user-confirmed)*
- **FR8.** The backend validates Gemini's response before showing it, and shows a clear error if the response is unusable. *(user-confirmed; the "clear error" behaviour is an assumption)*

### 4.3 The report
The report contains these nine parts. *(all user-confirmed)*
- **FR9.** Risk level: one of Low, Suspicious, or High Risk.
- **FR10.** Verdict: a one-line summary such as "likely fraudulent", "potentially suspicious", or "no obvious red flags found".
- **FR11.** Scam category: the likely type, from the list in Section 3 of your brief, or "other emerging pattern".
- **FR12.** Red flags: the specific suspicious elements found.
- **FR13.** Evidence and explanation: why each red flag is concerning and how it relates to known scam tactics.
- **FR14.** Suspicious requests or tactics: requests for money, OTPs, personal information, upfront fees, unusual payment methods, urgency, or impersonation.
- **FR15.** Recommended actions: what to do next.
- **FR16.** Things to avoid.
- **FR17.** Confidence and uncertainty: a plain statement of how sure the analysis is and what information is missing.

**Report quality rules:**
- **FR18.** The system must distinguish confirmed evidence, suspicious indicators, and uncertainty. *(user-confirmed)*
- **FR19.** The system must not label every unfamiliar message as fraudulent. *(user-confirmed)*
- **FR20.** For URLs, the report must never say a site is "safe" because the address looks normal, and must never claim a reputation check was performed. *(user-confirmed)*

### 4.4 Download
- **FR21.** After analysis, a single button downloads the report as a PDF file, generated in the browser. *(user-confirmed)*
- **FR22.** The PDF contains the full report, the date and time, and a short note on what the analysis does and does not cover. *(suggestion)*

### 4.5 Storage
- **FR23.** No analysis is stored on the server. A report exists only in the user's browser until they leave the page. *(user-confirmed)*

## 5. Out of scope

- Real-time call monitoring, deepfake detection, live communication interception. *(user-confirmed)*
- Visiting or inspecting websites, and checking domain reputation or malicious-URL databases. *(user-confirmed)*
- User accounts and login. *(user-confirmed)*
- Server-side storage, history across devices, public feeds. *(user-confirmed)*
- Reports in languages other than English. *(user-confirmed for the MVP)*
- Image, audio, or file uploads. *(assumption — not requested)*

## 6. User flow

1. The user opens the site and sees a short explanation and one input box.
2. The user pastes a message or link, or clicks an example.
3. The user clicks **Analyse**.
4. A loading state appears while the analysis runs.
5. The report appears, starting with the risk level and verdict, followed by the detail sections.
6. The user can download the PDF or analyse something else.

**UX expectations:** *(user-confirmed)* mobile-friendly, accessible to non-technical users, simple, visually polished and professional, with fast, useful feedback.

## 7. Architecture and technical constraints

**Stack:** Next.js (React) full-stack. *(user-confirmed)*

```
Browser (form, report, PDF download)
            │
            ▼
Next.js API route  ── validates input
                   ── extracts URLs, runs rule-based checks
                   ── calls the configured AI provider through one adapter module
                   ── validates the response
                   ▼
            DeepSeek / Groq / Gemini
```

- **TC1.** The AI call sits behind a single, separate module so the model or provider can be swapped without touching the rest of the app. *(user-confirmed)*
- **TC1a.** Providers are tried in a key-driven chain: DeepSeek (temporary hackathon provider) → Groq (optional) → Gemini. A provider without a key is skipped, and at least one provider is required. Removing the DeepSeek key after the event needs no code change. *(user-confirmed)*
- **TC2.** AI provider API keys are backend environment variables only. They are never shipped to the browser and never committed to the repository. *(user-confirmed)*
- **TC3.** The PDF is generated in the browser from the report data; the server does not generate files. *(assumption)*
- **TC4.** Deployment target: a host that runs Next.js server-side code, such as Vercel. *(suggestion — you'll confirm the platform on the day)*
- **TC5.** Avoid infrastructure beyond what is needed: no database, no auth, no extra services. *(user-confirmed)*

## 8. Security and privacy

- **SP1.** The API keys never reach the frontend. *(user-confirmed)*
- **SP2.** User-submitted content is sent to the configured AI provider for analysis and is not stored by the app. *(user-confirmed)*
- **SP3.** The site tells users, near the input, that their content goes to an AI service for analysis and is not saved. *(suggestion)*
- **SP4.** The API route limits request size and rate to protect the API key from abuse. *(assumption)*
- **SP5.** Users are advised not to submit their own passwords, card numbers, or OTPs. *(suggestion)*

## 9. MVP milestones

Ordered so that a deployable product exists early and later steps only improve it.

1. **M1 — Skeleton:** Next.js project, page with input box and Analyse button, deployed publicly with an empty repo made public. *(deploy early)*
2. **M2 — End to end:** API route calling Gemini through the adapter, returning a valid report for one message.
3. **M3 — Full report:** all nine report sections displayed, with loading and error states.
4. **M4 — URL checks:** URL extraction and rule-based checks included in the analysis.
5. **M5 — PDF download.**
6. **M6 — Polish:** mobile layout, example submissions, visual refinement, README.

## 10. Acceptance criteria

- **AC1.** A pasted message returns a report with all nine sections.
- **AC2.** A pasted URL returns a report that includes the rule-based URL findings.
- **AC3.** A message with links handles both the text and the links.
- **AC4.** A harmless message is not labelled as fraudulent, and the report states its uncertainty.
- **AC5.** The PDF button downloads a file containing the full report.
- **AC6.** The API key does not appear in any file sent to the browser or in the repository.
- **AC7.** Nothing from a submission is retained after the report is returned.
- **AC8.** The app is usable and readable on a phone-sized screen.
- **AC9.** Empty or oversized input produces a clear error, not a crash.
- **AC10.** If Gemini fails or returns something unusable, the user sees a clear error and can retry.
- **AC11.** The app is publicly reachable at a URL, and the GitHub repository is public.

## 11. Open questions and assumptions

These don't block the MVP. Defaults are in brackets; change any of them at review.

| # | Item | Default |
|---|---|---|
| 1 | Deployment platform | [Vercel] |
| 2 | Single input box for both text and URLs | [Yes] |
| 3 | PDF generated in the browser | [Yes] |
| 4 | Which Gemini model to use | [Decide on the day; a current stable model] |
| 5 | Include example submissions | [Yes] |
| 6 | Maximum input size | [Around 5,000 characters] |
| 7 | Short privacy notice near the input | [Yes] |
| 8 | Basic request limits on the API route | [Yes] |
| 9 | Warning not to paste own passwords, card numbers, or OTPs | [Yes] |
