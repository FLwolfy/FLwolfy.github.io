'use strict';
const yaml = require('js-yaml');
function postMedia(args, content) {
    if (!args[0] || !content) {
        return;
    }
    const list = yaml.load(content);
    switch(args[0]){
        case 'video':
            return `<div class="media-container"><div class="player" data-type="${args[0]}" src='${JSON.stringify(list)}'></div></div>`;
    }
}
hexo.extend.tag.register('media', postMedia, {
    ends: true
});
