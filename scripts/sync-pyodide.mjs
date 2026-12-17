import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'node_modules', 'pyodide');
const DST_DIR = path.join(ROOT, 'public', 'pyodide');

const REQUIRED_FILES = [
  'pyodide.js',
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

fs.mkdirSync(DST_DIR, { recursive: true });

for (const fileName of REQUIRED_FILES) {
  const srcPath = path.join(SRC_DIR, fileName);
  const dstPath = path.join(DST_DIR, fileName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing Pyodide runtime asset: ${srcPath}`);
  }
  fs.copyFileSync(srcPath, dstPath);
}

console.log('Synced local Pyodide core runtime files to public/pyodide/:', REQUIRED_FILES);
