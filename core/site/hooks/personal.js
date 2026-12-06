const { activityRows, ridgePaths } = require('../../content/ridge.cjs');

let publicationMountains;
hexo.extend.helper.register('_publication_mountains', section => publicationMountains?.[section] || []);

function personalPages({ works }) {
  return [
    { path: 'index.html', layout: 'landing' },
    { path: 'works/index.html', layout: 'works' },
    ...works.map(work => ({
      path: `works/${work.slug}/index.html`, layout: 'work', title: work.title,
      description: work.summary, work
    })),
  ];
}

hexo.extend.generator.register('personal', async ({ data, posts }) => {
  const { ridge, ...home } = data.home;
  const mountains = ridge ? ridgePaths(ridge.rows, ridge.since) : [];
  const now = new Date();
  const worksDates = data.works.length ? data.works.flatMap(work => work.date ? [work.date] : []) :
    (data.worksFilm?.samples || []).map((_, index) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth(),
      now.getUTCDate() - 2 - (index % 20) * 7, (index * 5 + 8) % 24));
  const publicationRidge = dates => {
    const { rows, since } = activityRows(dates, now);
    return ridgePaths(rows, since);
  };
  publicationMountains = {
    blog: publicationRidge(posts.map(post => post.date)),
    works: publicationRidge(worksDates),
  };
  const pages = personalPages(data);
  return Promise.all(pages.map(async ({ path, layout, work, title, description }) => {
    if (work) {
      const blocks = await Promise.all(work.blocks.map(async block => block.note == null ? block : {
        ...block, html: await hexo.render.render({ text: block.note, engine: 'md' })
      }));
      work = { ...work, blocks };
    }
    return {
      path, layout,
      data: {
        title, description, work, sidebar: false,
        ...(layout === 'landing' && { title: home.title, landingOnly: true, home, mountains }),
        ...(layout === 'works' && { worksList: true }),
        ...((layout === 'works' || layout === 'work') && data.worksFilm && { worksFilm: data.worksFilm }),
      },
    };
  }));
});

hexo.extend.filter.register('before_generate', () => {
  hexo.extend.generator.register('baidusitemap', ({ posts, data }) => {
    const origin = new URL(hexo.config.url);
    const urls = [
      ...personalPages(data).map(({ path }) => ({ path })),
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
