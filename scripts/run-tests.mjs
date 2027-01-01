import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const TESTS_DIR = path.join(ROOT, 'tests');

async function loadEsbuild() {
  const candidates = [
    'esbuild',
    pathToFileURL(path.join(ROOT, 'node_modules', 'esbuild', 'lib', 'main.js')).href,
  ];
  for (const spec of candidates) {
    try {
      return await import(spec);
    } catch {
      // Try next resolution candidate
    }
  }
  throw new Error('Could not resolve esbuild from node_modules.');
}

async function main() {
  if (!fs.existsSync(TESTS_DIR)) {
    throw new Error(`Tests directory not found: ${TESTS_DIR}`);
  }

  const testFiles = fs
    .readdirSync(TESTS_DIR)
    .filter((name) => name.endsWith('.test.ts') || name.endsWith('.test.mjs'))
    .sort()
    .map((name) => path.join(TESTS_DIR, name));

  if (testFiles.length === 0) {
    throw new Error('No test files found in tests/.');
  }

  const { build } = await loadEsbuild();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-tests-'));

  try {
    const outFiles = [];
    for (const entry of testFiles) {
      const baseName = path.basename(entry).replace(/\.[^.]+$/, '.mjs');
      const outFile = path.join(tmpDir, baseName);
      await build({
        entryPoints: [entry],
        bundle: true,
        format: 'esm',
        banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
        platform: 'node',
        target: 'node20',
        jsx: 'automatic',
        outfile: outFile,
        logLevel: 'silent',
        // Prefer Node resolution for React/JSX tests while keeping pure TS self-contained
        packages: 'bundle',
      });
      outFiles.push(outFile);
    }

    const result = spawnSync(process.execPath, ['--test', ...outFiles], {
      cwd: ROOT,
      stdio: 'inherit',
    });

    process.exitCode = result.status ?? 1;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
