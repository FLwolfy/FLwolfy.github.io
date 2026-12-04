const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { stage } = require('../content/stage');
const { finishBlogOutput } = require('./blog-output.cjs');
const { writeWheelSearchMap } = require('./pagefind-wheel.cjs');
const legacyRoutes = require('../config/legacy-blog-routes.json');

const root = path.resolve(__dirname, '../..');
const generated = 'core/.generated';
const args = ['--config', `${generated}/site.yml`, '--output', generated];
const npmBin = name => path.join(root, 'node_modules/.bin', name);

function run(command, argv) {
  const child = spawnSync(command, argv, { cwd: root, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === 'clean') {
  fs.rmSync(path.join(root, generated), { recursive: true, force: true });
} else if (mode === 'build' || mode === 'server') {
  const config = stage(root);
  run(npmBin('hexo'), ['clean', ...args]);
  run(npmBin('hexo'), ['generate', ...args]);
  run(npmBin('pagefind'), ['--site', `${generated}/public`]);
  writeWheelSearchMap(path.join(root, generated, 'public'));
  finishBlogOutput(path.join(root, generated, 'public'), config, legacyRoutes);
  if (mode === 'server') run(npmBin('hexo'), ['server', ...args, '--static', '--port', '4321', ...rest]);
} else {
  throw new Error(`Unknown site command: ${mode}`);
}
