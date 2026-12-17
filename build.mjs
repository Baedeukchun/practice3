import { cp, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
await mkdir('dist', { recursive: true });
for (const item of ['index.html', 'albums', 'album', 'assets', 'js', 'config.js']) {
  await cp(item, `dist/${item}`, { recursive: true });
}
if (process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY) {
  await writeFile('dist/config.js', `export const config = ${JSON.stringify({ supabaseUrl: process.env.SUPABASE_URL, supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY })};\n`);
}
console.log('Static site built: dist/');
