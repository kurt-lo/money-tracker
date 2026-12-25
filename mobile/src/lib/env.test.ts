import { parseEnv } from './env';

const url = 'https://example.supabase.co';
const jwt = (role: string) => `e30.${btoa(JSON.stringify({ role }))}.sig`;

test('accepts publishable and legacy public keys', () => {
  expect(parseEnv(url, 'sb_publishable_abc').supabaseKey).toBe('sb_publishable_abc');
  expect(parseEnv(url, jwt('anon')).supabaseUrl).toBe(url);
});

test('refuses secret keys', () => {
  expect(() => parseEnv(url, 'sb_secret_abc')).toThrow('secret');
  expect(() => parseEnv(url, jwt('service_role'))).toThrow('secret');
});

test('explains missing or insecure settings', () => {
  expect(() => parseEnv(undefined, undefined)).toThrow('.env.example');
  expect(() => parseEnv('http://example.com', 'sb_publishable_abc')).toThrow('https://');
});
