/*! Portions from next-theme/hexo-theme-next, AGPL-3.0-or-later. */
const fs = require('node:fs');
const path = require('node:path');
const points = require('./injects-point');
const defaultExtname = '.pug';
class StylusInject {
    files;
    base_dir;
    constructor(base_dir){
        this.base_dir = base_dir;
        this.files = [];
    }
    push(file) {
        this.files.push(path.resolve(this.base_dir, file));
    }
}
class ViewInject {
    base_dir;
    raws;
    constructor(base_dir){
        this.base_dir = base_dir;
        this.raws = [];
    }
    raw(name, raw, ...args) {
        if (path.extname(name) === '') {
            name += defaultExtname;
        }
        this.raws.push({
            name,
            raw,
            args
        });
    }
    file(name, file, ...args) {
        if (path.extname(name) === '') {
            name += path.extname(file);
        }
        this.raw(name, fs.readFileSync(path.resolve(this.base_dir, file), 'utf8'), ...args);
    }
}
function initInject(base_dir) {
    const injects = {};
    points.styles.forEach((item)=>{
        injects[item] = new StylusInject(base_dir);
    });
    points.views.forEach((item)=>{
        injects[item] = new ViewInject(base_dir);
    });
    return injects;
}
module.exports = (hexo)=>{
    const injects = initInject(hexo.base_dir);
    hexo.execFilterSync('theme_inject', injects);
    hexo.theme.config.injects = {};
    points.styles.forEach((type)=>{
        hexo.theme.config.injects[type] = injects[type].files;
    });
    points.views.forEach((type)=>{
        const configs = Object.create(null);
        hexo.theme.config.injects[type] = [];
        injects[type].raws.forEach((injectObj, index)=>{
            const name = `inject/${type}/${injectObj.name}`;
            hexo.theme.setView(name, injectObj.raw);
            configs[name] = {
                layout: name,
                locals: injectObj.args[0],
                options: injectObj.args[1],
                order: injectObj.args[2] || index
            };
        });
        hexo.theme.config.injects[type] = Object.values(configs).sort((x, y)=>x.order - y.order);
    });
};
