// Asks the AI model the test questions on this PC and checks what it understood.
// The questions in questions.json and question-practice.json were used to write the instructions.
// --final asks the ones that were not.
// Usage: node scripts/test-questions.mjs [--practice | --final] [model file in the models folder]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { questionInstructions, replySchema, understand } from '../src/ledger/question-prompt.ts';
import { findRecords, isRight, labelsOf } from './check-answer.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (name) => JSON.parse(readFileSync(join(root, 'shared/cases', name), 'utf8'));
const cases = read('questions.json');
const asked = (name) => process.argv.includes(name);
const questions = asked('--final') ? read('question-final.json')
  : asked('--practice') ? read('question-practice.json')
  : cases.questions;
const labels = labelsOf(cases);

const model = process.argv.slice(2).find((arg) => arg.endsWith('.gguf')) ?? 'Qwen3-1.7B-Q4_K_M.gguf';
const port = 8123;
const server = spawn(join(root, 'models/llama.cpp/llama-server.exe'), [
  '-m', join(root, 'models', model),
  '-c', '2048', '-t', '6', '-np', '1', '--host', '127.0.0.1', '--port', String(port),
], { stdio: 'ignore' });
process.on('exit', () => server.kill());

for (let tries = 0; ; tries++) {
  const ready = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.ok, () => false);
  if (ready) break;
  if (tries > 180 || server.exitCode !== null) throw new Error('llama-server did not start.');
  await new Promise((resolve) => setTimeout(resolve, 500));
}

let right = 0;
for (const question of questions) {
  const started = Date.now();
  const response = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      temperature: 0,
      max_tokens: 100,
      chat_template_kwargs: { enable_thinking: false },
      response_format: { type: 'json_schema', json_schema: { name: 'reply', schema: replySchema(labels) } },
      messages: [
        { role: 'system', content: questionInstructions(labels) },
        { role: 'user', content: question.text },
      ],
    }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(body));
  const reply = understand(question.text, JSON.parse(body.choices[0].message.content), labels);
  const good = isRight(cases.entries, question, reply);
  if (good) right++;
  console.log(`${good ? 'right' : 'WRONG'}  ${Date.now() - started} ms  ${question.text}`);
  console.log(`       ${JSON.stringify(reply)}`);
  if (good) continue;
  const [wanted, got] = [question.expect, reply].map((r) => findRecords(cases.entries, r));
  console.log(`       wanted ${wanted}, got ${got}`);
}
console.log(`\n${right} of ${questions.length} right`);
process.exit();
