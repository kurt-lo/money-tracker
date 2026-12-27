# Proposal

## Why

Finding where money went takes several taps, and the owner would rather ask in their own words, in English, Filipino or both. A small AI model that runs on the phone can work out what they mean without sending any records away.

## What Changes

- Add a box where the owner types a question about money that came in or what it paid for, such as "saan napunta yung freelance ko?"
- Answer with the matching income or label and its trace, calculated by the app.
- Answer which income paid for an expense or an expense label, such as "ano pinambayad ko sa Meralco?" or "saan galing pinambili ko ng food?"
- Ask the owner to choose when several incomes match.
- Load a Hugging Face model file that the owner downloads once and picks from the phone. The app stays without internet permission, and works as before when there is no model.
- Test the model on the PC and on the owner's phone first. Stop if it is not accurate or fast enough.

**Out of scope, possible later:**

- Adding entries from a sentence, period totals and weekly summaries
- Reading receipts, and speech other than the keyboard's own microphone
- Financial advice
- Online AI services

## Capabilities

### New Capabilities

- `money-questions`: Asking about income and what it paid for in the owner's own words, and managing the AI model on the phone

### Modified Capabilities

None.

## Impact

- **Depends on:** `add-income-labels`, which gives the model clear names to choose from on both sides.
- **Dependencies:** adds `llama.rn`, which runs llama.cpp models in React Native. It does not run in Expo Go, so testing on the emulator needs a built app.
- **Phone:** about 1.3 GB of storage for the model, and a large share of the 6 GB of memory while answering.
- **App size:** the APK grows by the size of the llama.cpp library. The model is not part of the APK.
