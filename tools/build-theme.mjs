import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { glob } from 'glob'

const themeDir = fileURLToPath(new URL('../themes/shokaX/', import.meta.url))

await build({
  absWorkingDir: themeDir,
  entryPoints: await glob('server/**/*.ts', { cwd: themeDir, ignore: '**/*.d.ts' }),
  outbase: 'server',
  outdir: 'scripts',
  bundle: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
})
