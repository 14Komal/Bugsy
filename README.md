# Bugsy

A code-practice PWA. Students solve coding problems in a sandboxed editor; when
a test case fails, the real error is hidden until they type an explanation of
what they think went wrong. A local LLM grades that explanation and gives
brief feedback. Two scores are tracked separately: **Solving Score** (from
passing problems) and **Debugging Score** (from accurate error diagnoses).

## Stack

- **Next.js (App Router) + TypeScript + Tailwind** — UI, API routes
- **Supabase (Postgres + Auth + RLS)** — problems, submissions, diagnoses, scores
- **Monaco Editor** — in-browser code editor
- **Piston** — sandboxed code execution ([self-hosted](https://github.com/engineer-man/piston), free/open-source)
- **Ollama** — local LLM (e.g. `llama3`) that grades a student's error diagnosis
- **PWA** — installable, with offline viewing of past submissions/progress

## Prerequisites

- Node.js 20+
- [Docker](https://www.docker.com/) (for local Supabase and for self-hosted Piston)
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) (`brew install supabase/tap/supabase`)
- [Ollama](https://ollama.com/) installed locally, with a model pulled (`ollama pull llama3`)

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start local Supabase** (Postgres + Auth + Studio, via Docker)

   ```bash
   supabase start
   ```

   This applies the schema in `supabase/migrations/` and seeds sample
   problems from `supabase/seed.sql` automatically. Note the `API_URL`,
   `ANON_KEY`, and `SERVICE_ROLE_KEY` it prints — copy `.env.local.example`
   to `.env.local` and fill them in (already done for this checkout; ports
   are remapped in `supabase/config.toml` to +20 of the defaults so a second
   local Supabase project can run alongside this one without a port clash).

   Studio (DB browser) is at the `STUDIO_URL` it prints; the local mail
   catcher for magic-link emails is at `INBUCKET_URL`/`MAILPIT_URL`.

3. **Self-host Piston** (sandboxed code execution)

   The public `emkc.org` Piston API is **whitelist-only as of Feb 2026** —
   you must self-host:

   ```bash
   docker run -d --name bugsy-piston --privileged -p 2000:2000 \
     -v bugsy-piston-packages:/piston/packages \
     ghcr.io/engineer-man/piston
   ```

   The `javascript` and `python` runtimes used by the seed problems ship
   preinstalled. To add more languages: `POST /api/v2/packages` (see the
   [Piston API docs](https://github.com/engineer-man/piston/blob/master/docs/api-v2.md)).

   > **Apple Silicon (M1/M2/M3) note:** Piston only publishes a `linux/amd64`
   > image. Under Docker Desktop's emulation, its sandbox (`isolate`) can fail
   > with `Cannot run proxy, clone failed: Invalid argument` — a low-level
   > namespace syscall that doesn't work reliably under QEMU emulation. If you
   > hit this, run Piston on an actual x86_64 Linux host/VM (a small cloud
   > instance works well) and point `PISTON_API_URL` at it instead of running
   > it locally.

4. **Start Ollama** and pull a model

   ```bash
   ollama pull llama3
   ollama serve   # if not already running as a background service
   ```

5. **Run the app**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000. Sign in with any email (magic link — check
   the local mail catcher URL from step 2 to grab the link, since no real
   email is sent locally).

## Environment variables

See `.env.local.example`.

| Variable                        | Purpose                                          |
| -------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`       | Supabase API URL                                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | Supabase anon key (client + server, RLS-scoped)   |
| `SUPABASE_SERVICE_ROLE_KEY`      | Service role key (not currently used by app code, kept for admin/seed scripts) |
| `PISTON_API_URL`                 | Base URL of your Piston instance                  |
| `LLM_PROVIDER`                   | `ollama` (default, local dev) or `openai-compatible` (production) |
| `OLLAMA_API_URL` / `OLLAMA_MODEL`            | Used when `LLM_PROVIDER=ollama`                |
| `LLM_API_URL` / `LLM_API_KEY` / `LLM_MODEL`  | Used when `LLM_PROVIDER=openai-compatible`     |

> ⚠️ **`127.0.0.1` only means "this machine".** The defaults above (local
> Supabase, local Piston, local Ollama) work for `npm run dev` but are
> unreachable from a deployed host like Vercel — every one of them needs to
> point at something with a real, internet-reachable URL in production. See
> **Deploying** below.

## Deploying (Vercel + hosted services)

Local dev runs entirely against `127.0.0.1` services (Supabase, Piston,
Ollama all via Docker/local processes). None of those are reachable from
Vercel's servers, so a deploy needs three real hosted things first, or you'll
get "Internal Server Error" on every page (the root layout calls Supabase to
check the session on every request, so a dead `NEXT_PUBLIC_SUPABASE_URL`
takes down the whole app, not just one feature).

### 1. Supabase — hosted project

1. Create a free project at [supabase.com](https://supabase.com/dashboard).
2. Push this repo's schema to it:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push        # applies supabase/migrations/
   ```
   Then run `supabase/seed.sql` once via the SQL Editor in the Supabase
   dashboard (`db push` doesn't run the seed file — that's a local-only
   convenience).
3. **Auth → URL Configuration** in the dashboard: set **Site URL** to your
   Vercel domain (e.g. `https://your-app.vercel.app`) and add
   `https://your-app.vercel.app/**` to **Redirect URLs**. Skipping this
   silently breaks the magic-link login — Supabase rejects a redirect
   target that isn't allow-listed and drops the sign-in code, which sends
   the user right back to `/login` with no error. (We hit this exact
   failure mode locally too — see `supabase/config.toml`'s
   `additional_redirect_urls` for the local equivalent.)
4. Grab the **Project URL**, **anon public key**, and **service_role key**
   from **Settings → API** for the Vercel env vars below.

### 2. Piston — a small public VM

Any small Linux VM works (DigitalOcean/Hetzner/Fly.io/etc., ~$5/mo — needs
to be a genuine x86_64 or native-arm64 Linux host, not an emulated one; see
the Apple Silicon note above for why). Once you have a VM with Docker:

```bash
docker run -d --name bugsy-piston --restart unless-stopped \
  --privileged -p 2000:2000 \
  -v bugsy-piston-packages:/piston/packages \
  ghcr.io/engineer-man/piston

curl -X POST http://localhost:2000/api/v2/packages \
  -H "Content-Type: application/json" -d '{"language":"node","version":"20.11.1"}'
curl -X POST http://localhost:2000/api/v2/packages \
  -H "Content-Type: application/json" -d '{"language":"python","version":"3.12.0"}'
```

Open port 2000 in the VM's firewall/security group, then set
`PISTON_API_URL=http://<vm-ip>:2000/api/v2`. Piston's API has no built-in
auth — for anything beyond a hobby deploy, put it behind a reverse proxy
that requires a shared secret header, or restrict the security group to
Vercel's IP ranges.

### 3. LLM grading — hosted, OpenAI-compatible API

Set `LLM_PROVIDER=openai-compatible` and point it at any provider that
speaks the OpenAI chat-completions API — [Groq](https://console.groq.com)
is a solid free-tier default:

```
LLM_PROVIDER=openai-compatible
LLM_API_URL=https://api.groq.com/openai/v1
LLM_API_KEY=<your groq api key>
LLM_MODEL=llama-3.1-8b-instant
```

(Together, Fireworks, and OpenAI itself all work the same way — just swap
`LLM_API_URL`/`LLM_MODEL`.)

### 4. Set the Vercel env vars

In the Vercel project's **Settings → Environment Variables**, set all of:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `PISTON_API_URL`, `LLM_PROVIDER`,
`LLM_API_URL`, `LLM_API_KEY`, `LLM_MODEL` — then redeploy (env var changes
don't apply to already-built deployments).

## How the error-diagnosis flow works

1. `POST /api/submit` runs the student's code against every test case via
   Piston and inserts a `submissions` row. The response never includes
   stdout/stderr for a failing test — only pass/fail per test index.
2. The student writes what they think went wrong for a failing test.
3. `POST /api/diagnose` re-runs *that one test case* server-side (Piston
   execution is deterministic, so this recovers the real error without ever
   having stored it anywhere client-readable), asks Ollama to grade the
   student's explanation against it, stores the graded `error_diagnoses` row,
   and returns the real error/diff plus the AI feedback and accuracy score.
4. A DB trigger (`handle_diagnosis_scored`) adds `accuracy_score / 10` points
   to the student's `debugging_score`. A separate trigger
   (`handle_submission_scored`) adds a problem's point value to
   `solving_score` the first time a student passes it. Both triggers are
   `SECURITY DEFINER`, and there is no RLS policy letting a client `UPDATE`
   its own `profiles` row — scores can only move through these triggers.

## Database schema & RLS

See `supabase/migrations/`. Four tables: `profiles`, `problems`,
`submissions`, `error_diagnoses`. RLS is enabled on all of them; each user can
only read/insert their own `submissions`/`error_diagnoses`/`profiles` rows,
`problems` is readable by any authenticated user, and score fields are
write-only via trigger.

## PWA / offline

- `public/manifest.webmanifest` + `public/sw.js` (hand-rolled service worker,
  no build-time PWA plugin — kept simple given how new the Next.js version
  in this repo is).
- `GET /api/dashboard` is cached network-first; the dashboard falls back to
  the last-loaded data when offline.
- Static assets and `/offline` are precached on install.
- Install it from the browser's install prompt, or "Add to Home Screen" on
  mobile, once you've loaded the app over `http://localhost:3000` (or your
  deployed HTTPS URL — service workers require a secure context in
  production).

## Seed problems

`supabase/seed.sql` seeds 6 problems (JavaScript + Python) that read from
stdin and write to stdout — a couple of the starter stubs deliberately throw
(e.g. reference an undefined variable) so you can see both failure modes the
app cares about: a wrong-output diff, and a real stack trace, each hidden
until diagnosed.

## Project structure

```
src/
  app/
    login/, auth/callback/         magic-link auth
    problems/, problems/[slug]/    problem list + editor/workspace
    dashboard/                     Solving/Debugging scores + history
    api/submit/, api/diagnose/,    server routes (Piston + Ollama live here)
    api/dashboard/
  components/                      CodeEditor (Monaco), ProblemWorkspace, NavBar, ...
  lib/
    supabase/                      browser/server/middleware Supabase clients
    piston.ts, grading.ts          Piston execution + test-case grading
    ollama.ts                      LLM diagnosis grading
    database.types.ts              hand-written Supabase types (Database as
                                    `type`, not `interface` — see note below)
supabase/
  migrations/                      schema + RLS + triggers
  seed.sql                         sample problems
```

> **Note:** `Database` in `database.types.ts` must be declared with `type`,
> not `interface`. With an `interface`, `@supabase/supabase-js`'s query
> builder silently infers `never` for every non-`select("*")` query (missing
> implicit index signature on interfaces breaks its `Record<string, unknown>`
> constraint checks) — no type error, just wrong/absent autocomplete and
> `Property 'x' does not exist on type 'never'` everywhere a specific column
> list is selected.

## Known limitations (MVP scope)

- Auth is email magic-link only.
- Only JavaScript and Python are wired up (`LANGUAGE_CONFIG` in `lib/piston.ts`
  is where to add more — Piston supports dozens of languages).
- Piston execution runs test cases sequentially per submission (fine for a
  handful of test cases; would want a worker queue at scale).
- No admin UI for authoring problems — `problems` is seeded via SQL.
