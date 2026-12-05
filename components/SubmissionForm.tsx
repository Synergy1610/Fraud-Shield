"use client";

import type { FormEvent } from "react";
import { ArrowRight, Languages, Lock, TriangleAlert } from "lucide-react";
import { MAX_INPUT_CHARS } from "@/lib/constants";

const EXAMPLES = [
  {
    label: "Phishing SMS",
    text: "URGENT: Your SBI account will be blocked today. Complete KYC now at http://sbi-kyc-verify.xyz and share the OTP sent to your phone.",
  },
  {
    label: "Job scam",
    text: "Congratulations! You have been selected for a work-from-home job with a salary of Rs 45,000 per month. Pay a refundable registration fee of Rs 1,999 today and WhatsApp your Aadhaar and PAN card to start immediately.",
  },
  {
    label: "Harmless message",
    text: "Hey, are we still meeting for coffee at 5? I will be at the usual place near the station.",
  },
];

type SubmissionFormProps = {
  text: string;
  loading: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function SubmissionForm({
  text,
  loading,
  error,
  onChange,
  onSubmit,
}: SubmissionFormProps) {
  const remaining = MAX_INPUT_CHARS - text.length;

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-lg border border-rule bg-surface p-4 shadow-sm"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label
            htmlFor="submission"
            className="text-sm font-semibold text-ink"
          >
            Message or link
          </label>
          <span
            aria-live="polite"
            className={`font-mono text-[10px] uppercase tracking-[0.1em] ${
              remaining < 500 ? "text-suspicious" : "text-muted"
            }`}
          >
            {remaining.toLocaleString()} left
          </span>
        </div>
        <textarea
          id="submission"
          name="submission"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          rows={5}
          maxLength={MAX_INPUT_CHARS}
          placeholder="Paste the SMS, email, WhatsApp message, or URL here…"
          aria-invalid={Boolean(error)}
          aria-describedby="submission-help submission-error"
          className="min-h-32 w-full resize-y rounded-md border border-rule bg-paper px-3.5 py-3 text-[15px] leading-7 text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
        <p id="submission-help" className="text-xs leading-5 text-muted">
          Messages in any language are welcome. The report is written in English.
        </p>
      </div>

      {error ? (
        <p
          id="submission-error"
          role="alert"
          aria-live="assertive"
          className="mt-3 flex items-start gap-2 rounded-md border border-high/30 bg-high/5 px-3 py-2 text-sm leading-5 text-high"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p id="submission-error" className="sr-only" aria-live="assertive" />
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Checking…" : "Check it"}
          {!loading ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            Try an example
          </span>
          {EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => onChange(example.text)}
              className="rounded-full border border-rule px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-rule pt-3 text-xs leading-5 text-muted">
        <p className="flex items-start gap-2">
          <Languages className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Any language in, English report out.
        </p>
        <p className="flex items-start gap-2">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Sent to the AI provider for analysis; not stored by this app.
        </p>
        <p className="flex items-start gap-2">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-suspicious" aria-hidden="true" />
          Do not paste passwords, card numbers, or one-time passwords.
        </p>
      </div>
    </form>
  );
}
