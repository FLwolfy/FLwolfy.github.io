'use strict';
const { createHash } = require('node:crypto');
const { escapeHTML, stripHTML, url_for } = require('hexo-util');
const { DomUtils, parseDocument } = require('htmlparser2');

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
        preview: post.duration ? undefined : url_for.call(context, previewPath(post.path) + '?v=' + version),
        sticky: post.duration && post.sticky === true ? true : undefined,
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

function previewPath(path) {
    const key = createHash('sha256').update(path).digest('hex').slice(0, 20);
    return 'wheel/previews/' + key + '/index.html';
}

function previewBlocks(content) {
    const document = parseDocument(content);
    for (const element of DomUtils.findAll(node =>
        node.name === 'a' && /^h[1-6]$/.test(node.parent?.name) &&
            /(?:^|\s)(?:anchor|headerlink)(?:\s|$)/.test(node.attribs.class || ''), document.children)) {
        DomUtils.removeElement(element);
    }
    const blocks = [];
    let remaining = 4200;
    let markup = 32000;
    for (const node of document.children) {
        const text = DomUtils.innerText(node).trim();
        if (!text && !DomUtils.isTag(node)) continue;
        const html = DomUtils.getOuterHTML(node, { encodeEntities: 'utf8' });
        if (node.type === 'text' || text.length > remaining || html.length > markup) {
            if (text && node.type !== 'script' && node.type !== 'style') {
                blocks.push('<p>' + escapeHTML(text.slice(0, Math.min(remaining, Math.floor(markup / 6)))) + '</p>');
            }
            if (text.length > remaining || html.length > markup) break;
        } else {
            blocks.push(html);
        }
        markup -= html.length;
        remaining -= text.length;
        if (remaining <= 0 || markup <= 0 || blocks.length >= 36) break;
    }
    return blocks;
}

hexo.extend.generator.register('wheel', ({ posts, pages }) => {
    if (!hexo.theme.config.widgets?.osuWheel) return [];
    const sorted = posts.sort('-date');
    return [
        { path: 'wheel/works.json', data: JSON.stringify(hexo.extend.helper.get('_works')(pages).map(metadata)) },
        { path: 'wheel/index.json', data: JSON.stringify(sorted.map(metadata)) },
        ...sorted.map(post => ({
            path: previewPath(post.path),
            layout: 'wheel-preview',
            data: { post, excerptHtml: previewBlocks(String(post.content || '')).join('') }
        }))
    ];
});
