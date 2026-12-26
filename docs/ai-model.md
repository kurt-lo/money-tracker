# The AI model for questions

"Ask about your money" on Paydays needs an AI model. It is one file that works on the phone without internet. Everything else in the app works without it.

The model only works out which records you mean. The app finds them and calculates every amount, and a question never changes a record.

## What you need

| | |
| --- | --- |
| File | `Qwen3-1.7B-Q4_K_M.gguf` |
| From | <https://huggingface.co/lm-kit/qwen-3-1.7b-instruct-gguf/tree/main> |
| Size | 1.28 GB (1,282,439,360 bytes) |
| Free space while adding it | 3 GB, then 1.5 GB after you delete the download |
| Memory | Tested on a phone with 8 GB. It uses up to 2.5 GB while the question screen is open |
| License | Apache 2.0 |

The app only accepts this exact file, because its questions were tested with it.

## Add it

1. On the phone, open Money Tracker, then **Paydays** and **Ask about your money**. The box appears once you have an income.
2. Press **Open the download page** and download `Qwen3-1.7B-Q4_K_M.gguf`. Use Wi-Fi.
3. Go back to Money Tracker and press **Add the AI model**.
4. Choose the file. It is usually in **Downloads**.
5. Keep the app open while it copies and checks the file.
6. Delete the file from Downloads. The app has its own copy.

## Ask

Type a question in English, Filipino or both, such as:

- "Saan napunta sweldo ko nung Nov 1?"
- "Saan napunta lahat ng freelance ko?"
- "What did I use to pay for Meralco?"

The first question can take half a minute, and so can the first one after you add or rename a label. Later ones took about 4 seconds on the phone it was tested on.

Always check the line that starts with **I understood**. If it is wrong, use the exact label name, the date or a word from the note.

## Remove it

At the bottom of the question screen, press **Remove the AI model**. This frees 1.3 GB and changes no record.

The model is not in your backups. Add it again on a new phone.

## If something goes wrong

| Message | What to do |
| --- | --- |
| Not the right file, or its download did not finish | Download it again and compare the size |
| That file is damaged | Delete it and download it again |
| There is not enough space | Free up 1.5 GB |
| The AI model could not be loaded | Close other apps and ask again |
