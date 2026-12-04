const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');

let loaderStyles, scriptVersion;
hexo.extend.filter.register('before_generate', async () => {
    const path = join(hexo.theme_dir, 'source/css/_page-transition-loader.styl');
    if (hexo.theme.config.widgets.pageTransition) {
        const script = readFileSync(join(hexo.theme_dir, 'source/js/page-transition.js'));
        scriptVersion = createHash('sha256').update(script).digest('hex').slice(0, 12);
    }
    loaderStyles = await hexo.render.render({ path, text: readFileSync(path, 'utf8') });
});
hexo.extend.helper.register('_page_transition_styles', () => loaderStyles);
hexo.extend.helper.register('_page_transition_version', () => scriptVersion);
