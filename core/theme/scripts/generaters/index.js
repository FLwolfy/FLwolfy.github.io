'use strict';
const pagination = require('hexo-pagination');

hexo.config.index_generator = Object.assign({
    per_page: hexo.config.per_page ?? 10,
    order_by: '-date'
}, hexo.config.index_generator);

hexo.extend.generator.register('index', ({ posts }) => {
    const { index_generator: config, pagination_dir: paginationDir } = hexo.config;
    const all = posts.sort(config.order_by);
    const sticky = all.find({ sticky: true });
    const regular = all.find({ sticky: { $in: [false, undefined] } });
    const path = config.path || '';
    const data = { __index: true, sticky, wheelPosts: posts.sort('-date'), sidebar: false };
    if (!regular.length) return [{ path, layout: 'index', data: { ...data, current: 1 } }];
    return pagination(path, regular, {
        perPage: config.per_page,
        layout: 'index',
        format: (paginationDir || 'page') + '/%d/',
        data
    });
});
