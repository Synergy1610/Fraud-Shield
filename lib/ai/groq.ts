import { ReportSchema, type AnalyzeInput, type Report } from "@/lib/schemas";
import { AiInvalidResponseError, AiUnavailableError } from "./errors";
import { SYSTEM_INSTRUCTION, buildPrompt } from "./prompt";

const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const REQUEST_TIMEOUT_MS = 20_000;
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqChatResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
};

export class GroqProvider {
  async analyzeSubmission(input: AnalyzeInput): Promise<Report> {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      throw new AiUnavailableError(
        "The backup AI service is not configured (GROQ_API_KEY is missing).",
      );
    }

    const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
    let invalidResponse: unknown = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let text: string | undefined;

      try {
        const startedAt = Date.now();
        const response = await fetch(GROQ_URL, {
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
            response_format: { type: "json_object" },
            max_tokens: 2048,
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (!response.ok) {
          const detail = await response.text().catch(() => "");
          console.error(
            `[analyze] Groq request failed with ${response.status}`,
            detail.slice(0, 300),
          );
          throw new AiUnavailableError(
            `The backup AI service returned status ${response.status}.`,
          );
        }

        const data = (await response.json()) as GroqChatResponse;
        text = data.choices?.[0]?.message?.content ?? undefined;
        console.info(`[analyze] Groq responded in ${Date.now() - startedAt}ms`);
      } catch (error) {
        if (error instanceof AiUnavailableError) {
          throw error;
        }
        console.error("[analyze] Groq request failed", error);
        throw new AiUnavailableError(
          "The backup AI service could not complete the analysis.",
          { cause: error },
        );
      }

      if (!text) {
        invalidResponse = new Error("The backup AI returned an empty response.");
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
      "The backup AI returned an unusable report.",
      { cause: invalidResponse },
    );
  }
}

export const groqProvider = new GroqProvider();
