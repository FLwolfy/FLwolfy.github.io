import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tokens = new Set(['_colors.styl', '_scale.styl', '_variables.styl']);
const ignored = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const length = /(?<![\w.#-])-?(?:\d*\.)?\d+(?:rpx|rem|px|em|ex|cap|ch|ic|lh|rlh|(?:[sld]?v)(?:w|h|i|b|min|max)|cm|mm|q|in|pc|pt|cq(?:w|h|i|b|min|max))\b/gi;
const color = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|(?<![\w-])(?:black|white|red|green|blue|gray|grey|orange|yellow|purple|pink|silver|navy|teal|lime|aqua|fuchsia|maroon|olive|rebeccapurple)(?![\w-])/gi;

export function violations(source) {
  return source.replace(ignored, match => match.replace(/[^\n]/g, ' ')).split('\n')
    .flatMap((line, index) => {
      const values = line.match(/^\s*(?:\$[\w-]+\s*=|[\w-]+\s*:(?!:))(.+)/)?.[1] || '';
      return [...line.matchAll(length), ...values.matchAll(color)]
        .map(match => ({ line: index + 1, value: match[0] }));
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const theme = resolve(root, 'core/theme/source/css');
  const exemptions = new Set([...tokens].map(file => resolve(theme, file)));
  const roots = [theme, resolve(root, 'core/site/static/css'), resolve(root, 'core/site/static/_data')].filter(existsSync);
  const files = roots.flatMap(dir => readdirSync(dir, { recursive: true })
    .map(file => resolve(dir, file)))
    .filter(file => /\.(styl|css)$/.test(file) && !exemptions.has(file));
  let count = 0;
  for (const file of files) {
    for (const { line, value } of violations(readFileSync(file, 'utf8'))) {
      console.error(`${relative(root, file)}:${line}: use a style token instead of ${value}`);
      count++;
    }
  }
  if (count) process.exitCode = 1;
  else console.log(`Style token check: ${files.length} theme and site stylesheets checked`);
}
