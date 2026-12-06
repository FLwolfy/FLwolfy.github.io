const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reservedSlugs = new Set(['archives', 'categories', 'page', 'tags']);

function flatLabels(value, field, file) {
  const labels = value == null ? [] : Array.isArray(value) ? value : [value];
  if (labels.some(label => typeof label !== 'string' || !label || label !== label.trim() || label in Object.prototype)) {
    throw new Error(`${file}: ${field} must contain flat, non-empty labels`);
  }
  return [...new Set(labels)];
}

function readPosts(root) {
  return readMarkdown(root, 'blog');
}

function readMarkdown(root, section) {
  const dir = path.join(root, section);
  return fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(entry => {
    const slug = entry.name;
    const file = `${section}/${slug}/index.md`;
    const source = path.join(root, file);
    if (!slugPattern.test(slug) || reservedSlugs.has(slug)) throw new Error(`${file}: invalid or reserved post folder name`);
    const raw = fs.readFileSync(source, 'utf8');
    const header = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!header) throw new Error(`${file}: expected YAML front matter`);
    let meta;
    try { meta = yaml.load(header[1]); }
    catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
    if (!meta || typeof meta.title !== 'string' || !meta.title.trim()) throw new Error(`${file}: title must be non-empty`);
    if (Object.hasOwn(meta, 'permalink')) throw new Error(`${file}: permalink is derived from the post folder name`);
    const { draft = false, category, categories, tag, tags, ...frontMatter } = meta;
    frontMatter.categories = flatLabels(categories ?? category, 'categories', file);
    frontMatter.tags = flatLabels(tags ?? tag, 'tags', file);
    if (typeof draft !== 'boolean') throw new Error(`${file}: draft must be a boolean`);
    return { slug, source, frontMatter, body: raw.slice(header[0].length), draft, route: `${section}/${slug}` };
  });
}

function publishedAssetPath(slug, url, root = '/', section = 'blog') {
  const base = new URL(`${root}${section}/${slug}/assets/`, 'https://site.invalid');
  const parsed = new URL(url.slice('assets/'.length), base);
  if (parsed.origin !== base.origin || !parsed.pathname.startsWith(base.pathname)) throw new Error(`${section}/${slug}/index.md: asset escapes its folder: ${url}`);
  return parsed.pathname + parsed.search + parsed.hash;
}

function stagePost(post, destination, config, section = 'blog') {
  const { slug, frontMatter, route, draft, source, body } = post;
  const posts = draft ? '_drafts' : '_posts';
  const output = path.join(destination, section === 'blog' ? path.join(posts, `${route}.md`) : `${route}/index.md`);
  const assets = path.join(path.dirname(source), 'assets');
  const cover = frontMatter.cover;
  if (typeof cover === 'string' && cover.startsWith('assets/')) {
    frontMatter.cover = publishedAssetPath(slug, cover, config.root, section);
  }
  frontMatter.contentAssetSlug = slug;
  if (section !== 'blog') frontMatter.contentAssetSection = section;
  fs.mkdirSync(path.dirname(output), { recursive: true });
  // Hexo treats a plain category list as one ancestor chain.
  const hexoMeta = section === 'blog' ? { ...frontMatter, categories: frontMatter.categories.map(label => [label]) } : frontMatter;
  fs.writeFileSync(output, `---\n${yaml.dump(hexoMeta, { lineWidth: -1 })}---\n${body}`);
  const { atime, mtime } = fs.statSync(source);
  fs.utimesSync(output, atime, mtime);
  if (fs.existsSync(assets)) {
    const target = path.join(destination, route, 'assets');
    if (fs.existsSync(target)) throw new Error(`${section}/${slug}/assets: conflicts with static site assets`);
    fs.cpSync(assets, target, { recursive: true, preserveTimestamps: true });
  }
}

module.exports = { readMarkdown, readPosts, publishedAssetPath, stagePost };
