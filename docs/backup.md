# Backing up and restoring your records

The app keeps your records only on your phone. If the phone is lost, broken or reset, or the app is uninstalled, everything since your last backup is gone. Android's automatic backup is turned off, so your records are not copied to your Google account.

## Make a backup

On Home, tap **Backup and restore**, then either:

- **Share a backup** to send the file to another app, such as Drive or Gmail.
- **Save a backup to a folder** on the phone. This works offline. Open **Documents**, then tap **Use this folder** and **Allow**. Android does not allow some folders, such as Download.

The file is named with its date and time, such as `money-tracker-2026-12-26-1230.json`.

A file that stays on the phone does not protect you if you lose the phone. Copy it to your computer or cloud storage. The file is **not encrypted**, so anyone who opens it can read your records.

Good times to make one: every week, before updating the app, and before changing phones.

## Restore a backup

Restoring **replaces every record in the app**. To keep what is there now, make a backup of it first.

1. Put the backup file on the phone.
2. On Home, tap **Backup and restore**, then **Restore a backup**.
3. Choose the file. The app checks it and shows how many accounts and entries it has.
4. Tap **Replace**.
5. Check the balances on Home.

If the file is damaged or is not a backup, the app says so and changes nothing. If it was made by a newer version of the app, update the app first.

## Which versions can open a backup

| Backup made by | Opens in 1.0.0 | Opens in 1.1.0 |
| --- | --- | --- |
| 1.0.0 | Yes | Yes. Every income keeps its label: Salary, Bonus or Extra. |
| 1.1.0 | No. The app asks you to update. | Yes, with your own labels. |

To return to 1.0.0 you need a backup that 1.0.0 made, so make one before you update.

## Download a spreadsheet

On the same screen, **Share a spreadsheet** or **Save a spreadsheet to a folder** makes a CSV file that opens in Excel or Google Sheets. It lists every entry, but it cannot be restored, so it does not replace a backup.

A note that starts like a formula, such as `=1+1`, gets an apostrophe in front so the spreadsheet does not run it.
