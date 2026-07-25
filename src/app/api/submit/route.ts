import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runAllTestCases } from "@/lib/grading";
import { LANGUAGE_CONFIG } from "@/lib/piston";
import type { TestCase } from "@/lib/database.types";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const { problemId, language, code } = body as {
    problemId?: string;
    language?: string;
    code?: string;
  };

  if (!problemId || !language || typeof code !== "string" || !code.trim()) {
    return NextResponse.json({ error: "Missing problemId, language, or code" }, { status: 400 });
  }

  if (!LANGUAGE_CONFIG[language]) {
    return NextResponse.json({ error: `Unsupported language: ${language}` }, { status: 400 });
  }

  const { data: problem, error: problemError } = await supabase
    .from("problems")
    .select("id, test_cases")
    .eq("id", problemId)
    .single();

  if (problemError || !problem) {
    return NextResponse.json({ error: "Problem not found" }, { status: 404 });
  }

  const testCases = problem.test_cases as unknown as TestCase[];
  if (!testCases.length) {
    return NextResponse.json({ error: "Problem has no test cases" }, { status: 500 });
  }

  let results;
  try {
    results = await runAllTestCases(language, code, testCases);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Execution failed" },
      { status: 502 },
    );
  }

  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = results.length;
  const hasRuntimeError = results.some((r) => r.isRuntimeError);
  const status = passedCount === totalCount ? "passed" : hasRuntimeError ? "error" : "failed";

  const { data: submission, error: insertError } = await supabase
    .from("submissions")
    .insert({
      user_id: user.id,
      problem_id: problemId,
      language,
      code,
      status,
      passed_count: passedCount,
      total_count: totalCount,
    })
    .select("id, status, passed_count, total_count")
    .single();

  if (insertError || !submission) {
    return NextResponse.json({ error: insertError?.message ?? "Failed to save submission" }, { status: 500 });
  }

  // Never send stdout/stderr for a failing test back to the client here —
  // the student has to submit a diagnosis via /api/diagnose to unlock it.
  return NextResponse.json({
    submissionId: submission.id,
    status: submission.status,
    passedCount: submission.passed_count,
    totalCount: submission.total_count,
    results: results.map((r) => ({
      index: r.index,
      passed: r.passed,
      isRuntimeError: r.isRuntimeError,
    })),
  });
}
