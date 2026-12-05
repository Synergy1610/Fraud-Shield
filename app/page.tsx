"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ClipboardPaste,
  Languages,
  ListChecks,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { ReportSkeleton } from "@/components/ReportSkeleton";
import { ReportView } from "@/components/ReportView";
import { SubmissionForm } from "@/components/SubmissionForm";
import { MAX_INPUT_CHARS } from "@/lib/constants";
import type { AnalyzeResponse } from "@/lib/schemas";

const STEPS = [
  {
    number: "01",
    title: "Paste it",
    body: "Drop in the SMS, email, WhatsApp message, or link you received.",
    Icon: ClipboardPaste,
  },
  {
    number: "02",
    title: "We inspect it",
    body: "The message and the link structure are checked for known scam patterns.",
    Icon: ScanSearch,
  },
  {
    number: "03",
    title: "Act with clarity",
    body: "Get the risk, the evidence, and concrete next steps.",
    Icon: ListChecks,
  },
] as const;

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
      setError("Paste a message or link to check.");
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
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow"
      >
        Skip to content
      </a>

      <header className="border-b border-rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-md border border-rule bg-surface text-accent">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] sm:text-sm">
              Fraud Shield
            </span>
          </a>
          <nav
            aria-label="Primary"
            className="flex items-center gap-4 text-[11px] font-medium text-muted sm:gap-6 sm:text-sm"
          >
            <a href="#how-it-works" className="transition-colors hover:text-ink">
              How it works
            </a>
            <a href="#privacy" className="transition-colors hover:text-ink">
              Privacy
            </a>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section id="top" className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-6">
          <div className="mx-auto max-w-2xl">
            <figure className="overflow-hidden rounded-lg border border-rule bg-[var(--illustration-bg)]">
              <Image
                src="/hero-illustration.png"
                alt="A suspicious message with “verify your account” highlighted, inspected with a magnifying glass, beside a shield."
                width={1774}
                height={887}
                priority
                sizes="(max-width: 768px) 100vw, 672px"
                className="h-auto w-full"
              />
            </figure>
          </div>

          <div className="mx-auto mt-5 max-w-3xl text-center">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-accent">
              Scam check
            </p>
            <h1 className="mt-2 font-serif text-[2.6rem] leading-[1.04] tracking-[-0.03em] sm:text-5xl lg:text-[3.5rem]">
              Is this <em>safe</em>?
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              Paste a suspicious message or link. We will show you the risk, the
              tactics behind it, and what to do next.
            </p>
          </div>

          <div className="mx-auto mt-5 max-w-2xl">
            <SubmissionForm
              text={text}
              loading={loading}
              error={error}
              onChange={setText}
              onSubmit={handleSubmit}
            />
            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              <span>No sign-up</span>
              <span aria-hidden="true">·</span>
              <span>Nothing stored</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Languages className="size-3.5" aria-hidden="true" />
                Any language
              </span>
            </p>
            <p className="mt-2 text-center text-xs leading-5 text-muted">
              We explain risk signals — we cannot guarantee that a message or link
              is safe.
            </p>
          </div>
        </section>

        <div ref={reportRef} className="scroll-mt-8">
          {loading ? <ReportSkeleton /> : null}
          {result ? (
            <section
              id="report"
              aria-label="Analysis result"
              className="mx-auto mt-10 max-w-4xl px-5 sm:px-8"
            >
              <ReportView report={result.report} urlChecks={result.urlChecks} />
            </section>
          ) : null}
        </div>

        <section
          id="how-it-works"
          className="mx-auto mt-16 max-w-6xl px-5 sm:px-8"
        >
          <div className="border-t border-rule pt-8">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
              How it works
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} className="flex gap-3">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-rule bg-surface text-accent">
                    <step.Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-muted">
                      {step.number}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer id="privacy" className="mt-16 border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm leading-6 text-muted sm:px-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Fraud Shield
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em]">
              Advisory tool · v1
            </p>
          </div>
          <p>
            Fraud Shield explains risk signals. It cannot prove a message is a scam
            or that a link is safe. We do not visit websites, inspect page contents,
            or check domain reputation.
          </p>
          <p>
            Messages in any language are welcome; reports are written in English.
            Your text is sent to the AI provider for analysis and is not stored. Do
            not paste passwords, card numbers, or one-time passwords.
          </p>
        </div>
      </footer>
    </div>
  );
}
