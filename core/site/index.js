const { join } = require('node:path');
const { publishedAssetPath } = require('../content/posts');

for (const name of ['echarts', 'noteBulletPoint', 'siteData', 'themeInject', 'personal']) {
  await hexo.loadPlugin(join(__dirname, 'hooks', `${name}.js`));
}

hexo.extend.filter.register('stylus:renderer', style => {
  style.include(join(hexo.theme_dir, 'source/css'));
});

hexo.extend.filter.register('after_post_render', data => {
  if (!data.contentAssetSlug) return data;
  data.content = data.content.replace(/<[a-z][^<>]*>/gi, tag =>
    tag.replace(/(\s(?:src|href)=)(["'])(assets\/[^"']+)\2/gi, (_, attr, quote, url) =>
      attr + quote + publishedAssetPath(data.contentAssetSlug, url, hexo.config.root) + quote));
  return data;
}, 1);
