import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions";
import NavLinks from "@/components/NavLinks";
import XPBar from "@/components/XPBar";
import ThemeToggle from "@/components/ThemeToggle";

const solvingIcon = (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3">
    <path d="M10 2a1 1 0 01.894.553l1.382 2.76 3.046.443a1 1 0 01.554 1.706l-2.204 2.149.52 3.034a1 1 0 01-1.451 1.054L10 12.347l-2.741 1.352a1 1 0 01-1.451-1.054l.52-3.034L4.124 7.462a1 1 0 01.554-1.706l3.046-.443 1.382-2.76A1 1 0 0110 2z" />
  </svg>
);

const debuggingIcon = (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3">
    <path
      fillRule="evenodd"
      d="M10 1a5 5 0 00-5 5v1H4a1 1 0 00-1 1v1.5a1 1 0 001 1h.06A6 6 0 0010 17a6 6 0 005.94-6.5H16a1 1 0 001-1V8a1 1 0 00-1-1h-1V6a5 5 0 00-5-5zm-3 6V6a3 3 0 116 0v1H7z"
      clipRule="evenodd"
    />
  </svg>
);

export default async function NavBar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("solving_score, debugging_score")
    .eq("id", user.id)
    .single();

  return (
    <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/80 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-y-2 px-4 py-3">
        <div className="flex items-center gap-3 sm:gap-6">
          <Link href="/problems" className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500 text-xs text-neutral-950">
              🐞
            </span>
            <span className="hidden sm:inline">Bugsy</span>
          </Link>
          <NavLinks />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <XPBar label="Solving" value={profile?.solving_score ?? 0} accent="emerald" compact icon={solvingIcon} />
          <XPBar label="Debugging" value={profile?.debugging_score ?? 0} accent="sky" compact icon={debuggingIcon} />
          <ThemeToggle />
          <form action={signOut} className="ml-1">
            <button className="rounded-md px-2 py-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-900 dark:hover:text-neutral-300">
              <span className="hidden sm:inline">Sign out</span>
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 sm:hidden">
                <path
                  fillRule="evenodd"
                  d="M3 4.25A2.25 2.25 0 015.25 2h5.5A2.25 2.25 0 0113 4.25v2a.75.75 0 01-1.5 0v-2a.75.75 0 00-.75-.75h-5.5a.75.75 0 00-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 00.75-.75v-2a.75.75 0 011.5 0v2A2.25 2.25 0 0110.75 18h-5.5A2.25 2.25 0 013 15.75V4.25z"
                  clipRule="evenodd"
                />
                <path
                  fillRule="evenodd"
                  d="M6 10a.75.75 0 01.75-.75h9.546l-1.048-.943a.75.75 0 111.004-1.114l2.5 2.25a.75.75 0 010 1.114l-2.5 2.25a.75.75 0 11-1.004-1.114l1.048-.943H6.75A.75.75 0 016 10z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
