import { runCode } from "@/lib/piston";
import type { TestCase } from "@/lib/database.types";

export interface TestRunResult {
  index: number;
  passed: boolean;
  isRuntimeError: boolean;
  stdout: string;
  stderr: string;
  expected: string;
}

export async function runTestCase(
  language: string,
  code: string,
  testCase: TestCase,
  index: number,
): Promise<TestRunResult> {
  const result = await runCode(language, code, testCase.input);
  const isRuntimeError = result.code !== 0 || result.signal !== null;
  const actualOutput = result.stdout.trim();
  const expected = testCase.expected_output.trim();

  return {
    index,
    passed: !isRuntimeError && actualOutput === expected,
    isRuntimeError,
    stdout: result.stdout,
    stderr: result.stderr,
    expected: testCase.expected_output,
  };
}

export async function runAllTestCases(
  language: string,
  code: string,
  testCases: TestCase[],
): Promise<TestRunResult[]> {
  // Run sequentially to stay within free/public Piston rate limits.
  const results: TestRunResult[] = [];
  for (let i = 0; i < testCases.length; i++) {
    results.push(await runTestCase(language, code, testCases[i], i));
  }
  return results;
}

export function describeFailure(result: TestRunResult): string {
  if (result.isRuntimeError) {
    return result.stderr.trim() || "The program exited with a non-zero status but produced no error output.";
  }
  return `Expected output:\n${result.expected}\n\nActual output:\n${result.stdout.trim() || "(no output)"}`;
}
