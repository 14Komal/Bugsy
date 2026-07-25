"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import ThemeToggle from "@/components/ThemeToggle";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setStatus("error");
      setErrorMessage(error.message);
      return;
    }

    setStatus("sent");
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-50 px-4 dark:bg-neutral-950">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(16,185,129,0.08),transparent)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(16,185,129,0.15),transparent)]"
      />
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="animate-slide-up relative w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-2xl shadow-lg shadow-emerald-950/40">
            🐞
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Bugsy</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Solve problems. Explain your bugs. Get better at both.
          </p>
        </div>

        {status === "sent" ? (
          <div className="animate-pop-in rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-neutral-700 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-neutral-300">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0">
                <path
                  fillRule="evenodd"
                  d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                  clipRule="evenodd"
                />
              </svg>
              Link sent
            </div>
            <p className="mt-1.5">
              Check <span className="text-neutral-900 dark:text-neutral-100">{email}</span> for a sign-in link.{" "}
              {process.env.NODE_ENV !== "production" && (
                <>
                  Running locally? View it at{" "}
                  <a
                    className="text-emerald-600 underline underline-offset-2 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
                    href="http://127.0.0.1:54344"
                    target="_blank"
                    rel="noreferrer"
                  >
                    the local mail inbox
                  </a>
                  .
                </>
              )}
            </p>
            <button
              onClick={() => setStatus("idle")}
              className="mt-3 text-xs text-neutral-500 underline underline-offset-2 hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition-colors focus:border-emerald-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition-all hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "sending" && (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              )}
              {status === "sending" ? "Sending link…" : "Send magic link"}
            </button>
            {status === "error" && (
              <p className="animate-slide-up text-sm text-red-500 dark:text-red-400">{errorMessage}</p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
