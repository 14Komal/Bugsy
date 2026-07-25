export type Difficulty = "easy" | "medium" | "hard";
export type SubmissionStatus = "passed" | "failed" | "error";

export type TestCase = {
  input: string;
  expected_output: string;
  hidden?: boolean;
};

export type Profile = {
  id: string;
  username: string | null;
  solving_score: number;
  debugging_score: number;
  created_at: string;
};

export type Problem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  points: number;
  languages: string[];
  starter_code: Record<string, string>;
  test_cases: TestCase[];
  created_at: string;
};

export type Submission = {
  id: string;
  user_id: string;
  problem_id: string;
  language: string;
  code: string;
  status: SubmissionStatus;
  passed_count: number;
  total_count: number;
  created_at: string;
};

export type ErrorDiagnosis = {
  id: string;
  submission_id: string;
  user_id: string;
  actual_error: string;
  student_explanation: string;
  ai_feedback: string;
  accuracy_score: number;
  points_awarded: number;
  created_at: string;
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13";
  };
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      problems: {
        Row: Problem;
        Insert: Partial<Problem> & { slug: string; title: string; description: string; difficulty: Difficulty };
        Update: Partial<Problem>;
        Relationships: [];
      };
      submissions: {
        Row: Submission;
        Insert: Omit<Submission, "id" | "created_at">;
        Update: Partial<Submission>;
        Relationships: [
          {
            foreignKeyName: "submissions_problem_id_fkey";
            columns: ["problem_id"];
            isOneToOne: false;
            referencedRelation: "problems";
            referencedColumns: ["id"];
          },
        ];
      };
      error_diagnoses: {
        Row: ErrorDiagnosis;
        Insert: Omit<ErrorDiagnosis, "id" | "created_at">;
        Update: Partial<ErrorDiagnosis>;
        Relationships: [
          {
            foreignKeyName: "error_diagnoses_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
