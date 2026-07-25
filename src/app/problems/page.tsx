import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const difficultyColor: Record<string, string> = {
  easy: "text-emerald-700 border-emerald-300 bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800 dark:bg-emerald-950",
  medium: "text-amber-700 border-amber-300 bg-amber-50 dark:text-amber-400 dark:border-amber-800 dark:bg-amber-950",
  hard: "text-red-700 border-red-300 bg-red-50 dark:text-red-400 dark:border-red-800 dark:bg-red-950",
};

const difficultyDot: Record<string, string> = {
  easy: "bg-emerald-400",
  medium: "bg-amber-400",
  hard: "bg-red-400",
};

export default async function ProblemsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: problems } = await supabase
    .from("problems")
    .select("id, slug, title, difficulty, points")
    .order("difficulty", { ascending: true });

  const { data: solved } = user
    ? await supabase
        .from("submissions")
        .select("problem_id")
        .eq("user_id", user.id)
        .eq("status", "passed")
    : { data: [] as { problem_id: string }[] };

  const solvedIds = new Set((solved ?? []).map((s) => s.problem_id));
  const total = problems?.length ?? 0;
  const solvedCount = (problems ?? []).filter((p) => solvedIds.has(p.id)).length;
  const progressPct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="animate-slide-up">
        <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Problems</h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Pick one, write your solution, and run it against the test cases.
        </p>
      </div>

      {total > 0 && (
        <div className="animate-slide-up stagger-1 mt-5 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-900">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="shrink-0 text-xs text-neutral-500">
            {solvedCount}/{total} solved
          </span>
        </div>
      )}

      <ul className="mt-6 divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {(problems ?? []).map((p, i) => (
          <li
            key={p.id}
            className="animate-slide-up"
            style={{ animationDelay: `${Math.min(i, 8) * 40 + 60}ms` }}
          >
            <Link
              href={`/problems/${p.slug}`}
              className="group flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${difficultyDot[p.difficulty]}`}
                  aria-hidden
                />
                <span className="text-sm text-neutral-900 transition-colors group-hover:text-black dark:text-neutral-100 dark:group-hover:text-white">
                  {p.title}
                </span>
                {solvedIds.has(p.id) && (
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-neutral-950"
                    title="Solved"
                  >
                    ✓
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-neutral-500">{p.points} pts</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs capitalize ${difficultyColor[p.difficulty]}`}
                >
                  {p.difficulty}
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4 shrink-0 text-neutral-400 transition-all group-hover:translate-x-0.5 group-hover:text-neutral-600 dark:text-neutral-700 dark:group-hover:text-neutral-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </Link>
          </li>
        ))}
        {(!problems || problems.length === 0) && (
          <li className="px-4 py-6 text-center text-sm text-neutral-500">
            No problems yet. Seed the database to get started.
          </li>
        )}
      </ul>
    </div>
  );
}
