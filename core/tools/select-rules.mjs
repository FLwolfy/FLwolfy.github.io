import { readdirSync, readFileSync } from 'node:fs';
import { matchesGlob, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const directory = new URL('../../.agents/rulebook/', import.meta.url);
const selectors = ['paths', 'tags', 'rules'];

export function selectRules(args) {
  const criteria = Object.fromEntries(selectors.map(name => [name, []]));
  let current;
  for (const arg of args) {
    if (arg.startsWith('--')) {
      current = arg.slice(2);
      if (!selectors.includes(current)) throw new Error(`Unknown selector: ${arg}`);
    } else {
      if (!current) throw new Error(`Missing selector for: ${arg}`);
      criteria[current].push(arg.replace(/^\.\//, ''));
    }
  }

  const rules = readdirSync(directory, { recursive: true })
    .filter(file => file.endsWith('.md') && !file.endsWith('README.md')).sort();
  for (const id of criteria.rules) {
    if (!rules.includes(`${id}.md`)) throw new Error(`Unknown rule: ${id}`);
  }
  return rules.filter(file => {
    const frontMatter = readFileSync(new URL(file, directory), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!frontMatter) throw new Error(`Missing rule front matter: ${file}`);
    const route = yaml.load(frontMatter[1]);
    if (!route || !(route.paths?.length || route.tags?.length)) throw new Error(`Missing rule routes: ${file}`);
    return args.length === 0
      || criteria.rules.includes(file.slice(0, -3))
      || criteria.tags.some(tag => route.tags?.includes(tag))
      || criteria.paths.some(path => route.paths?.some(pattern => matchesGlob(path, pattern)));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    for (const rule of selectRules(process.argv.slice(2))) console.log(`.agents/rulebook/${rule}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
