# Building and installing the app

The app is built on a Windows PC and installed directly on an Android phone. No account or server is needed.

## What the PC needs

- **Node.js** 24 or later
- **Android Studio**, which installs the Android tools in `%LOCALAPPDATA%\Android\Sdk`. If yours are elsewhere, set `ANDROID_HOME` to that folder. The build downloads any missing parts.
- **Java 17.** The build uses the copy Gradle keeps in your user folder, if there is one. Otherwise, install Java 17 and set `MONEY_TRACKER_JAVA` to its folder.

Then install the project's packages:

```
cd mobile
npm ci
```

## The signing key

Android only installs an update if it is signed with the same key as the app already on the phone. The key is in the `signing` folder, which Git ignores.

**Copy the whole `signing` folder somewhere safe, away from this PC.** Keep it private. If it is lost, updates are no longer possible: you would have to back up your records, uninstall the app, install a build with a new key and restore.

On a new PC, put your copy of `signing` back before building. Only the very first build makes a new key:

```
npm run build:apk -- --new-key
```

## Build

1. For an update, raise `versionCode` in `mobile/app.json` by 1. Android refuses to install a lower number than the one on the phone.
2. Run the build. The first one can take a long time.

   ```
   cd mobile
   npm run build:apk
   ```

   After changing Expo's version, use `npm run build:apk -- --clean` to start over.

The finished file is in the `builds` folder, named with its version, such as `money-tracker-1.1.0-5.apk`. It runs on 64-bit Android phones and the PC emulator.

## Install on the phone

1. **For an update, make a backup first.** See [backup.md](backup.md).
2. Copy the APK to the phone, for example by USB cable.
3. Open it from the phone's Files app. Android asks you to allow installs from that app the first time.
4. Tap **Install** or **Update**.
5. Google Play Protect may say **App scan recommended**, because the app is not from the Play Store. **Scan app** sends the app to Google, without your records. To skip that, tap **More details**, then **Install without scanning**.

An update keeps all records. **Never uninstall the app to update it**, because that erases them.

Or, with USB debugging turned on and the phone connected:

```
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r builds\money-tracker-1.1.0-5.apk
```

## Work on the app

```
cd mobile
npx expo start
```

Press **a** to open it in Expo Go on the emulator. Expo Go keeps its own test records, separate from the installed app.

Before building, check that these pass:

```
npm test
npm run lint
npm run typecheck
```
