const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const permalinkPattern = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)+$/;

function readPosts(root, taxonomy) {
  const dir = path.join(root, 'blog');
  const routes = new Set();
  return fs.readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(entry => {
    const slug = entry.name;
    const file = `blog/${slug}/index.md`;
    const source = path.join(root, file);
    if (!slugPattern.test(slug)) throw new Error(`${file}: invalid post folder name`);
    const raw = fs.readFileSync(source, 'utf8');
    const header = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!header) throw new Error(`${file}: expected YAML front matter`);
    let meta;
    try { meta = yaml.load(header[1]); }
    catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
    if (!meta || typeof meta.title !== 'string' || !meta.title.trim()) throw new Error(`${file}: title must be non-empty`);
    taxonomy.validatePost(meta, file);
    const { permalink = `/blog/${slug}/`, draft = false, ...frontMatter } = meta;
    if (!permalinkPattern.test(permalink) || routes.has(permalink)) throw new Error(`${file}: invalid or duplicate permalink "${permalink}"`);
    if (typeof draft !== 'boolean') throw new Error(`${file}: draft must be a boolean`);
    routes.add(permalink);
    return { slug, source, frontMatter, body: raw.slice(header[0].length), draft, route: permalink.slice(1, -1) };
  });
}

function publishedAssetPath(slug, url, root = '/') {
  const base = new URL(`${root}images/post/${slug}/`, 'https://site.invalid');
  const parsed = new URL(url.slice('assets/'.length), base);
  if (parsed.origin !== base.origin || !parsed.pathname.startsWith(base.pathname)) throw new Error(`blog/${slug}/index.md: asset escapes its folder: ${url}`);
  return parsed.pathname + parsed.search + parsed.hash;
}

function stagePost(post, destination, config) {
  const { slug, frontMatter, route, draft, source, body } = post;
  const posts = draft ? '_drafts' : '_posts';
  const output = path.join(destination, posts, `${route}.md`);
  const assets = path.join(path.dirname(source), 'assets');
  const cover = frontMatter.cover;
  if (typeof cover === 'string' && cover.startsWith('assets/')) {
    frontMatter.cover = publishedAssetPath(slug, cover, config.root);
  }
  frontMatter.contentAssetSlug = slug;
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, `---\n${yaml.dump(frontMatter, { lineWidth: -1 })}---\n${body}`);
  const { atime, mtime } = fs.statSync(source);
  fs.utimesSync(output, atime, mtime);
  if (fs.existsSync(assets)) {
    const target = path.join(destination, 'images/post', slug);
    if (fs.existsSync(target)) throw new Error(`blog/${slug}/assets: conflicts with static site assets`);
    fs.cpSync(assets, target, { recursive: true, preserveTimestamps: true });
  }
}

module.exports = { readPosts, publishedAssetPath, stagePost };
