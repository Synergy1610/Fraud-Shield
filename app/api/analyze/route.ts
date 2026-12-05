import {
  AiInvalidResponseError,
  AiUnavailableError,
  analyzeSubmission,
} from "@/lib/ai/provider";
import { MAX_REQUEST_BYTES } from "@/lib/constants";
import { checkRateLimit } from "@/lib/rate-limit";
import { AnalyzeRequestSchema } from "@/lib/schemas";
import { checkUrl, extractUrls } from "@/lib/url-checks";

export const maxDuration = 60;

function jsonError(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

export async function POST(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientKey =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const rateLimit = checkRateLimit(clientKey);
  if (!rateLimit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please wait a moment and try again.",
      { "Retry-After": String(rateLimit.retryAfterSeconds) },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return jsonError(
      413,
      "TOO_LARGE",
      "That submission is too large. Please paste a shorter message or link.",
    );
  }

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
    const urlChecks = extractUrls(parsed.data.text).map(checkUrl);
    const report = await analyzeSubmission({
      text: parsed.data.text,
      urlChecks,
    });

    return Response.json({ report, urlChecks });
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
