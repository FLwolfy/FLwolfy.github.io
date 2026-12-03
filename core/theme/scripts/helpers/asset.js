const theme_env = require('../../package.json');
const { htmlTag, url_for, stripHTML } = require('hexo-util');
hexo.extend.helper.register('_safedump', (source)=>{
    return JSON.stringify(source);
});
hexo.extend.helper.register('hexo_env', function(type) {
    return this.env[type];
});
hexo.extend.helper.register('theme_env', function(type) {
    return theme_env[type];
});
hexo.extend.helper.register('_vendor_font', ()=>{
    const config = hexo.theme.config.font;
    if (!config || !config.enable) return '';
    const fontDisplay = '&display=swap';
    const fontSubset = '&subset=latin,latin-ext';
    const fontStyles = ':400,400italic,700,700italic';
    const fontHost = 'https://fonts.googleapis.com';
    let fontFamilies = [
        'global',
        'logo',
        'title',
        'headings',
        'posts',
        'codes'
    ].map((item)=>{
        if (config[item] && config[item].family && config[item].external) {
            return config[item].family + fontStyles;
        }
        return '';
    });
    fontFamilies = fontFamilies.filter((item)=>item !== '');
    fontFamilies = [
        ...new Set(fontFamilies)
    ];
    fontFamilies = fontFamilies.join('|');
    return fontFamilies ? htmlTag('link', {
        rel: 'stylesheet',
        href: `${fontHost}/css?family=${fontFamilies.concat(fontDisplay, fontSubset)}`,
        media: 'none',
        onload: "this.media='all'"
    }) : '';
});
hexo.extend.helper.register('_css', function(...urls) {
    const { statics, css } = hexo.theme.config;
    return urls.map((url)=>htmlTag('link', {
            rel: 'stylesheet',
            href: url_for.call(this, `${statics}${css}/${url}?v=${theme_env.version}`)
        }), '').join('');
});
hexo.extend.helper.register('_js', function(...urls) {
    const { statics, js } = hexo.theme.config;
    return urls.map((url)=>htmlTag('script', {
            src: url_for.call(this, `${statics}${js}/${url}?v=${theme_env.version}`),
            type: 'module',
            fetchpriority: 'high',
            defer: true
        }, '')).join('');
});
hexo.extend.helper.register('_striptags', function(data) {
    return stripHTML(data);
});
hexo.extend.helper.register('_truncate', function(data, end) {
    return data.substring(0, end);
});
