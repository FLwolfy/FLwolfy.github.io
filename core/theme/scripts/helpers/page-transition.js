const { readFileSync } = require('node:fs');
const { join } = require('node:path');

let loaderStyles;
hexo.extend.filter.register('before_generate', async () => {
    if (!hexo.theme.config.widgets.pageTransition) return;
    const path = join(hexo.theme_dir, 'source/css/_page-transition-loader.styl');
    loaderStyles = await hexo.render.render({ path, text: readFileSync(path, 'utf8') });
});
hexo.extend.helper.register('_page_transition_styles', () => loaderStyles);
