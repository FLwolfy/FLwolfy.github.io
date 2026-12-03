const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const blockTypes = new Set(['hero', 'split', 'gallery', 'video', 'text', 'links']);
const nonempty = value => typeof value === 'string' && value.trim();

function readYaml(root, file) {
  try { return yaml.load(fs.readFileSync(path.join(root, file), 'utf8')); }
  catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
}

function readPersonal(root) {
  const cv = readYaml(root, 'cv/cv.yml');
  if (!nonempty(cv?.name)) throw new Error('cv/cv.yml: name must be non-empty');
  const works = fs.readdirSync(path.join(root, 'works'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(({ name: slug }) => {
      const file = `works/${slug}/work.yml`;
      const work = readYaml(root, file);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${file}: invalid work folder name`);
      if (!nonempty(work?.title)) throw new Error(`${file}: title must be non-empty`);
      if (!Array.isArray(work.blocks) || !work.blocks.length) throw new Error(`${file}: blocks must be a non-empty list`);
      work.blocks.forEach((block, index) => {
        if (!blockTypes.has(block?.type)) throw new Error(`${file}: blocks[${index}].type is unsupported`);
      });
      return { ...work, slug };
    });
  return { cv, works };
}

module.exports = { readYaml, readPersonal };
