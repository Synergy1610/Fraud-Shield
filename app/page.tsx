"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReportView } from "@/components/ReportView";
import { SubmissionForm } from "@/components/SubmissionForm";
import { MAX_INPUT_CHARS } from "@/lib/constants";
import type { AnalyzeResponse } from "@/lib/schemas";

export default function Home() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = text.trim();
    if (!trimmed) {
      setError("Paste a message or link to analyse.");
      return;
    }
    if (trimmed.length > MAX_INPUT_CHARS) {
      setError(`Keep the submission under ${MAX_INPUT_CHARS.toLocaleString()} characters.`);
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

      const body = (await response.json().catch(() => null)) as
        | AnalyzeResponse
        | { error?: { message?: string } }
        | null;

      if (!response.ok) {
        setError(
          (body as { error?: { message?: string } } | null)?.error?.message ??
            "Something went wrong. Please try again.",
        );
        return;
      }

      setResult(body as AnalyzeResponse);
    } catch {
      setError("Could not reach the analysis service. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-10 sm:px-8 sm:py-16">
      <header className="flex flex-col gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
          Fraud Shield
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
          Check a suspicious message or link
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Paste a message or URL and get a clear explanation of the risks, the
          tactics behind it, and what to do next.
        </p>
      </header>

      <SubmissionForm
        text={text}
        loading={loading}
        error={error}
        onChange={setText}
        onSubmit={handleSubmit}
      />

      {loading ? (
        <div
          aria-live="polite"
          className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center gap-3 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            <span className="size-4 animate-spin rounded-full border-2 border-zinc-300 border-t-emerald-600" />
            Analysing the submission…
          </div>
        </div>
      ) : null}

      <div ref={reportRef}>
        {result ? <ReportView report={result.report} urlChecks={result.urlChecks} /> : null}
      </div>
    </main>
  );
}
