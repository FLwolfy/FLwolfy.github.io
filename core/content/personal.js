const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const { readMarkdown } = require('./posts');
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

function readYaml(root, file) {
  try { return yaml.load(fs.readFileSync(path.join(root, file), 'utf8')); }
  catch (error) { throw new Error(`${file}: ${error.message}`, { cause: error }); }
}

function validator(root, file) {
  const fail = (field, message) => { throw new Error(`${file}: ${field} ${message}`); };
  const text = (value, field) => { if (!nonempty(value)) fail(field, 'must be non-empty text'); };
  const local = (src, field, pattern) => {
    if (typeof src !== 'string' || !pattern.test(src)) fail(field, 'must name a supported local file');
    const full = path.join(root, path.dirname(file), src);
    if (!fs.lstatSync(full, { throwIfNoEntry: false })?.isFile()) fail(field, `does not exist: ${src}`);
    return full;
  };
  const asset = (src, field, extensions) => local(src, field,
    new RegExp(`^assets/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+\\.(?:${extensions})$`, 'i'));
  return { fail, text, asset };
}

function readWorks(root) {
  const period = /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/;
  return readMarkdown(root, 'works').map(work => {
    const meta = work.frontMatter;
    const { start, end, duration, cover, sticky, production } = meta;
    const file = `works/${work.slug}/index.md`;
    const { fail, text, asset } = validator(root, file);
    if (sticky !== undefined && typeof sticky !== 'boolean') fail('sticky', 'must be true or false');
    if (production !== undefined && !['solo', 'team'].includes(production)) fail('production', 'must be solo or team');
    let sortEnd = '', sortStart = '';
    if (start === undefined && end === undefined) {
      text(duration, 'duration');
    } else {
      if (duration !== undefined) fail('duration', 'cannot be combined with start or end');
      if (typeof start !== 'string' || !period.test(start)) fail('start', 'must be YYYY-MM or YYYY');
      if (end !== 'present' && (typeof end !== 'string' || !period.test(end) || end.length !== start.length || end < start)) {
        fail('end', 'must be present or use the same precision as start and be no earlier');
      }
      const sortPeriod = value => value.length === 4 ? value + '-00' : value;
      sortEnd = end === 'present' ? '9999-99' : sortPeriod(end);
      sortStart = sortPeriod(start);
      const date = end === 'present' ? start : end;
      meta.date = (date.length === 4 ? date + '-01' : date) + '-01';
      meta.duration = start === end && start.length === 4 ? start :
        `${start.replace('-', '.')} – ${end === 'present' ? '至今' : end.replace('-', '.')}`;
    }
    asset(cover, 'cover', 'avif|webp|png|jpe?g|gif|svg');
    Object.assign(meta, { layout: 'work', sidebar: false, footer: false, workSortDate: sortEnd ? sortEnd + ':' + sortStart : '0000' });
    return work;
  }).filter(work => !work.draft);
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
  if (Object.hasOwn(home, 'publication')) {
    const publication = home.publication;
    if (!publication || typeof publication !== 'object' || Array.isArray(publication)) fail('publication', 'must be a mapping');
    for (const section of ['works', 'blog']) {
      if (Object.hasOwn(publication, section)) text(publication[section], 'publication.' + section);
    }
  }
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

module.exports = { readYaml, readWorks, readHome, readRidge };
