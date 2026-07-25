-- Sample practice problems for Bugsy.
-- Convention: programs read input from stdin and print the answer to stdout.
-- Some starter stubs deliberately reference undefined names so a fresh
-- submission demonstrates both failure modes the app cares about:
--   "failed" -> wrong output (diagnose via expected/actual diff)
--   "error"  -> an exception (diagnose via the real stack trace)

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'sum-two-numbers',
  'Sum Two Numbers',
  $desc$Read two space-separated integers from stdin and print their sum.$desc$,
  'easy',
  10,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const data = require("fs").readFileSync(0, "utf-8").trim().split(/\s+/).map(Number);
const [a, b] = data;

// TODO: print the sum of a and b
console.log(0);
$js$,
    'python', $py$import sys

data = sys.stdin.read().split()
a, b = int(data[0]), int(data[1])

# TODO: print the sum of a and b
print(0)
$py$
  ),
  $tests$[
    {"input": "2 3", "expected_output": "5"},
    {"input": "100 250", "expected_output": "350"},
    {"input": "-4 4", "expected_output": "0", "hidden": true}
  ]$tests$::jsonb
);

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'reverse-string',
  'Reverse a String',
  $desc$Read a line of text from stdin and print it reversed.$desc$,
  'easy',
  10,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const s = require("fs").readFileSync(0, "utf-8").replace(/\n$/, "");

// TODO: print s reversed
console.log(s);
$js$,
    'python', $py$import sys

s = sys.stdin.readline().rstrip("\n")

# TODO: print s reversed
print(s)
$py$
  ),
  $tests$[
    {"input": "hello", "expected_output": "olleh"},
    {"input": "Bugsy", "expected_output": "ysguB"},
    {"input": "a", "expected_output": "a", "hidden": true}
  ]$tests$::jsonb
);

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'fizzbuzz',
  'FizzBuzz',
  $desc$Read an integer n from stdin. Print the numbers 1 to n, one per line: "Fizz" for multiples of 3, "Buzz" for multiples of 5, "FizzBuzz" for multiples of both, otherwise the number itself.$desc$,
  'easy',
  10,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const n = Number(require("fs").readFileSync(0, "utf-8").trim());

// TODO: print FizzBuzz from 1 to n, one value per line
$js$,
    'python', $py$import sys

n = int(sys.stdin.read().strip())

# TODO: print FizzBuzz from 1 to n, one value per line
$py$
  ),
  $tests$[
    {"input": "5", "expected_output": "1\n2\nFizz\n4\nBuzz"},
    {"input": "3", "expected_output": "1\n2\nFizz"},
    {"input": "15", "expected_output": "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz", "hidden": true}
  ]$tests$::jsonb
);

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'count-vowels',
  'Count Vowels',
  $desc$Read a line of text from stdin and print how many vowels (a, e, i, o, u, case-insensitive) it contains.$desc$,
  'easy',
  10,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const s = require("fs").readFileSync(0, "utf-8").trim();

// TODO: print the number of vowels in s
console.log(0);
$js$,
    'python', $py$import sys

s = sys.stdin.read().strip()

# TODO: print the number of vowels in s
print(0)
$py$
  ),
  $tests$[
    {"input": "Hello World", "expected_output": "3"},
    {"input": "xyz", "expected_output": "0"},
    {"input": "AEIOUaeiou", "expected_output": "10", "hidden": true}
  ]$tests$::jsonb
);

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'is-palindrome',
  'Is Palindrome',
  $desc$Read a line of text from stdin and print "true" if it reads the same forwards and backwards (exact, case-sensitive match), otherwise print "false".$desc$,
  'medium',
  20,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const s = require("fs").readFileSync(0, "utf-8").replace(/\n$/, "");

// TODO: print "true" or "false"
console.log("false");
$js$,
    'python', $py$import sys

s = sys.stdin.readline().rstrip("\n")

# TODO: print "true" or "false"
print("false")
$py$
  ),
  $tests$[
    {"input": "racecar", "expected_output": "true"},
    {"input": "hello", "expected_output": "false"},
    {"input": "a", "expected_output": "true", "hidden": true}
  ]$tests$::jsonb
);

insert into public.problems (slug, title, description, difficulty, points, languages, starter_code, test_cases)
values (
  'two-sum-indices',
  'Two Sum Indices',
  $desc$Read a line of space-separated integers, then a line with a target integer. Print the two 0-based indices (space-separated, smaller index first) of the two numbers that add up to the target. Assume exactly one valid pair exists.$desc$,
  'hard',
  30,
  '["javascript", "python"]'::jsonb,
  jsonb_build_object(
    'javascript', $js$const lines = require("fs").readFileSync(0, "utf-8").trim().split("\n");
const nums = lines[0].split(/\s+/).map(Number);
const target = Number(lines[1]);

// TODO: find the two indices whose values sum to target
console.log(indices.join(" "));
$js$,
    'python', $py$import sys

lines = sys.stdin.read().strip().split("\n")
nums = list(map(int, lines[0].split()))
target = int(lines[1])

# TODO: find the two indices whose values sum to target
print(" ".join(map(str, indices)))
$py$
  ),
  $tests$[
    {"input": "2 7 11 15\n9", "expected_output": "0 1"},
    {"input": "3 2 4\n6", "expected_output": "1 2"},
    {"input": "1 5 3 8\n11", "expected_output": "1 3", "hidden": true}
  ]$tests$::jsonb
);
