const fs = require('node:fs');
const path = require('node:path');
const { Parser } = require('htmlparser2');

const indexFile = pathname => pathname.replace(/^\//, '') + 'index.html';
const escapeAttribute = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function blogRedirects(legacyRoutes) {
  const routes = { ...legacyRoutes };
  for (const [previous, next] of Object.entries(legacyRoutes)) {
    if (/^\/blog\/(archives|categories|tags)\//.test(next)) {
      routes[previous] = routes[next] = '/blog/';
    }
  }
  return routes;
}

function redirectPage(destination, origin) {
  const href = escapeAttribute(destination);
  const scriptUrl = JSON.stringify(destination).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${href}">
<link rel="canonical" href="${escapeAttribute(new URL(destination, origin).href)}">
<title>Page moved</title>
<script>location.replace(${scriptUrl} + location.search + location.hash)</script>
<a href="${href}">Continue to the new address</a>
</html>
`;
}

function linkErrors(html, source, origin, files, redirects) {
  const sourceUrl = new URL('/' + source.replace(/(^|\/)index\.html$/, '$1'), origin);
  const errors = new Set();
  new Parser({
    onopentag(_name, { href }) {
      if (href === undefined) return;
      let url, pathname;
      try {
        url = new URL(href, sourceUrl);
        if (url.origin !== sourceUrl.origin) return;
        pathname = decodeURIComponent(url.pathname).slice(1);
      } catch {
        errors.add(`${source}: invalid href "${href}"`);
        return;
      }
      const target = files.has(pathname) ? pathname : path.posix.join(pathname, 'index.html');
      if (redirects.has(target)) errors.add(`${source}: href "${href}" points to a redirect`);
      else if (!files.has(target)) errors.add(`${source}: href "${href}" points to a missing file`);
    }
  }).end(html);
  return [...errors];
}

function finishBlogOutput(publicDir, config, legacyRoutes) {
  legacyRoutes = blogRedirects(legacyRoutes);
  const output = filename => path.join(publicDir, filename);
  const files = new Set(fs.readdirSync(publicDir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(publicDir, path.join(entry.parentPath, entry.name))));
  const redirects = new Set(Object.keys(legacyRoutes).map(indexFile));
  for (const [previous, next] of Object.entries(legacyRoutes)) {
    if (files.has(indexFile(previous))) throw new Error(`Legacy blog route would overwrite ${previous}`);
    if (!files.has(indexFile(next))) throw new Error(`Legacy blog route ${previous} has no destination at ${next}`);
  }

  const feedAliases = Object.values(config.feed).filter(feed => feed?.enable).map(({ output }) => output);
  for (const feed of feedAliases) {
    const alias = path.posix.basename(feed);
    if (!files.has(feed) || files.has(alias)) throw new Error(`Cannot publish feed alias ${alias} for ${feed}`);
    files.add(alias);
  }

  const pages = [...files].filter(file => file.endsWith('.html'));
  const errors = pages.flatMap(file => linkErrors(fs.readFileSync(output(file), 'utf8'), file, config.url, files, redirects));
  if (errors.length) throw new Error(`Invalid internal links:\n${errors.join('\n')}`);
  console.log(`Checked internal links in ${pages.length} HTML pages`);

  for (const feed of feedAliases) fs.copyFileSync(output(feed), output(path.posix.basename(feed)));
  for (const [previous, next] of Object.entries(legacyRoutes)) {
    const file = output(indexFile(previous));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, redirectPage(next, config.url));
  }
  console.log(`Published ${redirects.size} legacy redirects and ${feedAliases.length} feed aliases`);
}

module.exports = { blogRedirects, finishBlogOutput, linkErrors, redirectPage };
