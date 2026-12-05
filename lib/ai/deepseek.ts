import { ReportSchema, type AnalyzeInput, type Report } from "@/lib/schemas";
import { AiInvalidResponseError, AiUnavailableError } from "./errors";
import type { AnalysisProvider } from "./provider";
import {
  RESPONSE_JSON_SCHEMA,
  SYSTEM_INSTRUCTION,
  buildPrompt,
} from "./prompt";

const DEFAULT_MODEL = "deepseek-flash";
const REQUEST_TIMEOUT_MS = 25_000;
const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";

type DeepSeekChatResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
};

class DeepSeekProvider implements AnalysisProvider {
  async analyzeSubmission(input: AnalyzeInput): Promise<Report> {
    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
    if (!apiKey) {
      throw new AiUnavailableError(
        "The primary AI service is not configured (DEEPSEEK_API_KEY is missing).",
      );
    }

    const model = process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_MODEL;
    let invalidResponse: unknown = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let text: string | undefined;

      try {
        const startedAt = Date.now();
        const response = await fetch(DEEPSEEK_URL, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: SYSTEM_INSTRUCTION },
              { role: "user", content: buildPrompt(input, attempt > 0) },
            ],
            temperature: 0.2,
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "scam_report",
                strict: true,
                schema: RESPONSE_JSON_SCHEMA,
              },
            },
            // Reasoning tokens count toward this budget on DeepSeek V4.
            max_tokens: 8192,
            stream: false,
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          console.error(
            `[analyze] DeepSeek request failed with ${response.status}`,
            detail.slice(0, 300),
          );
          throw new AiUnavailableError(
            `The primary AI service returned status ${response.status}.`,
          );
        }

        const data = (await response.json()) as DeepSeekChatResponse;
        text = data.choices?.[0]?.message?.content ?? undefined;
        console.info(`[analyze] DeepSeek responded in ${Date.now() - startedAt}ms`);
      } catch (error) {
        if (error instanceof AiUnavailableError) {
          throw error;
        }
        console.error("[analyze] DeepSeek request failed", error);
        throw new AiUnavailableError(
          "The primary AI service could not complete the analysis.",
          { cause: error },
        );
      }

      if (!text) {
        invalidResponse = new Error("The primary AI returned an empty response.");
        continue;
      }

      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (error) {
        console.error("[analyze] DeepSeek returned invalid JSON", error);
        invalidResponse = error;
        continue;
      }

      const parsed = ReportSchema.safeParse(json);
      if (parsed.success) {
        return parsed.data;
      }
      console.error(
        "[analyze] DeepSeek report failed schema validation",
        parsed.error.issues,
      );
      invalidResponse = parsed.error;
    }

    throw new AiInvalidResponseError(
      "The primary AI returned an unusable report.",
      { cause: invalidResponse },
    );
  }
}

export const deepSeekProvider = new DeepSeekProvider();
