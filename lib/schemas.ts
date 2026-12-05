import { z } from "zod";
import { MAX_INPUT_CHARS, MAX_URLS } from "./constants";

export { MAX_INPUT_CHARS, MAX_URLS };

export const RISK_LEVELS = ["low", "suspicious", "high"] as const;
export const CONFIDENCE_LEVELS = ["low", "medium", "high"] as const;

export const UrlSignalSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
});

export const UrlCheckSchema = z.object({
  url: z.string().min(1),
  signals: z.array(UrlSignalSchema).max(50),
});

export const ReportSchema = z.object({
  riskLevel: z.enum(RISK_LEVELS),
  verdict: z.string().min(1),
  scamCategory: z.string().min(1),
  redFlags: z.array(z.string().min(1)),
  evidence: z.string().min(1),
  suspiciousRequests: z.array(z.string().min(1)),
  recommendedActions: z.array(z.string().min(1)),
  thingsToAvoid: z.array(z.string().min(1)),
  confidence: z.object({
    level: z.enum(CONFIDENCE_LEVELS),
    explanation: z.string().min(1),
  }),
});

export const AnalyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste a message or link to analyse.")
    .max(
      MAX_INPUT_CHARS,
      `Keep the submission under ${MAX_INPUT_CHARS.toLocaleString()} characters.`,
    ),
});

export const AnalyzeInputSchema = z.object({
  text: z.string().min(1).max(MAX_INPUT_CHARS),
  urlChecks: z.array(UrlCheckSchema).max(MAX_URLS).default([]),
});

export const AnalyzeResponseSchema = z.object({
  report: ReportSchema,
  urlChecks: z.array(UrlCheckSchema),
});

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];
export type UrlSignal = z.infer<typeof UrlSignalSchema>;
export type UrlCheck = z.infer<typeof UrlCheckSchema>;
export type Report = z.infer<typeof ReportSchema>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
export type AnalyzeInput = z.infer<typeof AnalyzeInputSchema>;
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;
