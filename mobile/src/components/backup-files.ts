import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

const types = { json: 'application/json', csv: 'text/csv' };
type Kind = keyof typeof types;
const maxSize = 50 * 1024 * 1024;

/** Lets the owner pick a folder and saves the file there. Returns false if they cancel. */
export async function saveToFolder(name: string, text: string, kind: Kind = 'json'): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    // Unlike the file picker, this one reports a cancel as an error.
    if (/cancel/i.test(String(error))) return false;
    throw error;
  }
  const file = folder.createFile(name, types[kind]);
  file.write(text);
  // Reading may drop the mark at the start of a CSV file.
  const plain = (t: string) => t.replace(/^\uFEFF/, '');
  if (plain(file.textSync()) !== plain(text)) throw new Error('The saved file does not match the records.');
  return true;
}

/** Opens Android's share menu with the file. */
export async function shareFile(name: string, text: string, kind: Kind = 'json'): Promise<void> {
  const folder = new Directory(Paths.cache, 'backups');
  // The last shared file is no longer needed.
  if (folder.exists) folder.delete();
  folder.create();
  const file = new File(folder, `${name}.${kind}`);
  file.write(text);
  await shareAsync(file.uri, { mimeType: types[kind], dialogTitle: kind === 'csv' ? 'Share spreadsheet' : 'Share backup' });
}

/** Lets the owner pick a file. Returns null if they cancel, or '' if it cannot be a backup. */
export async function pickFile(): Promise<string | null> {
  const { result, canceled } = await File.pickFileAsync();
  if (canceled) return null;
  return result.size > maxSize ? '' : result.text();
}
