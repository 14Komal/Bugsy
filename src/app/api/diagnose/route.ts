import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runTestCase, describeFailure } from "@/lib/grading";
import { gradeDiagnosis } from "@/lib/ollama";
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
  const { submissionId, testIndex, explanation } = body as {
    submissionId?: string;
    testIndex?: number;
    explanation?: string;
  };

  if (!submissionId || typeof testIndex !== "number" || !explanation?.trim()) {
    return NextResponse.json(
      { error: "Missing submissionId, testIndex, or explanation" },
      { status: 400 },
    );
  }

  // RLS scopes this to the caller's own submission.
  const { data: submission, error: submissionError } = await supabase
    .from("submissions")
    .select("id, problem_id, language, code, user_id")
    .eq("id", submissionId)
    .single();

  if (submissionError || !submission) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const { data: problem, error: problemError } = await supabase
    .from("problems")
    .select("title, description, test_cases")
    .eq("id", submission.problem_id)
    .single();

  if (problemError || !problem) {
    return NextResponse.json({ error: "Problem not found" }, { status: 404 });
  }

  const testCases = problem.test_cases as unknown as TestCase[];
  const testCase = testCases[testIndex];
  if (!testCase) {
    return NextResponse.json({ error: "Invalid testIndex" }, { status: 400 });
  }

  // Re-run the specific failing test now, server-side only, to recover the
  // actual error/diff without ever having persisted it in a client-readable form.
  let result;
  try {
    result = await runTestCase(submission.language, submission.code, testCase, testIndex);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Execution failed" },
      { status: 502 },
    );
  }

  if (result.passed) {
    return NextResponse.json(
      { error: "This test case actually passed — nothing to diagnose." },
      { status: 400 },
    );
  }

  const actualError = describeFailure(result);

  let grade;
  try {
    grade = await gradeDiagnosis({
      problemTitle: problem.title,
      problemDescription: problem.description,
      code: submission.code,
      actualError,
      explanation,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Grading failed (is the LLM provider reachable?): ${err.message}`
            : "Grading failed",
      },
      { status: 502 },
    );
  }

  const pointsAwarded = Math.round(grade.accuracy_score / 10);

  const { data: diagnosis, error: insertError } = await supabase
    .from("error_diagnoses")
    .insert({
      submission_id: submissionId,
      user_id: user.id,
      actual_error: actualError,
      student_explanation: explanation,
      ai_feedback: grade.feedback,
      accuracy_score: grade.accuracy_score,
      points_awarded: pointsAwarded,
    })
    .select("id")
    .single();

  if (insertError || !diagnosis) {
    return NextResponse.json({ error: insertError?.message ?? "Failed to save diagnosis" }, { status: 500 });
  }

  return NextResponse.json({
    actualError,
    aiFeedback: grade.feedback,
    accuracyScore: grade.accuracy_score,
    pointsAwarded,
  });
}
