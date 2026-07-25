import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProblemWorkspace from "@/components/ProblemWorkspace";
import type { Problem } from "@/lib/database.types";

export default async function ProblemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: problem } = await supabase
    .from("problems")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!problem) {
    notFound();
  }

  return <ProblemWorkspace problem={problem as Problem} />;
}
