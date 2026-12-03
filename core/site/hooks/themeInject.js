hexo.extend.filter.register('theme_inject', function(injects) {
  for (const name of ['binft', 'fish', 'sakura', 'track', 'siteData']) {
    injects.bodyEnd.file(name, `core/site/layout/${name}.pug`, {}, { cache: name === 'siteData' });
  }
});
