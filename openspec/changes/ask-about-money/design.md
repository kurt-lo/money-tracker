# Design

## Context

The app has no internet permission and keeps all records in SQLite. Incomes, labels and traces are already calculated by `listPaydays`, `listPaidFor` and the label totals from `add-income-labels`. The owner's phone has 8 GB of memory and 128 GB of storage. The owner chose a Hugging Face model run by llama.cpp, after dropping ExecuTorch and online services.

## Goals / Non-Goals

**Goals:**

- Use the model only to understand the question, so a wrong guess can show the wrong income but never a wrong amount
- Find out cheaply whether the model is good enough before changing the app

**Non-Goals:**

- Chat with memory of earlier questions
- Supporting several models

## Decisions

### The model chooses, the app answers

```
  question + both label lists
                  |
                  v
       model, limited to fixed JSON
  { ask: "income" | "expense" | "unsupported",
    label, words }                 (label: from the side in "ask")
                  |
                  v
  app adds the date and label it read,
       then finds matching records
        |          |            |
       one      several        none
        |          |            |
      trace     choose one    say so
```

A JSON schema limits the reply, and `label` can only be a label that exists on the side given by `ask`, or empty. If the same name exists on both sides, the app always asks which one is meant, because the model could pick the wrong side. The model is given no notes, amounts or balances. Words such as "Meralco" come back as `words`, and the app searches for them.

The app does the exact parts itself, because small models often get them wrong:

- It reads the date from the question. The model is not asked for it.
- A label named in the question, directly or with an everyday word such as "pagkain" for Food, counts for more than the model's guess.
- Search words must be in the question. Words that match a note count for more than the label or side the model picked.
- If the words match nothing, it uses the label and date, and shows that this is what it understood.
- Text that starts by telling the app to add, change or delete something is always unsupported.

- **Let the model write the answer:** rejected because small models state wrong totals confidently.
- **Let the model write SQL:** rejected because a wrong query looks like a right answer.

### Model and engine

`Qwen3-1.7B-Q4_K_M.gguf` from `lm-kit/qwen-3-1.7b-instruct-gguf`: 1.28 GB, Apache 2.0. SHA-256 `b047d6617eba56dcfa3357566b06807f54b15816faf6182aabd12d7e2378e537`. Its thinking mode is turned off, because it is slow and the task is small. `llama.rn` runs it.

It first got 26 of 30, which was not enough. Qwen3 4B got 29, but took over 10 seconds for most questions on the emulator. The owner then asked for a small model with more detail about labels. The app now reads labels and dates itself, so the model has less to do and replies with less text. Those 30 questions became practice, and 30 new ones were run once, with nothing changed after they were written:

| Model | Size | 48 practice questions | 30 new questions |
|---|---|---|---|
| Qwen3 1.7B | 1.28 GB | 48 | 29 |
| Qwen3.5 2B | 1.28 GB | 40, before the last fixes | not run |
| Qwen3 0.6B | 0.4 GB | 35, before the last fixes | not run |

On the owner's phone, an Infinix X6885 with 8 GB of memory, the same 30 questions gave:

| Result | Measured |
|---|---|
| Right | 29 of 30 |
| 10 seconds or less | 29 of 29, after the first question |
| Typical question | 4.1 seconds |
| Loading, then the first question | 11.9 and 21.4 seconds |
| Most memory used by the app | 2.5 GB |
| Crashes | None |

The first question is slow because the model reads its instructions. These no longer include the date, so that step can be saved and reused until a label changes.

In the finished app, on the same phone in airplane mode, the same 30 questions gave 29 right answers with amounts that match the records. After the first question, which took 33 seconds with loading, each took 4 to 8 seconds. The app used 2.0 GB, and nothing crashed.

### The owner adds the file

The owner downloads the file with the phone's browser and picks it in the app, which copies it to its private storage and checks its size and MD5. MD5 is what the phone's file functions can calculate for a large file, and it is enough to catch a wrong or damaged download. The download needs a second 1.28 GB until the owner deletes it. An in-app download would be easier but needs internet permission.

The model is loaded when the question screen opens and unloaded when the owner closes that screen or leaves the app. It stays loaded while a record from an answer is open. What it remembers of the instructions is saved, so they are only read again when a label changes. It is not part of backups.

### Two tests before any change to the app

| Test | Pass |
|---|---|
| 30 questions on the PC with llama.cpp, in English, Filipino and mixed, with made-up records | At least 27 understood correctly |
| The same model in a separate small app on the owner's phone | Most answers within 10 seconds once loaded, and no crash in 20 questions |

The questions include unsupported ones and requests to delete. If either test fails, the change stops and the owner decides whether to try another model.

## Risks / Trade-offs

- [The model misreads a question] → The app shows what it understood, and the trace names the income.
- [Android closes the app for using too much memory] → Load only when needed, use a short context, and test with other apps open.
- [`llama.rn` does not work with this Expo version] → The separate test app finds out first.
- [Checking a 1.28 GB file is slow] → Check it once when it is added, with progress shown.
- [A question typed as an instruction to the model] → The reply can only pick from the fixed choices, and nothing it returns can change a record.

## Migration Plan

No change to records. To roll back, install a later version without the feature. The model can be removed in the app at any time.
