const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');
const { readYaml, readPersonal } = require('./personal');
const { createTaxonomy } = require('./taxonomy');
const { readPosts, stagePost } = require('./posts');

function stage(root) {
  const generated = path.join(root, 'core/.generated');
  const source = path.join(generated, 'source');
  const stageSource = path.join(generated, 'source-next');
  const config = readYaml(root, 'core/config/site.yml');
  const taxonomy = createTaxonomy(readYaml(root, 'blog/taxonomy.yml'));
  const posts = readPosts(root, taxonomy);
  const { cv, works } = readPersonal(root);
  config.theme_config = readYaml(root, 'core/config/theme.yml');
  Object.assign(config, taxonomy.config());

  fs.rmSync(stageSource, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'core/site/static'), stageSource, { recursive: true, preserveTimestamps: true });
  for (const post of posts) stagePost(post, stageSource, config);
  fs.writeFileSync(path.join(stageSource, '_data/cv.json'), JSON.stringify(cv));
  fs.writeFileSync(path.join(stageSource, '_data/works.json'), JSON.stringify(works));
  for (const folder of ['cv', ...works.map(work => `works/${work.slug}`)]) {
    const assets = path.join(root, folder, 'assets');
    if (fs.existsSync(assets)) {
      fs.cpSync(assets, path.join(stageSource, folder, 'assets'), { recursive: true, preserveTimestamps: true });
    }
  }
  fs.rmSync(source, { recursive: true, force: true });
  fs.renameSync(stageSource, source);
  fs.writeFileSync(path.join(generated, 'site.yml'), yaml.dump(config, { lineWidth: -1 }));
  return config;
}

module.exports = { stage };
