import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const [{ data: profile }, { data: submissions }, { data: diagnoses }] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, solving_score, debugging_score")
      .eq("id", user.id)
      .single(),
    supabase
      .from("submissions")
      .select("id, problem_id, language, status, passed_count, total_count, created_at, problems(title, difficulty, slug)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("error_diagnoses")
      .select("id, submission_id, accuracy_score, points_awarded, ai_feedback, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return NextResponse.json({
    profile: profile ?? { username: null, solving_score: 0, debugging_score: 0 },
    submissions: submissions ?? [],
    diagnoses: diagnoses ?? [],
  });
}
