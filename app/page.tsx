// T-006: replace this placeholder with the submission form and report flow.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <header className="flex flex-col gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
          Fraud Shield
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
          Check a suspicious message or link
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Paste a message or URL and get a clear explanation of the risks, the
          tactics behind it, and what to do next.
        </p>
      </header>

      <section
        aria-label="Project status"
        className="rounded-2xl border border-dashed border-zinc-300 p-6 text-sm leading-6 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
      >
        <p className="font-medium text-zinc-700 dark:text-zinc-300">
          Project skeleton
        </p>
        <p className="mt-1">
          The analysis form and report arrive in T-006. This page is a runnable
          placeholder only.
        </p>
      </section>
    </main>
  );
}
