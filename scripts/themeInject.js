hexo.extend.filter.register('theme_inject', function(injects) {
  injects.bodyEnd.file('binft', 'layout/binft.pug', {}, { cache: false });
  injects.bodyEnd.file('fish', 'layout/fish.pug', {}, { cache: false });
  injects.bodyEnd.file('live2d', 'layout/live2d.pug', {}, { cache: false });
  injects.bodyEnd.file('sakura', 'layout/sakura.pug', {}, { cache: false });
  injects.bodyEnd.file('tagCloud3d', 'layout/tagCloud3d.pug', {}, { cache: false });
  injects.bodyEnd.file('track', 'layout/track.pug', {}, { cache: false });
  injects.head.file('autoZh', 'layout/auto-zh.pug', {}, { cache: false });
  injects.bodyEnd.file('pagefindZhBridge', 'layout/pagefind-zh-bridge.pug', {}, { cache: false });
});
