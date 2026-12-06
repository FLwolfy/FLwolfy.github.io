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
  if (work.date != null) {
    const date = new Date(work.date);
    if (!(work.date instanceof Date) &&
        (typeof work.date !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(work.date)) ||
        !Number.isFinite(date.getTime())) fail('date', 'must be a publication date or ISO timestamp with timezone');
    work.date = date.toISOString();
  }
  if (!['editorial', 'exhibit'].includes(work.layout)) fail('layout', 'must be editorial or exhibit');
  if (!accents.includes(work.accent)) fail('accent', 'must be plum, rose or aqua');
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

function readWorks(root) {
  return fs.readdirSync(path.join(root, 'works'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(({ name }) => readWork(root, name))
    .sort((left, right) => (right.date || '').localeCompare(left.date || ''));
}

function readWorksFilm(root) {
  const file = 'works/film.yml';
  if (!fs.existsSync(path.join(root, file))) return null;
  const film = readYaml(root, file);
  const { fail, text, list } = validator(root, file);
  text(film?.title, 'title');
  text(film?.label, 'label');
  text(film?.sampleLabel, 'sampleLabel');
  list(film?.samples, 'samples', (sample, field) => {
    text(sample?.title, field + '.title');
    if (!/^images\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_-]+\.(?:avif|webp|png|jpe?g)$/i.test(sample?.cover ?? '') ||
        sample.cover.split('/').some(part => part === '.' || part === '..') ||
        !fs.statSync(path.join(root, 'core/site/static', sample.cover), { throwIfNoEntry: false })?.isFile()) {
      fail(field + '.cover', 'must name an existing published image under core/site/static/images');
    }
  });
  return film;
}

function readHome(root) {
  const file = 'home/home.yml';
  const { fail, text, asset } = validator(root, file);
  const home = readYaml(root, file);
  const boolean = (value, field) => {
    if (typeof value !== 'boolean') fail(field, 'must be true or false');
  };
  text(home?.title, 'title');
  if (Object.hasOwn(home, 'subtitle')) text(home.subtitle, 'subtitle');
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(home.github ?? '')) {
    fail('github', 'must be a GitHub username');
  }
  boolean(home.mountains, 'mountains');
  boolean(home.fish, 'fish');
  if (home.sky != null && home.sky !== false) {
    const { image, fadeStart, fadeEnd, lightOpacity = 1 } = home.sky;
    asset(image, 'sky.image', 'avif|webp|png|jpe?g');
    if (!Number.isFinite(fadeStart) || fadeStart < 0 || fadeStart >= 100) {
      fail('sky.fadeStart', 'must be a percentage from 0 to less than 100');
    }
    if (!Number.isFinite(fadeEnd) || fadeEnd <= fadeStart || fadeEnd > 100) {
      fail('sky.fadeEnd', 'must be a percentage greater than sky.fadeStart and at most 100');
    }
    if (!Number.isFinite(lightOpacity) || lightOpacity < 0 || lightOpacity > 1) {
      fail('sky.lightOpacity', 'must be a number between 0 and 1');
    }
  }
  const delay = home.intro?.typingDelay;
  if (!Number.isInteger(delay) || delay < 0 || delay > 300) fail('intro.typingDelay', 'must be an integer from 0 to 300');
  const ink = home.intro.ink;
  if (ink !== false) {
    if (!Number.isInteger(ink?.jets) || ink.jets < 1 || ink.jets > 24) fail('intro.ink.jets', 'must be an integer from 1 to 24');
    if (typeof ink.darkBrightness !== 'number' || !(ink.darkBrightness >= 0 && ink.darkBrightness <= 1)) {
      fail('intro.ink.darkBrightness', 'must be a number between 0 and 1');
    }
  }
  return home;
}

function readRidge(root) {
  const file = 'home/ridge.json';
  const { fail } = validator(root, file);
  let ridge;
  try { ridge = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); }
  catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
  const date = new Date(ridge?.since);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ridge?.since) || date.getUTCDay() !== 1 || date.toISOString().slice(0, 10) !== ridge.since) {
    fail('since', 'must be a Monday in YYYY-MM-DD format (UTC)');
  }
  if (!Array.isArray(ridge.rows) || ridge.rows.length !== 26 || !ridge.rows.every(row =>
    Array.isArray(row) && row.length === 24 && row.every(value => Number.isSafeInteger(value) && value >= 0))) {
    fail('rows', 'must have 26 weeks of 24 nonnegative integer counts');
  }
  return ridge;
}

module.exports = { readYaml, readWorks, readWorksFilm, readHome, readRidge };
