const injects = require('./lib/injects');

hexo.on('generateBefore', () => injects(hexo));
