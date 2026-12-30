import { build } from 'esbuild';
import { chmod, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

async function run() {
  await mkdir(dirname('dist/cli.js'), { recursive: true });
  await mkdir('dist/core', { recursive: true });

  await build({
    entryPoints: ['src/cli/index.ts'],
    outfile: 'dist/cli.js',
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node18',
    banner: {
      js: '#!/usr/bin/env node',
    },
    sourcemap: false,
    minify: false,
  });

  await chmod('dist/cli.js', 0o755).catch(() => {
    // chmod may be a no-op on Windows
  });

  await build({
    entryPoints: ['src/core/index.ts'],
    outfile: 'dist/core/index.js',
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    sourcemap: false,
    minify: false,
  });

  console.log('Built dist/cli.js and dist/core/index.js');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
