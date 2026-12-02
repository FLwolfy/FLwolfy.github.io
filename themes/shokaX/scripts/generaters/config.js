'use strict';
const { deepMerge } = require('hexo-util');
const fs = require('node:fs/promises');
const path = require('path');
hexo.extend.filter.register('before_generate', async ()=>{
    const data = hexo.locals.get('data') || {};
    if (data.languages) {
        const { i18n } = hexo.theme;
        const mergeLang = (lang)=>{
            if (data.languages[lang]) {
                i18n.set(lang, deepMerge(i18n.get([
                    lang
                ]), data.languages[lang]));
            }
        };
        for (const lang of [
            'en',
            'ja',
            'zh-CN',
            'zh-HK',
            'zh-TW'
        ]){
            mergeLang(lang);
        }
    }
    hexo.theme.config.style = {};
    for (const style of [
        'iconfont',
        'colors',
        'custom'
    ]){
        const custom_file = path.join(hexo.source_dir, '_data', style + '.styl');
        try {
            await fs.readFile(custom_file);
            hexo.theme.config.style[style] = path.resolve(hexo.base_dir, custom_file);
        } catch  {}
    }
    hexo.theme.config.image_list = data.images || [];
    if (data.images_index && data.images_index.length > 0) {
        hexo.theme.config.index_images = data.images_index;
    } else {
        hexo.theme.config.index_images = [];
    }
});
