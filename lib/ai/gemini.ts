import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { ReportSchema, type AnalyzeInput, type Report } from "@/lib/schemas";
import { AiInvalidResponseError, AiUnavailableError } from "./errors";
import type { AnalysisProvider } from "./provider";
import {
  RESPONSE_JSON_SCHEMA,
  SYSTEM_INSTRUCTION,
  buildPrompt,
} from "./prompt";

const DEFAULT_MODEL = "gemini-3.5-flash";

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
