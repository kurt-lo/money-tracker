import { initLlama, type LlamaContext } from 'llama.rn';

import { forgetInstructions, memoryFile, memoryTextFile, modelFile } from '@/components/model-file';
import { fail } from '@/ledger/errors';
import {
  type ModelReply, parseReply, questionInstructions, type QuestionLabels, replySchema,
} from '@/ledger/question-prompt';

/** The last model to close. Another is only loaded after it, so two are never in memory together. */
let closing: Promise<void> = Promise.resolve();

export type QuestionModel = {
  /** Gives null if the question was cancelled. */
  ask: (question: string) => Promise<ModelReply | null>;
  cancel: () => void;
  /** Stops any work and frees the memory. */
  close: () => Promise<void>;
};

/** Starts loading the model at once, so it can be ready by the time a question is typed. */
export function openQuestionModel(labels: QuestionLabels): QuestionModel {
  const instructions = questionInstructions(labels);
  let context: LlamaContext | undefined;
  let closed = false;
  let current: { cancelled: boolean; running: boolean; stop: () => void } | undefined;
  /** The question before this one. The engine can only work on one at a time. */
  let previous: Promise<unknown> = Promise.resolve();

  const complete = (question: string, length: number) =>
    context!.completion({
      messages: [{ role: 'system', content: instructions }, { role: 'user', content: question }],
      temperature: 0,
      n_predict: length,
      enable_thinking: false,
      response_format: { type: 'json_schema', json_schema: { schema: replySchema(labels) } },
    });

  const readInstructions = async () => {
    try {
      if (memoryFile.exists && memoryTextFile.exists && memoryTextFile.textSync() === instructions) {
        await context!.loadSession(memoryFile.uri);
        return;
      }
    } catch {
      // A damaged memory is made again.
    }
    forgetInstructions();
    const { interrupted } = await complete('', 1);
    if (interrupted || closed) return;
    try {
      await context!.saveSession(memoryFile.uri);
      memoryTextFile.write(instructions);
    } catch {
      // Without space for it, the next time is only slower.
      forgetInstructions();
    }
  };

  const load = async () => {
    await closing;
    if (closed) return;
    context = await initLlama({
      model: modelFile.uri, n_ctx: 2048, n_parallel: 1, n_gpu_layers: 0, use_mmap: true, use_mlock: false,
    });
    if (!closed) await readInstructions();
  };
  const ready = load().then(() => true, () => false);

  const answer = async (question: string, asked: NonNullable<typeof current>) => {
    if (!(await ready)) fail('The AI model could not be loaded. Close other apps and try again.');
    if (asked.cancelled) return null;
    asked.running = true;
    const result = await complete(question, 100).catch(() => null);
    asked.running = false;
    if (asked.cancelled || result?.interrupted) return null;
    return parseReply(result?.text ?? '', labels) ?? fail('The AI model could not finish. Try again.');
  };

  const cancel = () => {
    if (!current) return;
    current.cancelled = true;
    current.stop();
    // While the model is still loading there is nothing to stop, and loading is useful for the next question.
    if (current.running) void context?.stopCompletion();
  };

  return {
    ask(question) {
      cancel();
      const stopped = new Promise<null>((resolve) => {
        current = { cancelled: closed, running: false, stop: () => resolve(null) };
      });
      const asked = current!;
      const answering = previous.then(() => answer(question, asked));
      // After cancelling, nobody waits for this any more, so its problem is not shown.
      previous = answering.catch(() => {});
      return Promise.race([answering, stopped]);
    },
    cancel,
    close() {
      closed = true;
      cancel();
      const free = async () => {
        await context?.stopCompletion();
        await ready;
        await previous;
        await context?.release();
        context = undefined;
      };
      closing = free().catch(() => {});
      return closing;
    },
  };
}
