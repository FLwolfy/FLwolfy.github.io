import { readdirSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const rulebook = new URL('.agents/rulebook/', root);
const optionNames = ['--paths', '--tags', '--rules'];
const options = Object.fromEntries(optionNames.map((name) => [name, []]));
let current;
for (const arg of process.argv.slice(2)) {
  if (optionNames.includes(arg)) current = arg;
  else if (current && !arg.startsWith('--')) options[current].push(...arg.split(',').filter(Boolean));
  else throw new Error(`Unexpected argument: ${arg}`);
}

if (readFileSync(new URL('AGENTS.md', root)).length > 8192) throw new Error('AGENTS.md exceeds 8 KiB');
const paths = options['--paths'].map((path) => path.replace(fileURLToPath(root), '').replace(/^\.\//, ''));
const files = readdirSync(rulebook, { recursive: true }).filter((file) => file.endsWith('.md') && !file.endsWith('README.md')).sort();
const explicit = options['--rules'].map((rule) => rule.endsWith('.md') ? rule : `${rule}.md`);
for (const file of explicit) if (!files.includes(file)) throw new Error(`Unknown rule: ${file}`);
const all = !paths.length && !options['--tags'].length && !explicit.length;
for (const file of files) {
  const source = readFileSync(new URL(file, rulebook));
  if (source.length > 16384) throw new Error(`${file} exceeds 16 KiB`);
  const metadata = source.toString().match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  const list = (key) => (metadata?.match(new RegExp(`^${key}:\\s*\\[([^\\]]*)\\]$`, 'm'))?.[1] ?? '')
    .split(',').map((item) => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  const globs = list('paths');
  const tags = list('tags');
  if (!globs.length && !tags.length) throw new Error(`Missing paths or tags: ${file}`);
  if (all || explicit.includes(file) || tags.some((tag) => options['--tags'].includes(tag))
    || paths.some((path) => globs.some((glob) => matchesGlob(path, glob)))) console.log(`.agents/rulebook/${file}`);
}
