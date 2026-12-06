const { ridgePaths } = require('../../content/ridge.cjs');

function works(pages) {
  return pages.toArray().filter(page => page.layout === 'work').sort((a, b) =>
    b.workSortDate.localeCompare(a.workSortDate) || a.title.localeCompare(b.title));
}

function personalPages() {
  return [
    { path: 'index.html', layout: 'landing' },
    { path: 'works/index.html', layout: 'works' },
  ];
}

hexo.extend.helper.register('_works', works);

hexo.extend.generator.register('personal', ({ data }) => {
  const { ridge, ...home } = data.home;
  const mountains = ridge ? ridgePaths(ridge.rows, ridge.since) : [];
  return personalPages().map(({ path, layout }) => ({
    path, layout,
    data: layout === 'landing' ? { title: home.title, landingOnly: true, home, mountains, sidebar: false } :
      { worksList: true, sidebar: false }
  }));
});

hexo.extend.filter.register('before_generate', () => {
  hexo.extend.generator.register('baidusitemap', ({ posts, pages }) => {
    const origin = new URL(hexo.config.url);
    const urls = [
      ...personalPages(),
      ...works(pages),
      { path: hexo.config.index_generator.path },
      ...posts.toArray().filter(post => post.baidusitemap !== false),
    ].map(({ path, updated }) => {
      const url = new URL(path.replace(/(^|\/)index\.html$/, '$1'), origin.href.replace(/\/?$/, '/'));
      const lastmod = updated?.toISOString()?.slice(0, 10);
      return `  <url><loc>${url.href.replaceAll('&', '&amp;')}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
    });
    return {
      path: hexo.config.baidusitemap.path,
      data: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
    };
  });
});
