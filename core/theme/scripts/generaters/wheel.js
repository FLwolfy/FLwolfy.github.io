'use strict';
const { stripHTML, url_for } = require('hexo-util');

let version;
hexo.extend.filter.register('before_generate', () => {
    version = Date.now().toString(36);
});
hexo.extend.helper.register('_wheel_version', () => version);

function metadata(post) {
    const context = { config: hexo.config, page: {} };
    const helpers = hexo.extend.helper;
    const { awl, wpm } = hexo.config.symbols_count_time;
    const cover = post.cover || post.photos?.[0];
    return {
        href: url_for.call(context, post.link || post.path),
        preview: post.duration ? undefined : url_for.call(context, post.path),
        cover: cover ? helpers.get('_image_url').call(context, cover, post.path) : '',
        title: post.title,
        description: (stripHTML(String(post.description || '')).trim() ||
            stripHTML(String(post.excerpt || '')).trim()).slice(0, 420),
        author: post.author || hexo.config.author,
        groups: post.duration ? post.categories : post.categories.toArray().map(item => item.name),
        tags: post.duration ? post.tags : post.tags.toArray().map(item => item.name),
        date: post.workSortDate || post.date.toISOString(),
        dateLabel: post.duration || helpers.get('date').call(context, post.date),
        minutes: Math.max(1, Math.round((post.length || post._content?.length || 0) / (awl * wpm))),
        symbols: helpers.get('symbolsCount')(post)
    };
}

hexo.extend.helper.register('_wheel_seed', posts => {
    const middle = Math.floor(posts.length / 2);
    return JSON.stringify((posts[0]?.duration ? posts : posts.slice(Math.max(0, middle - 16), middle + 17)).map(metadata)).replace(/</g, '\\u003c');
});

hexo.extend.generator.register('wheel', ({ posts, pages }) => {
    if (!hexo.theme.config.widgets?.osuWheel) return [];
    return [
        { path: 'wheel/works.json', data: JSON.stringify(hexo.extend.helper.get('_works')(pages).map(metadata)) },
        { path: 'wheel/index.json', data: JSON.stringify(posts.sort('-date').map(metadata)) }
    ];
});
