import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');
const publicFile = /\.(html|css|js|mjs|png|jpe?g|webp|svg|ico|woff2?)$/i;

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

// Copy browser-facing files from the repository root, excluding the Worker
// entry point and all configuration, source, database, and secret files.
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && publicFile.test(entry.name) && entry.name !== '_worker.js') {
    fs.copyFileSync(path.join(root, entry.name), path.join(output, entry.name));
  }
}

// Include the customer and management browser portals only.
for (const folder of ['platform/customer', 'platform/admin']) {
  const source = path.join(root, folder);
  if (fs.existsSync(source)) {
    fs.cpSync(source, path.join(output, folder), { recursive: true });
  } else {
    throw new Error(`Required public portal directory is missing: ${folder}`);
  }
}

for (const requiredFile of ['index.html', 'management.html']) {
  if (!fs.existsSync(path.join(output, requiredFile))) {
    throw new Error(`Required website file was not copied: ${requiredFile}`);
  }
}

console.log('Website and portal assets prepared in dist/');
