const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');
const { readYaml, readWorks, readHome, readRidge } = require('./personal');
const { createTaxonomy } = require('./taxonomy');
const { readPosts, stagePost } = require('./posts');

function stage(root) {
  const generated = path.join(root, 'core/.generated');
  const source = path.join(generated, 'source');
  const stageSource = path.join(generated, 'source-next');
  const config = readYaml(root, 'core/config/site.yml');
  const taxonomy = createTaxonomy(readYaml(root, 'blog/taxonomy.yml'));
  const posts = readPosts(root, taxonomy);
  const works = readWorks(root);
  const home = readHome(root);
  const ridge = home.mountains ? readRidge(root) : null;
  config.theme_config = readYaml(root, 'core/config/theme.yml');
  config.theme_config.alternate = home.title;
  Object.assign(config, taxonomy.config());

  fs.rmSync(stageSource, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'core/site/static'), stageSource, { recursive: true, preserveTimestamps: true });
  for (const post of posts) stagePost(post, stageSource, config);
  fs.writeFileSync(path.join(stageSource, '_data/works.json'), JSON.stringify(works));
  fs.writeFileSync(path.join(stageSource, '_data/home.json'), JSON.stringify({ ...home, ridge }));
  if (home.background) {
    for (const asset of new Set([home.background.light, home.background.dark])) {
      const destination = path.join(stageSource, 'home', asset);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(path.join(root, 'home', asset), destination);
    }
  }
  for (const { slug } of works) {
    const folder = `works/${slug}`;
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
