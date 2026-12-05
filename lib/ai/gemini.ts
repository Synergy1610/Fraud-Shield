import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  CONFIDENCE_LEVELS,
  RISK_LEVELS,
  ReportSchema,
  type AnalyzeInput,
  type Report,
} from "@/lib/schemas";
import {
  AiInvalidResponseError,
  AiUnavailableError,
  type AnalysisProvider,
} from "./provider";

const DEFAULT_MODEL = "gemini-3.8-flash";

const SYSTEM_INSTRUCTION = `You are a careful fraud-analysis assistant for ordinary people.

Analyse the submitted message or link and return a structured risk assessment.

Rules:
- Write the entire report in English, even when the submission is in another language.
- Be specific: quote or paraphrase the exact elements that are suspicious.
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

const RESPONSE_JSON_SCHEMA = {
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

function buildPrompt(input: AnalyzeInput, isRetry: boolean): string {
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

class GeminiProvider implements AnalysisProvider {
  async analyzeSubmission(input: AnalyzeInput): Promise<Report> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new AiUnavailableError(
        "The AI service is not configured (GEMINI_API_KEY is missing).",
      );
    }

    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const ai = new GoogleGenAI({
      apiKey,
      // Fail fast instead of burning the function's whole budget on the SDK's
      // default five-attempt retry loop.
      httpOptions: {
        timeout: 20_000,
        retryOptions: { attempts: 1 },
      },
    });

    let invalidResponse: unknown = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let text: string | undefined;

      try {
        const startedAt = Date.now();
        const response = await ai.models.generateContent({
          model,
          contents: buildPrompt(input, attempt > 0),
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseJsonSchema: RESPONSE_JSON_SCHEMA,
            temperature: 0.2,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        text = response.text;
        console.info(`[analyze] Gemini responded in ${Date.now() - startedAt}ms`);
      } catch (error) {
        console.error("[analyze] Gemini request failed", error);
        throw new AiUnavailableError(
          "The AI service could not complete the analysis.",
          { cause: error },
        );
      }

      if (!text) {
        invalidResponse = new Error("The AI returned an empty response.");
        continue;
      }

      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (error) {
        invalidResponse = error;
        continue;
      }

      const parsed = ReportSchema.safeParse(json);
      if (parsed.success) {
        return parsed.data;
      }
      invalidResponse = parsed.error;
    }

    throw new AiInvalidResponseError(
      "The AI returned an unusable report.",
      { cause: invalidResponse },
    );
  }
}

export const geminiProvider = new GeminiProvider();
