hexo.extend.filter.register('after_render:html', function(str, data) {
  if (!str.includes('</body>')) return str;

  const inject = `
<script>
  // ======================================================
  // 创建全局 siteData 对象
  // ======================================================
  window.siteData = window.createReactiveObject({
    categories: ${JSON.stringify(hexo.database.model('Category').toArray().map(c => ({ name: c.name, count: c.length })))},
    tags: ${JSON.stringify(hexo.database.model('Tag').toArray().map(t => ({ name: t.name, count: t.length })))},
    dates: ${JSON.stringify(hexo.database.model('Post').toArray().reduce((acc, p) => (acc[p.date.format('YYYY-MM-DD')] = (acc[p.date.format('YYYY-MM-DD')]||0)+1, acc), {}))},
  });
</script>
`;

  return str.replace('</body>', inject + '\n</body>');
});
