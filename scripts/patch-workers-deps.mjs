import fs from 'node:fs';
import path from 'node:path';

// Work around iconv-lite's browser export map selecting a disabled stream
// shim in Cloudflare Workers. Keep the package's real Node stream adapter.
const root = path.resolve('node_modules');
let patched = 0;

function visit(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = path.join(directory, entry.name);
    if (entry.name === 'iconv-lite') {
      const manifest = path.join(child, 'package.json');
      if (fs.existsSync(manifest)) {
        const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
        if (pkg.browser) {
          delete pkg.browser['./lib/streams'];
          delete pkg.browser['./lib/extend-node'];
          if (Object.keys(pkg.browser).length === 0) delete pkg.browser;
          fs.writeFileSync(manifest, JSON.stringify(pkg, null, 2) + '\n');
          patched += 1;
        }
      }
    } else if (entry.name !== '.bin') {
      visit(child);
    }
  }
}

visit(root);
console.log(`Cloudflare Workers compatibility: patched ${patched} iconv-lite package(s).`);
