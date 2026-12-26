# Design

## Context

The app has no internet permission and keeps all records in SQLite. Incomes, labels and traces are already calculated by `listPaydays`, `listPaidFor` and the label totals from `add-income-labels`. The owner's phone has 6 GB of memory and 128 GB of storage. The owner chose a Hugging Face model run by llama.cpp, after dropping ExecuTorch and online services.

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
  question + both label lists + today's date
                  |
                  v
       model, limited to fixed JSON
  { ask: "income" | "expense" | "unsupported",
    label, month, day, words }     (label: from the side in "ask")
                  |
                  v
       app finds matching records
        |          |            |
       one      several        none
        |          |            |
      trace     choose one    say so
```

A JSON schema limits the reply, and `label` can only be a label that exists on the side given by `ask`, or empty. If the same name exists on both sides, the app always asks which one is meant, because the model could pick the wrong side. The model is given no notes, amounts or balances. Words such as "Meralco" come back as `words`, and the app searches for them.

- **Let the model write the answer:** rejected because small models state wrong totals confidently.
- **Let the model write SQL:** rejected because a wrong query looks like a right answer.

### Model and engine

`Qwen3-1.7B-Q4_K_M.gguf` from `lm-kit/qwen-3-1.7b-instruct-gguf`: 1.28 GB, Apache 2.0. SHA-256 `b047d6617eba56dcfa3357566b06807f54b15816faf6182aabd12d7e2378e537`. Its thinking mode is turned off, because it is slow and the task is small.

`llama.rn` runs it. Larger files of the same model leave too little memory on this phone. The 0.6B model is the fallback if this one is accurate but too slow.

### The owner adds the file

The owner downloads the file with the phone's browser and picks it in the app, which copies it to its private storage and checks its size and SHA-256. The download needs a second 1.28 GB until the owner deletes it. An in-app download would be easier but needs internet permission.

The model is loaded for a question and unloaded when the owner leaves the screen or the app. It is not part of backups.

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
