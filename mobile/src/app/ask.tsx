import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Keyboard, Linking, Text } from 'react-native';

import { Answer, Examples } from '@/components/answer';
import { PrimaryButton, Problem, SecondaryButton, TextButton, TextField } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { addModel, hasModel, removeModel, supportedModel } from '@/components/model-file';
import { Page } from '@/components/page';
import { openQuestionModel, type QuestionModel } from '@/components/question-model';
import { LedgerError } from '@/ledger/errors';
import { type QuestionLabels, type Side, type Understood, understand } from '@/ledger/question-prompt';
import { questionLabels } from '@/ledger/questions';

const messageOf = (error: unknown, other: string) => {
  if (error instanceof LedgerError) return error.message;
  console.error(error);
  return other;
};

/** Explains how to get the model, and adds it. */
function AddModel({ onAdded }: { onAdded: () => void }) {
  const [step, setStep] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const add = async () => {
    if (step) return;
    setProblem(null);
    setStep('Choose the file.');
    try {
      if (await addModel(setStep)) onAdded();
    } catch (error) {
      setProblem(messageOf(error, 'The file could not be added. Try again.'));
    } finally {
      setStep(null);
    }
  };

  return (
    <>
      <GlassCard className="gap-3">
        <Text className="font-body text-base text-ink">
          Asking needs an AI model, which is a 1.3 GB file. It works on this phone without internet, and your
          questions and records never leave it.
        </Text>
        <Text className="font-body text-base text-ink">1. Download {supportedModel.name} with your browser.</Text>
        <Text className="font-body text-base text-ink">2. Come back here and add it.</Text>
        <Text className="font-body text-base text-ink">3. Delete the downloaded file. The app keeps its own copy.</Text>
      </GlassCard>
      {step ? (
        <Text accessibilityLiveRegion="polite" className="font-body-medium text-base text-ink">
          {step} Keep the app open. This can take a minute.
        </Text>
      ) : (
        <>
          <PrimaryButton label="Add the AI model" onPress={add} />
          <SecondaryButton
            label="Open the download page"
            onPress={() => Linking.openURL(supportedModel.page).catch(() => setProblem('No browser could be opened.'))}
          />
        </>
      )}
      <Problem message={problem} />
    </>
  );
}

/** The model is in memory only while this screen exists and the app is open. */
function useQuestionModel(labelText: string) {
  const model = useRef<QuestionModel | null>(null);
  const open = () => (model.current ??= openQuestionModel(JSON.parse(labelText) as QuestionLabels));
  const close = () => {
    const closed = model.current?.close();
    model.current = null;
    return closed;
  };
  useEffect(() => {
    open();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') open();
      if (state === 'background') void close();
    });
    return () => {
      subscription.remove();
      void close();
    };
    // Changed labels need new instructions, so the model is opened again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labelText]);
  return { open, close, cancel: () => model.current?.cancel() };
}

function Questions({ onRemoved }: { onRemoved: () => void }) {
  const { db } = useLedger();
  const labels = questionLabels(db);
  const model = useQuestionModel(JSON.stringify(labels));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [understood, setUnderstood] = useState<Understood | null>(null);
  const [side, setSide] = useState<Side>();

  const ask = async () => {
    const text = question.trim();
    if (!text || busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setProblem(null);
    setUnderstood(null);
    setSide(undefined);
    try {
      const reply = await model.open().ask(text);
      if (reply) setUnderstood(understand(text, reply, labels));
    } catch (error) {
      setProblem(messageOf(error, 'The AI model could not finish. Try again.'));
      // The next question loads the model again.
      void model.close();
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert(
      'Remove the AI model?',
      'This frees 1.3 GB. Your records stay as they are. To ask again, you will need to add the file again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await model.close();
            removeModel();
            onRemoved();
          },
        },
      ],
    );

  return (
    <>
      <TextField
        label="Your question"
        placeholder="Saan napunta sweldo ko?"
        value={question}
        onChangeText={setQuestion}
        onSubmitEditing={ask}
        returnKeyType="search"
        maxLength={200}
      />
      {busy ? (
        <>
          <Text accessibilityLiveRegion="polite" className="font-body-medium text-base text-ink">
            Looking… The first question can take half a minute.
          </Text>
          <SecondaryButton label="Cancel" onPress={model.cancel} />
        </>
      ) : (
        <PrimaryButton label="Ask" onPress={ask} />
      )}
      <Problem message={problem} />
      {understood && <Answer understood={understood} side={side} onSide={setSide} />}
      {!busy && (!understood || understood.ask === 'unsupported') && <Examples onPick={setQuestion} />}
      <TextButton label="Remove the AI model" onPress={remove} />
    </>
  );
}

/** Finds where money went or came from, asked in the owner's own words. */
export default function Ask() {
  const [ready, setReady] = useState(hasModel);
  return (
    <Page title="Ask about your money" action={<TextButton label="Back" onPress={() => router.back()} />}>
      {ready ? <Questions onRemoved={() => setReady(false)} /> : <AddModel onAdded={() => setReady(true)} />}
    </Page>
  );
}
