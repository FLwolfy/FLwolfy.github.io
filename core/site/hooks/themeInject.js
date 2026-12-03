hexo.extend.filter.register('theme_inject', function(injects) {
  injects.head.file('binft', 'core/site/layout/binft.pug');
  for (const name of ['fish', 'sakura', 'track', 'siteData']) {
    injects.bodyEnd.file(name, `core/site/layout/${name}.pug`, {}, { cache: name === 'siteData' });
  }
});
