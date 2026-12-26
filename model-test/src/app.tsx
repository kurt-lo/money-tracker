import { File, Paths } from 'expo-file-system';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { initLlama } from 'llama.rn';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { findRecords, isRight, labelsOf, type Question } from '../../mobile/scripts/check-answer';
import { questionInstructions, replySchema, understand } from '../../mobile/src/ledger/question-prompt';
import questionList from '../../shared/cases/question-final.json';
import cases from '../../shared/cases/questions.json';

type Answer = { text: string; ms: number; right: boolean; got: string };
type Run = { mode: string; model: string; loadMs?: number; answers: Answer[]; done: boolean; problem?: string };

const models: Record<number, string> = {
  2497280736: 'Qwen3 4B',
  2841481184: 'Gemma 4 E2B',
  1282439360: 'Qwen3 1.7B',
};
const questions: Question[] = questionList;
const labels = labelsOf(cases);
const modelFile = new File(Paths.document, 'model.gguf');
const runFile = new File(Paths.document, 'run.json');

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Saved after every question, so a run that Android closed can still be seen. */
function readRun(): Run | null {
  try {
    return runFile.exists ? JSON.parse(runFile.textSync()) : null;
  } catch {
    return null;
  }
}

async function addModel(): Promise<string> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return 'No file was chosen.';
  const file = picked.result;
  if (!models[file.size ?? 0]) return `This is not one of the test models, or it is incomplete (${file.size} bytes).`;
  if (modelFile.exists) modelFile.delete();
  await file.copy(modelFile);
  return 'The model was added.';
}

async function runQuestions(lessMemory: boolean, onChange: (run: Run) => void): Promise<void> {
  const run: Run = {
    mode: lessMemory ? 'Less memory' : 'Normal', model: models[modelFile.size ?? 0], answers: [], done: false,
  };
  const save = () => {
    runFile.write(JSON.stringify(run));
    onChange({ ...run, answers: [...run.answers] });
  };
  save();
  let context: Awaited<ReturnType<typeof initLlama>> | undefined;
  try {
    let started = Date.now();
    context = await initLlama({
      model: modelFile.uri, n_ctx: 2048, n_parallel: 1, n_gpu_layers: 0, use_mmap: true, use_mlock: false,
      no_extra_bufts: lessMemory,
    });
    run.loadMs = Date.now() - started;
    save();
    for (const question of questions) {
      started = Date.now();
      const { text } = await context.completion({
        messages: [
          { role: 'system', content: questionInstructions(labels) },
          { role: 'user', content: question.text },
        ],
        temperature: 0,
        n_predict: 100,
        enable_thinking: false,
        response_format: { type: 'json_schema', json_schema: { schema: replySchema(labels) } },
      });
      const answer: Answer = { text: question.text, ms: Date.now() - started, right: false, got: text };
      try {
        const reply = understand(question.text, JSON.parse(text), labels);
        answer.right = isRight(cases.entries, question, reply);
        answer.got = findRecords(cases.entries, reply);
      } catch {
        // The reply was cut off or is not JSON, so it stays wrong and is shown as it is.
      }
      run.answers.push(answer);
      save();
    }
    run.done = true;
  } catch (error) {
    run.problem = messageOf(error);
  } finally {
    await context?.release();
    save();
  }
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Results({ run, busy }: { run: Run; busy: boolean }) {
  // The first question also reads the instructions, so it is shown apart.
  const [first, ...rest] = run.answers;
  const quick = rest.filter((a) => a.ms <= 10_000).length;
  const middle = [...rest].sort((a, b) => a.ms - b.ms)[Math.floor(rest.length / 2)];
  const state = run.problem ? `Stopped: ${run.problem}`
    : run.done ? 'Finished'
    : busy ? `Question ${run.answers.length + 1} of ${questions.length}`
    : `Did not finish. Android may have closed the app at question ${run.answers.length + 1}.`;
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{state}</Text>
      <Text style={styles.text}>{run.model}, {run.mode}</Text>
      {run.loadMs !== undefined && <Text style={styles.text}>Loading: {seconds(run.loadMs)}</Text>}
      {first && <Text style={styles.text}>First question: {seconds(first.ms)}</Text>}
      {middle && <Text style={styles.text}>Typical question after that: {seconds(middle.ms)}</Text>}
      {rest.length > 0 && <Text style={styles.text}>10 seconds or less: {quick} of {rest.length}</Text>}
      <Text style={styles.text}>Right: {run.answers.filter((a) => a.right).length} of {run.answers.length}</Text>
      {run.answers.map((a) => (
        <Text key={a.text} style={styles.small}>
          {a.right ? 'Right' : 'WRONG'}, {seconds(a.ms)}: {a.text} ({a.got})
        </Text>
      ))}
    </View>
  );
}

export default function App() {
  const [model, setModel] = useState(() => (modelFile.exists ? models[modelFile.size ?? 0] : undefined));
  const [run, setRun] = useState(readRun);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const work = async (text: string, job: () => Promise<string>) => {
    setBusy(true);
    setMessage(text);
    await activateKeepAwakeAsync();
    try {
      setMessage(await job());
    } catch (error) {
      setMessage(messageOf(error));
    }
    await deactivateKeepAwake();
    setModel(modelFile.exists ? models[modelFile.size ?? 0] : undefined);
    setBusy(false);
  };
  const ask = (lessMemory: boolean) =>
    work('Running. Keep the app open.', async () => {
      await runQuestions(lessMemory, setRun);
      return '';
    });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Model Test</Text>
      <Text style={styles.text}>Uses made-up records. It cannot see Money Tracker and has no internet permission.</Text>
      <Text style={styles.text}>Model: {model ?? 'none yet'}</Text>
      <Button label="1. Choose the model file" disabled={busy} onPress={() => work('Copying. This can take a few minutes.', addModel)} />
      <Button label="2. Run the 30 questions" disabled={busy || !model} onPress={() => ask(false)} />
      <Button label="Run with less memory" disabled={busy || !model} onPress={() => ask(true)} />
      {message !== '' && <Text style={styles.text}>{message}</Text>}
      {run && <Results run={run} busy={busy} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#E6F4EC' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 60, gap: 12 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#10302A' },
  heading: { fontSize: 18, fontWeight: 'bold', color: '#10302A' },
  text: { fontSize: 16, color: '#10302A' },
  small: { fontSize: 13, color: '#3F5C55' },
  card: { gap: 6, padding: 16, borderRadius: 20, backgroundColor: '#FFFFFF' },
  button: { minHeight: 48, justifyContent: 'center', borderRadius: 24, paddingHorizontal: 20, backgroundColor: '#0B6B54' },
  disabled: { opacity: 0.4 },
  buttonText: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
});
