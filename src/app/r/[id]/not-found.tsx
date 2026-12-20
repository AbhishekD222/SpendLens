import Link from 'next/link';

export default function ReportNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-950 px-4 py-16 text-zinc-100">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 text-center">
        <span className="inline-flex h-6 items-center rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 font-mono text-[11px] font-semibold text-emerald-400">
          SpendLens
        </span>
        <h1 className="mt-4 text-xl font-semibold text-zinc-100">
          Audit Report Not Found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          This share link is invalid or the report is no longer available.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Back to SpendLens Calculator
          </Link>
        </div>
      </div>
    </main>
  );
}
