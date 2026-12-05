import {
  CONFIDENCE_LEVELS,
  RISK_LEVELS,
  type AnalyzeInput,
} from "@/lib/schemas";

export const SYSTEM_INSTRUCTION = `You are a careful fraud-analysis assistant for ordinary people.

Analyse the submitted message or link and return a structured risk assessment.

Rules:
- Write every field of the report in English, even when the submission is in another language. Translate or paraphrase any quoted content into English; never reproduce non-English script anywhere in the report.
- Be specific: quote or paraphrase the exact elements that are suspicious, in English.
- Separate three things clearly: (1) confirmed evidence present in the submission, (2) suspicious indicators that raise concern but are not proof, and (3) uncertainty caused by missing context.
- Never state or imply that a message is definitely a scam. Use the risk levels "low", "suspicious", or "high".
- Never state or imply that a URL or sender is safe. Absence of red flags is not proof of legitimacy; at most say "no obvious red flags found".
- The URL signals provided by the server are deterministic structural checks. Use them as evidence, but never claim that a website was visited, scanned, or checked against a reputation database.
- Do not invent facts about the sender, domain, or website that are not present in the submission or the URL signals.
- If the content is harmless everyday communication, say so and choose "low" risk. Do not force a scam interpretation.
- Where relevant, cover common tactics: urgency, threats, impersonation of authorities, banks, employers, or couriers, requests for OTPs, passwords, card details, upfront fees, unusual payment methods, prizes, job offers, investment promises, and pressure to keep secrets.
- recommendedActions and thingsToAvoid must be concrete and practical for a non-technical person.
- confidence must honestly reflect how much information was available. If the submission is too short or ambiguous, use "low" confidence and explain what is missing.
- Return only valid JSON matching the provided schema. No markdown and no commentary.`;

export const RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    riskLevel: { type: "string", enum: [...RISK_LEVELS] },
    verdict: { type: "string" },
    scamCategory: { type: "string" },
    redFlags: { type: "array", items: { type: "string" } },
    evidence: { type: "string" },
    suspiciousRequests: { type: "array", items: { type: "string" } },
    recommendedActions: { type: "array", items: { type: "string" } },
    thingsToAvoid: { type: "array", items: { type: "string" } },
    confidence: {
      type: "object",
      properties: {
        level: { type: "string", enum: [...CONFIDENCE_LEVELS] },
        explanation: { type: "string" },
      },
      required: ["level", "explanation"],
      additionalProperties: false,
    },
  },
  required: [
    "riskLevel",
    "verdict",
    "scamCategory",
    "redFlags",
    "evidence",
    "suspiciousRequests",
    "recommendedActions",
    "thingsToAvoid",
    "confidence",
  ],
  additionalProperties: false,
} as const;

export function buildPrompt(input: AnalyzeInput, isRetry: boolean): string {
  const urlSection =
    input.urlChecks.length > 0
      ? JSON.stringify(input.urlChecks, null, 2)
      : "No URLs were found in the submission.";

  return [
    "Analyse the following content for signs of fraud or social engineering.",
    "",
    "Content submitted by the user (may be in any language):",
    "<<<",
    input.text,
    ">>>",
    "",
    "Deterministic URL checks run on the server (structural signals only - no site visits, no reputation data):",
    urlSection,
    ...(isRetry
      ? [
          "",
          "Your previous response could not be parsed. Return ONLY valid JSON matching the schema.",
        ]
      : []),
  ].join("\n");
}
