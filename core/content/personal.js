const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const variants = {
  hero: ['full-bleed', 'framed'],
  split: ['media-left', 'media-right'],
  gallery: ['diptych', 'grid'],
  compare: ['side-by-side'],
  video: [],
  text: [],
  links: [],
};
const accents = ['plum', 'rose', 'aqua'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

function readYaml(root, file) {
  try { return yaml.load(fs.readFileSync(path.join(root, file), 'utf8')); }
  catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
}

function validator(root, file) {
  const fail = (field, message) => { throw new Error(`${file}: ${field} ${message}`); };
  const text = (value, field) => { if (!nonempty(value)) fail(field, 'must be non-empty text'); };
  const list = (value, field, check, min = 0) => {
    if (!Array.isArray(value) || value.length < min) fail(field, min ? `must contain at least ${min} entries` : 'must be a list');
    value.forEach((item, i) => check(item, `${field}[${i}]`));
  };
  const link = (item, field) => {
    text(item?.label, field + '.label');
    if (!/^(?:https?:\/\/[^\s]+|mailto:[^\s]+|\/(?!\/)[^\s\\]*)$/.test(item?.href ?? '')) fail(field + '.href', 'must be an HTTP, mailto or root-relative URL');
  };
  const local = (src, field, pattern) => {
    if (typeof src !== 'string' || !pattern.test(src)) fail(field, 'must name a supported local file');
    const full = path.join(root, path.dirname(file), src);
    if (!fs.lstatSync(full, { throwIfNoEntry: false })?.isFile()) fail(field, `does not exist: ${src}`);
    return full;
  };
  const asset = (src, field, extensions) => local(src, field,
    new RegExp(`^assets/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\\.(?:${extensions})$`, 'i'));
  const image = (item, field) => {
    asset(item?.src, field + '.src', 'avif|webp|png|jpe?g|gif');
    text(item?.alt, field + '.alt');
    if (item.caption != null) text(item.caption, field + '.caption');
  };
  return { fail, text, list, link, local, asset, image };
}

function readWork(root, slug) {
  const file = `works/${slug}/work.yml`;
  const { fail, text, list, link, local, asset, image } = validator(root, file);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail('folder', 'must be a lowercase URL slug');
  const work = readYaml(root, file);
  for (const field of ['title', 'summary', 'role', 'motif']) text(work?.[field], field);
  if (!['editorial', 'exhibit'].includes(work.layout)) fail('layout', 'must be editorial or exhibit');
  if (!accents.includes(work.accent)) fail('accent', 'must be plum, rose or aqua');
  if (work.featured != null && typeof work.featured !== 'boolean') fail('featured', 'must be a boolean');
  if (work.cover != null) image(work.cover, 'cover');
  list(work.tags, 'tags', text, 1);
  if (new Set(work.tags).size !== work.tags.length) fail('tags', 'must not repeat');
  list(work.blocks, 'blocks', (block, field) => {
    if (!Object.hasOwn(variants, block?.type)) fail(field + '.type', 'is unsupported');
    if (block.variant != null && !variants[block.type].includes(block.variant)) fail(field + '.variant', 'is unsupported for this block');
    if (block.title != null) text(block.title, field + '.title');
    switch (block.type) {
      case 'hero':
        if (block.src != null) image(block, field);
        else text(block.caption, field + '.caption');
        break;
      case 'split':
        text(block.title, field + '.title');
        text(block.text, field + '.text');
        image(block.media, field + '.media');
        break;
      case 'gallery':
      case 'compare':
        list(block.items, field + '.items', image, block.type === 'compare' ? 2 : 1);
        if (block.type === 'compare' && block.items.length !== 2) fail(field + '.items', 'must contain exactly two images');
        break;
      case 'video':
        text(block.title, field + '.title');
        asset(block.src, field + '.src', 'mp4|webm');
        if (block.poster != null) asset(block.poster, field + '.poster', 'avif|webp|png|jpe?g');
        if (block.captions != null) asset(block.captions, field + '.captions', 'vtt');
        break;
      case 'text':
        if (block.markdown != null) {
          if (block.text != null) fail(field, 'must use text or markdown, not both');
          const note = local(block.markdown, field + '.markdown', /^[a-zA-Z0-9_-]+\.md$/);
          block.note = fs.readFileSync(note, 'utf8');
          if (/^ {0,3}<[a-z!/]/im.test(block.note)) fail(field + '.markdown', 'must not contain raw HTML blocks');
        } else text(block.text, field + '.text');
        break;
      case 'links':
        list(block.items, field + '.items', link, 1);
        break;
    }
  }, 1);
  return { ...work, slug };
}

function readPersonal(root) {
  const cvFile = 'cv/cv.yml';
  const cv = readYaml(root, cvFile);
  const { fail, text, list, link, image } = validator(root, cvFile);
  for (const field of ['name', 'headline', 'intro']) text(cv?.[field], field);
  if (cv.photo != null) image(cv.photo, 'photo');
  list(cv.links ?? [], 'links', link);
  list(cv.skills ?? [], 'skills', text);
  for (const section of ['experience', 'education']) {
    list(cv[section] ?? [], section, (item, field) => {
      for (const key of ['title', 'organization']) text(item?.[key], field + '.' + key);
      if (item.period != null) text(item.period, field + '.period');
      list(item.highlights ?? [], field + '.highlights', text);
    });
  }
  const works = fs.readdirSync(path.join(root, 'works'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(({ name }) => readWork(root, name));
  list(cv.selectedWorks ?? [], 'selectedWorks', (slug, field) => {
    if (!works.some(work => work.slug === slug)) fail(field, 'must reference an existing work');
  });
  return { cv, works };
}

module.exports = { readYaml, readPersonal };
