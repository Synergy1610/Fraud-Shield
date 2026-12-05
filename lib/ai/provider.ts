import type { AnalyzeInput, Report } from "@/lib/schemas";
import {
  AiInvalidResponseError,
  AiUnavailableError,
} from "./errors";

export { AiInvalidResponseError, AiUnavailableError } from "./errors";

/**
 * The single AI boundary: the route depends on this module, never on a
 * specific SDK. Gemini is primary; Groq is an optional fallback when its key
 * is configured.
 */
export interface AnalysisProvider {
  analyzeSubmission(input: AnalyzeInput): Promise<Report>;
}

export async function analyzeSubmission(input: AnalyzeInput): Promise<Report> {
  const { geminiProvider } = await import("./gemini");

  try {
    return await geminiProvider.analyzeSubmission(input);
  } catch (error) {
    const isProviderFailure =
      error instanceof AiUnavailableError || error instanceof AiInvalidResponseError;

    if (!isProviderFailure || !process.env.GROQ_API_KEY?.trim()) {
      throw error;
    }

    console.warn(
      "[analyze] Primary provider failed; falling back to Groq:",
      error instanceof Error ? error.message : "unknown error",
    );

    const { groqProvider } = await import("./groq");
    return groqProvider.analyzeSubmission(input);
  }
}
