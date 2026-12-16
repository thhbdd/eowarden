import { build } from 'esbuild';

await build({
  entryPoints: ['src/makers/handler.ts'],
  outfile: 'build/makers-handler.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  banner: {
    js: "import { createRequire as makersCreateRequire } from 'node:module'; const require = makersCreateRequire(import.meta.url);",
  },
});
