export type AppEnv = { supabaseUrl: string; supabaseKey: string };

function isPrivilegedKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json).role === 'service_role';
  } catch {
    return false;
  }
}

/** Checks the two public settings, and refuses keys that must never be inside the app. */
export function parseEnv(url: string | undefined, key: string | undefined): AppEnv {
  if (!url || !key) {
    throw new Error('Copy .env.example to .env.local and add your Supabase URL and publishable key.');
  }
  if (!url.startsWith('https://')) throw new Error('The Supabase URL must start with https://.');
  if (isPrivilegedKey(key)) {
    throw new Error('This is a secret Supabase key. Use the publishable key instead.');
  }
  return { supabaseUrl: url, supabaseKey: key };
}

// Expo only replaces these names when they are written out in full.
export const getEnv = () =>
  parseEnv(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_KEY);
