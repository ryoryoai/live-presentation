'use strict';

// electron-builder (via app-builder-bin) extracts some archives with symlinks.
// On Windows, creating symlinks requires Developer Mode or elevated privileges,
// causing `pnpm dist` to fail with:
//   ERROR: Cannot create symbolic link : A required privilege is not held by the client.
//
// Workaround: patch app-builder-bin to pass `-snl-` (disable symlink extraction)
// instead of `-snld` to 7-Zip. This is a safe no-op on Windows for our use case.

const fs = require('fs');
const path = require('path');

const NEEDLE = Buffer.from('-snld', 'utf8');
const REPLACEMENT = Buffer.from('-snl-', 'utf8');

function patchFile(filePath) {
  const buf = fs.readFileSync(filePath);

  let idx = 0;
  let count = 0;
  while (true) {
    const found = buf.indexOf(NEEDLE, idx);
    if (found === -1) break;
    REPLACEMENT.copy(buf, found);
    idx = found + NEEDLE.length;
    count += 1;
  }

  if (count === 0) {
    // Keep output terse; postinstall logs can get noisy.
    return { filePath, count: 0 };
  }

  fs.writeFileSync(filePath, buf);
  return { filePath, count };
}

function findAppBuilderExes(pnpmDir) {
  const results = [];
  if (!fs.existsSync(pnpmDir)) return results;

  for (const ent of fs.readdirSync(pnpmDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    if (!ent.name.startsWith('app-builder-bin@')) continue;

    const winDir = path.join(
      pnpmDir,
      ent.name,
      'node_modules',
      'app-builder-bin',
      'win',
    );

    for (const arch of ['x64', 'ia32', 'arm64']) {
      const exePath = path.join(winDir, arch, 'app-builder.exe');
      if (fs.existsSync(exePath)) results.push(exePath);
    }
  }

  return results;
}

function main() {
  if (process.platform !== 'win32') return;

  const pnpmDir = path.join(process.cwd(), 'node_modules', '.pnpm');
  const exes = findAppBuilderExes(pnpmDir);
  if (exes.length === 0) return;

  const patched = [];
  for (const exePath of exes) {
    const res = patchFile(exePath);
    if (res.count > 0) patched.push(res);
  }

  if (patched.length > 0) {
    const summary = patched
      .map((p) => `${path.relative(process.cwd(), p.filePath)} (${p.count})`)
      .join(', ');
    // eslint-disable-next-line no-console
    console.log(`[patch-app-builder-symlinks] patched: ${summary}`);
  }
}

main();

