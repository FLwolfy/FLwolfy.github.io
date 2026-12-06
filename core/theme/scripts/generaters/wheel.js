'use strict';
const { createHash } = require('node:crypto');
const { escapeHTML, stripHTML, url_for } = require('hexo-util');

let version;
hexo.extend.filter.register('before_generate', () => {
    version = Date.now().toString(36);
});
hexo.extend.helper.register('_wheel_version', () => version);

function metadata(post) {
    const context = { config: hexo.config, page: {} };
    const helpers = hexo.extend.helper;
    const { awl, wpm } = hexo.config.symbols_count_time;
    const key = createHash('sha256').update(post.path).digest('hex').slice(0, 20);
    const cover = post.cover || post.photos?.[0];
    return {
        href: url_for.call(context, post.link || post.path),
        preview: url_for.call(context, 'wheel/previews/' + key + '.json'),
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

function previewBlocks(content) {
    const blocks = [];
    let remaining = 4200;
    const pattern = /<(p|h[1-6]|ul|ol|blockquote|pre|table|figure)\b[^>]*>[\s\S]*?<\/\1>/gi;
    for (const [block] of content.matchAll(pattern)) {
        const text = stripHTML(block).trim();
        if (!text) continue;
        if (block.length > 32000 || text.length > remaining) {
            blocks.push('<p>' + escapeHTML(text.slice(0, remaining)) + '</p>');
            if (text.length >= remaining) break;
        } else {
            blocks.push(block);
        }
        remaining -= text.length;
        if (remaining <= 0 || blocks.length >= 36) break;
    }
    return blocks.length ? blocks : ['<p>' + escapeHTML(stripHTML(content).slice(0, remaining)) + '</p>'];
}

hexo.extend.generator.register('wheel', ({ posts, pages }) => {
    if (!hexo.theme.config.widgets?.osuWheel) return [];
    const routes = [];
    const entryFor = post => {
        const entry = metadata(post);
        routes.push({ path: 'wheel/previews/' + entry.preview.split('/').pop(), data: JSON.stringify(previewBlocks(String(post.content || ''))) });
        return entry;
    };
    const index = posts.sort('-date').map(entryFor);
    routes.push({ path: 'wheel/works.json', data: JSON.stringify(hexo.extend.helper.get('_works')(pages).map(entryFor)) });
    routes.push({ path: 'wheel/index.json', data: JSON.stringify(index) });
    return routes;
});
