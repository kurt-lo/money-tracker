// Builds a signed APK on this PC and puts it in builds/. See docs/setup.md.
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const mobile = resolve(import.meta.dirname, '..');
const root = resolve(mobile, '..');
const signing = join(root, 'signing');
const keyFile = join(signing, 'money-tracker.jks');
const detailsFile = join(signing, 'key-details.json');
const sdk = process.env.ANDROID_HOME ?? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');

/** Java 17: MONEY_TRACKER_JAVA if set, otherwise the copy that Gradle downloaded earlier. */
function findJava() {
  if (process.env.MONEY_TRACKER_JAVA) return process.env.MONEY_TRACKER_JAVA;
  const jdks = join(homedir(), '.gradle', 'jdks');
  const name = existsSync(jdks) && readdirSync(jdks).find((n) => /-17-/.test(n) && existsSync(join(jdks, n, 'bin')));
  if (!name) throw new Error('Java 17 was not found. Install it and set MONEY_TRACKER_JAVA to its folder.');
  return join(jdks, name);
}

/** Reads the signing key, or makes it once. Android only updates an app signed with the same key. */
function getKey(java) {
  if (existsSync(keyFile) !== existsSync(detailsFile)) {
    throw new Error('signing/ is incomplete. Put back your copy of both files before building.');
  }
  if (!existsSync(keyFile)) {
    if (!process.argv.includes('--new-key')) {
      throw new Error('There is no signing key. Put back your copy of signing/, or for the very first build use --new-key.');
    }
    mkdirSync(signing, { recursive: true });
    const password = randomBytes(24).toString('hex');
    execFileSync(join(java, 'bin', 'keytool'), [
      '-genkeypair', '-keystore', keyFile, '-storetype', 'PKCS12', '-alias', 'money-tracker', '-keyalg', 'RSA',
      '-keysize', '4096', '-validity', '18250', '-dname', 'CN=Money Tracker', '-storepass:env', 'KEY_PASSWORD',
    ], { env: { ...process.env, KEY_PASSWORD: password }, stdio: 'inherit' });
    writeFileSync(detailsFile, JSON.stringify({ alias: 'money-tracker', password }, null, 2));
    console.log('Made a new signing key in signing/. Copy that folder somewhere safe.');
  }
  return JSON.parse(readFileSync(detailsFile, 'utf8'));
}

function run(command, args, cwd, env) {
  const { status } = spawnSync(command, args, { cwd, env, stdio: 'inherit', shell: true });
  if (status !== 0) throw new Error(`${command} failed.`);
}

const java = findJava();
const key = getKey(java);
const env = {
  ...process.env,
  JAVA_HOME: java,
  ANDROID_HOME: sdk,
  NODE_ENV: 'production',
  'ORG_GRADLE_PROJECT_android.injected.signing.store.file': keyFile,
  'ORG_GRADLE_PROJECT_android.injected.signing.store.password': key.password,
  'ORG_GRADLE_PROJECT_android.injected.signing.key.alias': key.alias,
  'ORG_GRADLE_PROJECT_android.injected.signing.key.password': key.password,
};

// Prebuild also rewrites the scripts in package.json for its own commands, so put that file back.
const packageFile = join(mobile, 'package.json');
const packageText = readFileSync(packageFile);
try {
  // --clean starts over instead of reusing the last build. Use it after changing Expo's version.
  const clean = process.argv.includes('--clean') ? ['--clean'] : [];
  run('npx', ['expo', 'prebuild', '--platform', 'android', '--no-install', ...clean], mobile, { ...env, CI: '1' });
} finally {
  writeFileSync(packageFile, packageText);
}
run(process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew', [
  'app:assembleRelease', '--no-daemon', '--max-workers=4', '--console=plain',
  // 64-bit phones and the PC emulator.
  '-PreactNativeArchitectures=arm64-v8a,x86_64',
  // Use the AI engine's ready-made files. Compiling them here takes far longer.
  '-PrnllamaBuildFromSource=false',
], join(mobile, 'android'), env);

const { version, android } = JSON.parse(readFileSync(join(mobile, 'app.json'), 'utf8')).expo;
const apk = join(root, 'builds', `money-tracker-${version}-${android.versionCode}.apk`);
mkdirSync(join(root, 'builds'), { recursive: true });
copyFileSync(join(mobile, 'android/app/build/outputs/apk/release/app-release.apk'), apk);
console.log(`Built ${apk}`);
