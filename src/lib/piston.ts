// The public emkc.org Piston API is whitelist-only as of 2026 — self-host
// Piston (see README) and point this at it. Defaults to a local instance.
const PISTON_API_URL = process.env.PISTON_API_URL ?? "http://127.0.0.1:2000/api/v2";

export const LANGUAGE_CONFIG: Record<string, { piston: string; filename: string }> = {
  javascript: { piston: "javascript", filename: "main.js" },
  python: { piston: "python", filename: "main.py" },
};

export interface PistonRunResult {
  stdout: string;
  stderr: string;
  code: number | null;
  signal: string | null;
}

interface Runtime {
  language: string;
  version: string;
  aliases: string[];
}

let runtimesCache: Runtime[] | null = null;
let runtimesCacheAt = 0;
const RUNTIMES_TTL_MS = 5 * 60 * 1000;

async function getRuntimes(): Promise<Runtime[]> {
  const now = Date.now();
  if (runtimesCache && now - runtimesCacheAt < RUNTIMES_TTL_MS) {
    return runtimesCache;
  }

  const res = await fetch(`${PISTON_API_URL}/runtimes`);
  if (!res.ok) {
    throw new Error(`Failed to list Piston runtimes: ${res.status}`);
  }

  runtimesCache = (await res.json()) as Runtime[];
  runtimesCacheAt = now;
  return runtimesCache;
}

async function getVersion(pistonLanguage: string): Promise<string> {
  const runtimes = await getRuntimes();
  const match = runtimes.find((r) => r.language === pistonLanguage);
  if (!match) {
    throw new Error(`Piston has no runtime for language "${pistonLanguage}"`);
  }
  return match.version;
}

export async function runCode(
  language: string,
  code: string,
  stdin: string,
): Promise<PistonRunResult> {
  const config = LANGUAGE_CONFIG[language];
  if (!config) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const version = await getVersion(config.piston);

  const res = await fetch(`${PISTON_API_URL}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: config.piston,
      version,
      files: [{ name: config.filename, content: code }],
      stdin,
      // Stock self-hosted Piston instances cap run_timeout at 3000ms
      // (PISTON_RUN_TIMEOUT_MAX_LIMIT); raise it there if you need more.
      compile_timeout: 3000,
      run_timeout: 3000,
    }),
  });

  if (!res.ok) {
    throw new Error(`Piston execute failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();

  if (data.compile && data.compile.code !== 0) {
    return {
      stdout: data.compile.stdout ?? "",
      stderr: data.compile.stderr || "Compilation failed",
      code: data.compile.code,
      signal: data.compile.signal ?? null,
    };
  }

  return {
    stdout: data.run.stdout ?? "",
    stderr: data.run.stderr ?? "",
    code: data.run.code,
    signal: data.run.signal ?? null,
  };
}
