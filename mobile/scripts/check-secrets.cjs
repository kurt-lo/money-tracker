// Looks for private credentials in the project files and, if present, the built app in dist/.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const skipped = new Set(['node_modules', '.git', '.expo', '.temp', '.branches']);
const patterns = [
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['Supabase access token', /sbp_[a-f0-9]{40}/],
  ['Database password in a URL', /postgres(?:ql)?:\/\/[^\s:/]+:[^\s@[\]]{6,}@/],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
const jwt = /eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g;
const problems = [];

function check(file) {
  const text = fs.readFileSync(file, 'latin1');
  for (const [name, pattern] of patterns) if (pattern.test(text)) problems.push(`${name}: ${file}`);
  for (const [, payload] of text.matchAll(jwt)) {
    if (Buffer.from(payload, 'base64url').toString().includes('service_role')) {
      problems.push(`Service-role key: ${file}`);
    }
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipped.has(entry.name)) walk(full);
    } else if (!/^\.env(\..+)?$/.test(entry.name) || entry.name === '.env.example') {
      // Real .env files are ignored by Git, so only the example is checked.
      check(full);
    }
  }
}

walk(root);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const built = fs.existsSync(path.resolve(__dirname, '../dist'));
console.log(`No secrets found in project files${built ? ' or the built app' : ' (no built app to check)'}.`);
