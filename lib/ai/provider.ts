import type { AnalyzeInput, Report } from "@/lib/schemas";
import {
  AiInvalidResponseError,
  AiUnavailableError,
} from "./errors";

export { AiInvalidResponseError, AiUnavailableError } from "./errors";

/**
 * The single AI boundary: the route depends on this module, never on a
 * specific SDK. Providers are tried in order, and any provider without a key
 * is skipped. Removing a key is enough to take that provider out of the chain.
 */
export interface AnalysisProvider {
  analyzeSubmission(input: AnalyzeInput): Promise<Report>;
}

type Attempt = {
  name: string;
  run: () => Promise<Report>;
};

function configuredAttempts(input: AnalyzeInput): Attempt[] {
  const attempts: Attempt[] = [];

  if (process.env.DEEPSEEK_API_KEY?.trim()) {
    attempts.push({
      name: "DeepSeek",
      run: async () =>
        (await import("./deepseek")).deepSeekProvider.analyzeSubmission(input),
    });
  }

  if (process.env.GROQ_API_KEY?.trim()) {
    attempts.push({
      name: "Groq",
      run: async () =>
        (await import("./groq")).groqProvider.analyzeSubmission(input),
    });
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    attempts.push({
      name: "Gemini",
      run: async () =>
        (await import("./gemini")).geminiProvider.analyzeSubmission(input),
    });
  }

  return attempts;
}

export async function analyzeSubmission(input: AnalyzeInput): Promise<Report> {
  const attempts = configuredAttempts(input);

  if (attempts.length === 0) {
    throw new AiUnavailableError("No AI provider is configured.");
  }

  let lastError: unknown = null;

  for (let index = 0; index < attempts.length; index += 1) {
    const attempt = attempts[index];

    try {
      return await attempt.run();
    } catch (error) {
      lastError = error;

      const isProviderFailure =
        error instanceof AiUnavailableError ||
        error instanceof AiInvalidResponseError;

      if (!isProviderFailure) {
        throw error;
      }

      const next = attempts[index + 1];
      if (next) {
        console.warn(
          `[analyze] ${attempt.name} failed; falling back to ${next.name}:`,
          error instanceof Error ? error.message : "unknown error",
        );
      }
    }
  }

  throw lastError ?? new AiUnavailableError("All AI providers failed.");
}
