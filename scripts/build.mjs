import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');
const publicFile = /\.(html|css|js|mjs|png|jpe?g|webp|svg|ico|woff2?)$/i;
const excluded = new Set(['node_modules', 'dist', '.git', '.wrangler']);

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

// Copy only browser-facing files from the repository root.
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && publicFile.test(entry.name) && !['_worker.js'].includes(entry.name)) {
    fs.copyFileSync(path.join(root, entry.name), path.join(output, entry.name));
  }
}

// Include the two browser portals, but never publish backend source or secrets.
for (const folder of ['platform/customer', 'platform/admin']) {
  const source = path.join(root, folder);
  if (fs.existsSync(source)) {
    fs.cpSync(source, path.join(output, folder), { recursive: true });
  }
}

console.log('Prepared public website and portal assets in dist/');
