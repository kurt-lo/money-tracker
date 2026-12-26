# Tasks

## 1. Can the model do it?

- [ ] 1.1 Write 30 test questions with their expected results and made-up records, including expense labels, a name used on both sides and unsupported ones, and verify that the owner agrees they sound like their own questions
- [ ] 1.2 Run them on the PC with llama.cpp and the chosen model, and verify that at least 27 are correct. Otherwise stop and report to the owner
- [ ] 1.3 Build a separate small test app with llama.rn, run it on the owner's phone, and verify that most answers take under 10 seconds once loaded with no crash in 20 questions. Otherwise stop and report to the owner

## 2. Understanding and answering

- [ ] 2.1 Add the function that turns the model's reply into matching incomes, income labels, expense labels or expenses, and verify tests for one, several and no matches, a name used on both sides, untagged expenses and invalid replies
- [ ] 2.2 Add llama.rn to the app with the fixed reply format, loading, unloading and cancelling, and verify that the built app still has no internet permission

## 3. Screens

- [ ] 3.1 Add, check and remove the model file, and verify the wrong file, incomplete file and removal scenarios
- [ ] 3.2 Add the question box to Paydays with what was understood, choices and examples, and verify each question scenario with a stand-in model
- [ ] 3.3 Show a message when the model cannot load or finish, and verify that the rest of the app keeps working
- [ ] 3.4 Write docs/ai-model.md for downloading, adding and removing the model, and verify by following it

## 4. Final check

- [ ] 4.1 Build a signed APK, install it over the current version on the owner's phone, repeat the 30 questions in airplane mode, and verify at least 27 are correct, the amounts match Paydays and no record changed
