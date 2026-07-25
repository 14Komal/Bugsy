// Grades a student's error diagnosis with an LLM. Two providers are
// supported, picked via LLM_PROVIDER:
//   - "ollama" (default): a local Ollama server. Works great for local dev,
//     but only reachable from wherever Ollama is actually running -- not
//     from a serverless host like Vercel.
//   - "openai-compatible": any hosted API that speaks the OpenAI chat
//     completions shape (Groq, Together, Fireworks, OpenAI itself, ...).
//     Configure with LLM_API_URL, LLM_API_KEY, LLM_MODEL.
const PROVIDER = process.env.LLM_PROVIDER ?? "ollama";

const OLLAMA_API_URL = process.env.OLLAMA_API_URL ?? "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3";

const LLM_API_URL = process.env.LLM_API_URL;
const LLM_API_KEY = process.env.LLM_API_KEY;
const LLM_MODEL = process.env.LLM_MODEL;

export interface DiagnosisGrade {
  accuracy_score: number;
  feedback: string;
}

const SYSTEM_PROMPT = `You are a terse, encouraging coding tutor grading a student's diagnosis of why their code failed a test case.

You will be given:
- the problem description
- the student's code
- the actual error or mismatch produced when running the code
- the student's explanation of what they think went wrong

Score how accurate the student's explanation is on a 0-100 scale:
- 90-100: correctly identifies the root cause
- 60-89: identifies the general area/symptom but misses the precise root cause
- 30-59: partially relevant but mostly off-base
- 0-29: unrelated or shows no understanding

Respond with ONLY a JSON object, no markdown, no other text:
{"accuracy_score": <integer 0-100>, "feedback": "<one or two short sentences of feedback, speaking directly to the student>"}`;

function buildPrompt(params: {
  problemTitle: string;
  problemDescription: string;
  code: string;
  actualError: string;
  explanation: string;
}): string {
  return `Problem: ${params.problemTitle}
${params.problemDescription}

Student's code:
\`\`\`
${params.code}
\`\`\`

What actually happened when the code ran (this is the ground truth):
${params.actualError}

Student's explanation of what went wrong:
${params.explanation}`;
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error(`No JSON object found in LLM response: ${text}`);
  }
  return JSON.parse(text.slice(start, end + 1));
}

function toGrade(parsed: Partial<DiagnosisGrade>, rawContent: string): DiagnosisGrade {
  const accuracy = Number(parsed.accuracy_score);
  if (!Number.isFinite(accuracy)) {
    throw new Error(`LLM returned a non-numeric accuracy_score: ${rawContent}`);
  }

  return {
    accuracy_score: Math.max(0, Math.min(100, Math.round(accuracy))),
    feedback: typeof parsed.feedback === "string" ? parsed.feedback : "",
  };
}

async function gradeWithOllama(userPrompt: string): Promise<DiagnosisGrade> {
  const res = await fetch(`${OLLAMA_API_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      stream: false,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      format: "json",
      options: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  const content: string = data.message?.content ?? "";
  return toGrade(extractJson(content) as Partial<DiagnosisGrade>, content);
}

async function gradeWithOpenAICompatible(userPrompt: string): Promise<DiagnosisGrade> {
  if (!LLM_API_URL || !LLM_API_KEY || !LLM_MODEL) {
    throw new Error(
      "LLM_PROVIDER=openai-compatible requires LLM_API_URL, LLM_API_KEY, and LLM_MODEL to be set",
    );
  }

  const res = await fetch(`${LLM_API_URL.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content ?? "";
  return toGrade(extractJson(content) as Partial<DiagnosisGrade>, content);
}

export async function gradeDiagnosis(params: {
  problemTitle: string;
  problemDescription: string;
  code: string;
  actualError: string;
  explanation: string;
}): Promise<DiagnosisGrade> {
  const userPrompt = buildPrompt(params);

  if (PROVIDER === "openai-compatible") {
    return gradeWithOpenAICompatible(userPrompt);
  }
  return gradeWithOllama(userPrompt);
}
