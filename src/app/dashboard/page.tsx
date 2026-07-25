"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import XPBar from "@/components/XPBar";

interface DashboardData {
  profile: { username: string | null; solving_score: number; debugging_score: number };
  submissions: {
    id: string;
    problem_id: string;
    language: string;
    status: string;
    passed_count: number;
    total_count: number;
    created_at: string;
    problems: { title: string; difficulty: string; slug?: string } | null;
  }[];
  diagnoses: {
    id: string;
    submission_id: string;
    accuracy_score: number;
    points_awarded: number;
    ai_feedback: string;
    created_at: string;
  }[];
}

const statusStyle: Record<string, string> = {
  passed: "text-emerald-700 bg-emerald-500/10 border-emerald-400 dark:text-emerald-400 dark:border-emerald-800/60",
  failed: "text-amber-700 bg-amber-500/10 border-amber-400 dark:text-amber-400 dark:border-amber-800/60",
  error: "text-red-700 bg-red-500/10 border-red-400 dark:text-red-400 dark:border-red-800/60",
};

const statusBorder: Record<string, string> = {
  passed: "border-l-emerald-500",
  failed: "border-l-amber-500",
  error: "border-l-red-500",
};

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function SkeletonRow() {
  return (
    <div className="animate-pulse border-b border-neutral-200 px-4 py-3 last:border-0 dark:border-neutral-800">
      <div className="h-3.5 w-40 rounded bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    function load() {
      fetch("/api/dashboard")
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load dashboard");
          return res.json();
        })
        .then((next) => {
          setData(next);
          setOffline(false);
          setError("");
        })
        .catch(() => {
          setOffline(!navigator.onLine);
          setError("Couldn't reach the server. Showing cached data if available.");
        });
    }

    load();
    // Light polling so the XP bars feel alive if a submission/diagnosis
    // completes in another tab, without needing a manual reload.
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="h-6 w-40 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-24 animate-pulse rounded-lg bg-neutral-100 dark:bg-neutral-900" />
          <div className="h-24 animate-pulse rounded-lg bg-neutral-100 dark:bg-neutral-900" />
        </div>
        <div className="mt-8 overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
        {error && <p className="mt-4 text-sm text-red-500 dark:text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {offline && (
        <div className="animate-slide-up mb-4 flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
          You&apos;re offline — showing the last data that was loaded.
        </div>
      )}

      <h1 className="animate-slide-up text-xl font-semibold text-neutral-900 dark:text-neutral-100">
        Your progress
      </h1>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <XPBar label="Solving Score" value={data.profile.solving_score} accent="emerald" />
        <XPBar label="Debugging Score" value={data.profile.debugging_score} accent="sky" />
      </div>

      <h2 className="animate-slide-up stagger-1 mt-8 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
        Recent submissions
      </h2>
      <ul className="animate-slide-up stagger-1 mt-2 divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {data.submissions.map((s) => {
          const inner = (
            <>
              <div className="min-w-0">
                <span className="truncate text-neutral-800 dark:text-neutral-200">
                  {s.problems?.title ?? "Unknown problem"}
                </span>
                <span className="ml-2 text-xs text-neutral-500">{s.language}</span>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs">
                <span className="text-neutral-500 dark:text-neutral-600">{timeAgo(s.created_at)}</span>
                <span className="tabular-nums text-neutral-500">
                  {s.passed_count}/{s.total_count}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 capitalize ${statusStyle[s.status] ?? "border-neutral-300 text-neutral-500 dark:border-neutral-700 dark:text-neutral-400"}`}
                >
                  {s.status}
                </span>
              </div>
            </>
          );
          const rowClass = `flex items-center justify-between gap-3 border-l-2 px-4 py-2.5 text-sm transition-colors ${statusBorder[s.status] ?? "border-l-neutral-300 dark:border-l-neutral-700"}`;

          return (
            <li key={s.id}>
              {s.problems?.slug ? (
                <Link
                  href={`/problems/${s.problems.slug}`}
                  className={`${rowClass} hover:bg-neutral-100 dark:hover:bg-neutral-900`}
                >
                  {inner}
                </Link>
              ) : (
                <div className={rowClass}>{inner}</div>
              )}
            </li>
          );
        })}
        {data.submissions.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-neutral-500">
            No submissions yet — go solve something.
          </li>
        )}
      </ul>

      <h2 className="animate-slide-up stagger-2 mt-8 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
        Recent diagnoses
      </h2>
      <ul className="animate-slide-up stagger-2 mt-2 space-y-2">
        {data.diagnoses.map((d) => (
          <li
            key={d.id}
            className="rounded-lg border border-neutral-200 bg-white p-3 text-sm transition-colors hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-2">
                <span className="shrink-0 text-sky-700 dark:text-sky-300">{d.accuracy_score}/100</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-700 ease-out dark:bg-sky-400"
                    style={{ width: `${d.accuracy_score}%` }}
                  />
                </div>
              </div>
              <span className="shrink-0 text-xs text-neutral-500">+{d.points_awarded} pts</span>
            </div>
            <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{d.ai_feedback}</p>
            <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-600">{timeAgo(d.created_at)}</p>
          </li>
        ))}
        {data.diagnoses.length === 0 && (
          <li className="text-sm text-neutral-500">No diagnoses submitted yet.</li>
        )}
      </ul>
    </div>
  );
}
