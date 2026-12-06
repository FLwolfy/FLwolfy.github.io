'use strict';

hexo.extend.helper.register('_work_cover', function(work, sample) {
    if (sample) return this.url_for(work.cover);
    const image = work.cover?.src || work.blocks.find(block => block.type === 'hero' && block.src)?.src ||
        work.blocks.find(block => block.type === 'video' && block.poster)?.poster;
    return image && this.url_for('works/' + work.slug + '/' + image);
});
