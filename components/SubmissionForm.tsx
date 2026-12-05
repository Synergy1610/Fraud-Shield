"use client";

import type { FormEvent } from "react";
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
      className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2">
        <label
          htmlFor="submission"
          className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          Paste a suspicious message or link
        </label>
        <textarea
          id="submission"
          name="submission"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          rows={7}
          maxLength={MAX_INPUT_CHARS}
          placeholder="Paste an SMS, WhatsApp message, email, or URL here…"
          aria-invalid={Boolean(error)}
          aria-describedby="submission-help submission-error"
          className="w-full resize-y rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base leading-7 text-zinc-900 shadow-inner outline-none placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span id="submission-help">
            The analysis explains risk and uncertainty. It cannot prove a message is a scam.
          </span>
          <span aria-live="polite" className={remaining < 500 ? "font-medium text-amber-600" : ""}>
            {remaining.toLocaleString()} characters left
          </span>
        </div>
      </div>

      <p
        id="submission-error"
        role="alert"
        aria-live="assertive"
        className={`rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200 ${
          error ? "" : "hidden"
        }`}
      >
        {error}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Analysing…" : "Analyse"}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Try an example
          </span>
          {EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => onChange(example.text)}
              className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-emerald-500 hover:text-emerald-800 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-zinc-100 pt-3 text-xs leading-5 text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <p>
          Your text is sent to Google Gemini for analysis and is not stored by this app.
        </p>
        <p>
          Please do not paste your own passwords, card numbers, or one-time passwords (OTPs).
        </p>
      </div>
    </form>
  );
}
