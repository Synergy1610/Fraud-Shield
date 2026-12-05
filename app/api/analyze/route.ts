import {
  AiInvalidResponseError,
  AiUnavailableError,
  analyzeSubmission,
} from "@/lib/ai/provider";
import { AnalyzeRequestSchema } from "@/lib/schemas";

export const maxDuration = 30;

function jsonError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_INPUT", "The request body must be valid JSON.");
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const tooLarge = parsed.error.issues.some((issue) => issue.code === "too_big");
    return jsonError(
      tooLarge ? 413 : 400,
      tooLarge ? "TOO_LARGE" : "INVALID_INPUT",
      firstIssue?.message ?? "Invalid input.",
    );
  }

  try {
    const report = await analyzeSubmission({
      text: parsed.data.text,
      urlChecks: [],
    });

    return Response.json({ report, urlChecks: [] });
  } catch (error) {
    if (error instanceof AiInvalidResponseError) {
      return jsonError(
        422,
        "AI_INVALID",
        "The AI returned an unusable report. Please try again.",
      );
    }

    if (error instanceof AiUnavailableError) {
      return jsonError(
        502,
        "AI_FAILED",
        error.message.includes("not configured")
          ? "The AI service is not configured yet."
          : "The AI service is unavailable right now. Please try again.",
      );
    }

    console.error("Unexpected analysis error", error);
    return jsonError(500, "INTERNAL", "Something went wrong. Please try again.");
  }
}
