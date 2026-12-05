import type { AnalyzeInput, Report } from "@/lib/schemas";

/**
 * The single AI boundary: the route depends on this module, never on a
 * specific SDK. Swapping providers means replacing the implementation behind
 * `analyzeSubmission`.
 */
export interface AnalysisProvider {
  analyzeSubmission(input: AnalyzeInput): Promise<Report>;
}

/** The AI service could not be reached, was not configured, or rejected the request. */
export class AiUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AiUnavailableError";
  }
}

/** The AI responded, but the response was not a usable report. */
export class AiInvalidResponseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AiInvalidResponseError";
  }
}

export async function analyzeSubmission(input: AnalyzeInput): Promise<Report> {
  const { geminiProvider } = await import("./gemini");
  return geminiProvider.analyzeSubmission(input);
}
