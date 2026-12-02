hexo.extend.filter.register('after_post_render', function(data) {
  // 在带有 class "note" 的段落前添加粉色圆点符号
  data.content = data.content.replace(/<p[^>]*class="[^"]*\bnote\b[^"]*"[^>]*>([\s\S]*?)<\/p>/gi, (match, inner) => {
    const lines = inner.split(/<br\s*\/?>/i);
    const newLines = lines.map(line => `<span class="pink">◉</span> ${line}`);
    return match.replace(inner, newLines.join('<br>'));
  });

  return data;
});
