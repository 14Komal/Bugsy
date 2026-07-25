"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import CodeEditor from "@/components/CodeEditor";
import type { Problem } from "@/lib/database.types";

interface TestResult {
  index: number;
  passed: boolean;
  isRuntimeError: boolean;
}

interface DiagnosisResult {
  actualError: string;
  aiFeedback: string;
  accuracyScore: number;
  pointsAwarded: number;
}

function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function CheckIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function XIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function MagnifierIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
        clipRule="evenodd"
      />
    </svg>
  );
}

const SPARKLES = [
  { x: -30, y: -18, delay: 0, size: 14 },
  { x: 28, y: -22, delay: 0.05, size: 10 },
  { x: -18, y: 16, delay: 0.1, size: 8 },
  { x: 34, y: 12, delay: 0.08, size: 12 },
  { x: 4, y: -30, delay: 0.14, size: 9 },
];

export default function ProblemWorkspace({ problem }: { problem: Problem }) {
  const router = useRouter();
  const languages = problem.languages.length ? problem.languages : ["javascript"];
  const [language, setLanguage] = useState(languages[0]);
  const [code, setCode] = useState(problem.starter_code[languages[0]] ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [summary, setSummary] = useState<{ status: string; passedCount: number; totalCount: number } | null>(null);

  const [explanations, setExplanations] = useState<Record<number, string>>({});
  const [diagnoses, setDiagnoses] = useState<Record<number, DiagnosisResult>>({});
  const [diagnosing, setDiagnosing] = useState<number | null>(null);
  const [diagnosisError, setDiagnosisError] = useState<Record<number, string>>({});

  function handleLanguageChange(next: string) {
    if (next === language) return;
    setLanguage(next);
    setCode(problem.starter_code[next] ?? "");
    setResults(null);
    setSummary(null);
    setDiagnoses({});
  }

  function handleReset() {
    setCode(problem.starter_code[language] ?? "");
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError("");
    setResults(null);
    setSummary(null);
    setDiagnoses({});
    setExplanations({});

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, language, code }),
      });
      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error ?? "Submission failed");
        return;
      }

      setSubmissionId(data.submissionId);
      setResults(data.results);
      setSummary({ status: data.status, passedCount: data.passedCount, totalCount: data.totalCount });
      if (data.status === "passed") router.refresh();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!submitting) handleSubmit();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitting, language, code]);

  async function handleDiagnose(index: number) {
    const explanation = explanations[index]?.trim();
    if (!explanation || !submissionId) return;

    setDiagnosing(index);
    setDiagnosisError((prev) => ({ ...prev, [index]: "" }));

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, testIndex: index, explanation }),
      });
      const data = await res.json();

      if (!res.ok) {
        setDiagnosisError((prev) => ({ ...prev, [index]: data.error ?? "Diagnosis failed" }));
        return;
      }

      setDiagnoses((prev) => ({ ...prev, [index]: data }));
      router.refresh();
    } catch (err) {
      setDiagnosisError((prev) => ({
        ...prev,
        [index]: err instanceof Error ? err.message : "Diagnosis failed",
      }));
    } finally {
      setDiagnosing(null);
    }
  }

  const allPassed = summary?.status === "passed";

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-2">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">{problem.title}</h1>
          <span className="rounded-full border border-neutral-300 px-2 py-0.5 text-xs capitalize text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            {problem.difficulty}
          </span>
          <span className="text-xs text-neutral-500 dark:text-neutral-600">{problem.points} pts</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
          {problem.description}
        </p>

        <AnimatePresence mode="wait">
          {!summary ? (
            <motion.div
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-6 rounded-lg border border-dashed border-neutral-300 p-4 text-xs text-neutral-500 dark:border-neutral-800"
            >
              Write your solution, then hit{" "}
              <span className="text-neutral-700 dark:text-neutral-300">Submit</span> (or{" "}
              <kbd className="rounded border border-neutral-300 bg-neutral-100 px-1 py-0.5 font-mono text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                ⌘/Ctrl + Enter
              </kbd>
              ) to run it against every test case. If a test fails, the real error stays hidden until
              you explain what you think went wrong.
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 22 }}
              className={`relative mt-6 overflow-hidden rounded-lg border p-4 transition-colors ${
                allPassed
                  ? "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                  : "border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
              }`}
            >
              {allPassed && (
                <div className="pointer-events-none absolute inset-0">
                  {SPARKLES.map((s, i) => (
                    <motion.span
                      key={i}
                      className="absolute left-1/2 top-6 text-emerald-300"
                      style={{ fontSize: s.size }}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0 }}
                      animate={{ opacity: [0, 1, 0], x: s.x, y: s.y, scale: [0, 1, 0.8] }}
                      transition={{ duration: 1, delay: s.delay, ease: "easeOut" }}
                    >
                      ✦
                    </motion.span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-medium ${
                      allPassed ? "text-emerald-700 dark:text-emerald-300" : "text-neutral-800 dark:text-neutral-200"
                    }`}
                  >
                    {summary.passedCount}/{summary.totalCount} tests passed
                  </span>
                  {allPassed && (
                    <motion.span
                      className="inline-block"
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.15 }}
                    >
                      🎉
                    </motion.span>
                  )}
                </div>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-300 dark:bg-neutral-800">
                  <motion.div
                    className={`h-full rounded-full ${allPassed ? "bg-emerald-500" : "bg-neutral-500"}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${(summary.passedCount / summary.totalCount) * 100}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  />
                </div>
              </div>

              <ul className="mt-4 space-y-3">
                {results?.map((r) => (
                  <motion.li
                    key={r.index}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: r.index * 0.06 }}
                    className="rounded-md border border-neutral-200/80 bg-white/60 p-3 text-sm dark:border-neutral-800/80 dark:bg-neutral-950/40"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          r.passed
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-red-500/15 text-red-600 dark:text-red-400"
                        }`}
                      >
                        {r.passed ? <CheckIcon /> : <XIcon />}
                      </span>
                      <span className="text-neutral-700 dark:text-neutral-300">Test {r.index + 1}</span>
                      {!r.passed && r.isRuntimeError && (
                        <span className="text-xs text-neutral-500 dark:text-neutral-600">threw an error</span>
                      )}
                    </div>

                    {!r.passed && (
                      <div className="mt-3 ml-7">
                        <AnimatePresence mode="wait">
                          {diagnoses[r.index] ? (
                            <motion.div
                              key="revealed"
                              initial={{ opacity: 0, filter: "blur(6px)" }}
                              animate={{ opacity: 1, filter: "blur(0px)" }}
                              transition={{ duration: 0.5 }}
                              className="relative overflow-hidden rounded-md border border-purple-300 bg-purple-50 p-3 text-xs dark:border-purple-800/60 dark:bg-purple-950/30"
                            >
                              <motion.div
                                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-purple-400/20 to-transparent"
                                initial={{ y: "-100%" }}
                                animate={{ y: "150%" }}
                                transition={{ duration: 0.7, ease: "easeOut" }}
                              />
                              <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
                                <MagnifierIcon className="h-3.5 w-3.5" />
                                <span className="font-medium">Case closed — here&apos;s what happened</span>
                              </div>
                              <pre className="mt-2 whitespace-pre-wrap font-mono text-neutral-800 dark:text-neutral-200">
                                {diagnoses[r.index].actualError}
                              </pre>
                              <div className="mt-3 flex items-center gap-2">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                                  <motion.div
                                    className="h-full rounded-full bg-purple-500 dark:bg-purple-400"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${diagnoses[r.index].accuracyScore}%` }}
                                    transition={{ duration: 0.7, ease: "easeOut" }}
                                  />
                                </div>
                                <span className="shrink-0 text-purple-700 dark:text-purple-300">
                                  {diagnoses[r.index].accuracyScore}/100 · +{diagnoses[r.index].pointsAwarded} pts
                                </span>
                              </div>
                              <p className="mt-2 text-neutral-700 dark:text-neutral-300">
                                {diagnoses[r.index].aiFeedback}
                              </p>
                            </motion.div>
                          ) : (
                            <motion.div
                              key="investigate"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/10"
                            >
                              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                <MagnifierIcon className="h-3.5 w-3.5" />
                                The error is sealed. What&apos;s your theory?
                              </p>
                              <textarea
                                value={explanations[r.index] ?? ""}
                                onChange={(e) =>
                                  setExplanations((prev) => ({ ...prev, [r.index]: e.target.value }))
                                }
                                placeholder="e.g. I think my loop is off by one and misses the last element…"
                                rows={2}
                                className="w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-xs text-neutral-900 outline-none transition-colors focus:border-amber-600 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                              />
                              <button
                                onClick={() => handleDiagnose(r.index)}
                                disabled={diagnosing === r.index || !explanations[r.index]?.trim()}
                                className="flex items-center gap-1.5 rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {diagnosing === r.index ? (
                                  <Spinner className="h-3 w-3" />
                                ) : (
                                  <MagnifierIcon className="h-3 w-3" />
                                )}
                                {diagnosing === r.index ? "Investigating…" : "Submit diagnosis"}
                              </button>
                              {diagnosisError[r.index] && (
                                <motion.p
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="text-xs text-red-400"
                                >
                                  {diagnosisError[r.index]}
                                </motion.p>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="lg:sticky lg:top-20 lg:self-start"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-md border border-neutral-300 bg-neutral-100 p-0.5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
            {languages.map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={`relative rounded px-3 py-1 capitalize transition-colors ${
                  lang === language
                    ? "text-neutral-900 dark:text-neutral-100"
                    : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
                }`}
              >
                {lang === language && (
                  <motion.span
                    layoutId="lang-pill"
                    className="absolute inset-0 rounded bg-white shadow-sm dark:bg-neutral-700 dark:shadow-none"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative">{lang}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              title="Reset to starter code"
              className="rounded-md p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-900 dark:hover:text-neutral-300"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path
                  fillRule="evenodd"
                  d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0V5.36l-.31-.31A7 7 0 002.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0112.88 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <motion.button
              onClick={handleSubmit}
              disabled={submitting}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm shadow-emerald-950 transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Spinner />}
              {submitting ? "Running…" : "Submit"}
            </motion.button>
          </div>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-neutral-300 transition-colors focus-within:border-neutral-400 dark:border-neutral-800 dark:focus-within:border-neutral-600">
          <CodeEditor language={language} value={code} onChange={setCode} />
        </div>

        <AnimatePresence>
          {submitError && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-2 text-sm text-red-500 dark:text-red-400"
            >
              {submitError}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
