const PROFILE = 'https://raw.githubusercontent.com/FLwolfy/FLwolfy/main/';
const SVG_NS = 'http://www.w3.org/2000/svg';
const FILENAME = 'FLwolfy-card.png';

export function parseHistory(source) {
  const quotes = [];
  const seen = new Set();
  let current;
  function finish() {
    if (!current?.lines.length) return;
    const text = current.lines.join(' ').replace(/\s+/g, ' ').trim();
    const author = current.authors.join(' ');
    const key = JSON.stringify([text, author]);
    if (!seen.has(key)) {
      quotes.push({ text, author });
      seen.add(key);
    }
  }

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^(?:## QUOTE \d+|\[QUOTE \d+\])$/i.test(line)) {
      finish();
      current = { lines: [], authors: [] };
    } else if (/^-{4,}$/.test(line)) {
      finish();
      current = null;
    } else if (current && line && !/^#+(?:\s|$)/.test(line)) {
      if (line.startsWith('---')) {
        const author = line.slice(3).trim();
        if (author) current.authors.push(author);
      } else {
        const text = line.replace(/^"|"$/g, '').trim();
        if (text) current.lines.push(text);
      }
    }
  }
  finish();
  return quotes;
}

export function chooseQuote(quotes, previous, random = Math.random) {
  if (!quotes.length) throw new Error('No quotes were found in the archive.');
  const pool = quotes.length > 1 ? quotes.filter(quote => quote !== previous) : quotes;
  return pool[Math.floor(random() * pool.length)];
}

export function selectTheme(override, prefersDark) {
  return override === 'light' || override === 'dark' ? override : prefersDark ? 'dark' : 'light';
}

export function wrapText(text, width, measure) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? line + ' ' + word : word;
    if (measure(next) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (line && measure(line + char) > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function freezeAnimations(svg) {
  for (const animation of svg.querySelectorAll('animate, animateTransform')) {
    if (animation.getAttribute('fill') === 'freeze') {
      const value = (animation.getAttribute('values') || animation.getAttribute('to'))?.split(';').at(-1);
      const attribute = animation.getAttribute('attributeName');
      const type = animation.getAttribute('type');
      if (value && attribute) animation.parentElement.setAttribute(attribute, type ? type + '(' + value + ')' : value);
    }
    animation.remove();
  }
  const style = svg.ownerDocument.createElementNS(SVG_NS, 'style');
  const rankEnd = [...svg.querySelectorAll('style')].map(node => node.textContent)
    .join('\n').match(/to\s*\{\s*stroke-dashoffset:\s*([\d.]+)/)?.[1];
  style.textContent = '* {animation:none !important} #statsCards .stagger {opacity:1 !important}'
    + (rankEnd ? '#statsCards .rank-circle {stroke-dashoffset:' + rankEnd + ' !important}' : '');
  svg.append(style);
}

function replaceQuote(svg, quote, context) {
  const body = svg.querySelector('#dailyQuoteBody');
  if (!body) throw new Error('The profile card template is not ready yet.');
  const [x, y, width, height] = ['x', 'y', 'width', 'height'].map(key => Number(body.getAttribute('data-' + key)));
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new Error('The profile card quote area is invalid.');
  }
  const font = body.getAttribute('font-family') || 'monospace';
  const author = quote.author ? '——— ' + quote.author.replace(/「/g, '“').replace(/」/g, '”') : '';
  let size = 20;
  let bodyLines;
  let authorLines;
  for (; size > 0; size--) {
    context.font = size + 'px ' + font;
    bodyLines = wrapText(quote.text, width, text => context.measureText(text).width);
    context.font = size * .84 + 'px ' + font;
    authorLines = wrapText(author, width, text => context.measureText(text).width);
    if ((bodyLines.length + authorLines.length) * size * 1.25 <= height) break;
  }
  if (!size) throw new Error('The quote does not fit the profile card.');
  body.replaceChildren();
  let baseline = y + size;
  for (const [lines, isAuthor] of [[bodyLines, false], [authorLines, true]]) {
    for (const line of lines) {
      const text = svg.ownerDocument.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', isAuthor ? x + width : x);
      text.setAttribute('y', baseline);
      text.setAttribute('font-size', isAuthor ? size * .84 : size);
      if (isAuthor) text.setAttribute('text-anchor', 'end');
      text.textContent = line;
      body.append(text);
      baseline += size * 1.25;
    }
  }
}

export async function makePng(source, quote) {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.namespaceURI !== SVG_NS || svg.localName !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error('The profile card could not be read.');
  }
  const [,, width, height] = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
  if (!(width > 0 && width <= 2000 && height > 0 && height <= 2000)) throw new Error('Invalid profile size.');
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable in this browser.');
  replaceQuote(svg, quote, context);
  freezeAnimations(svg);
  svg.setAttribute('width', canvas.width);
  svg.setAttribute('height', canvas.height);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    context.drawImage(image, 0, 0);
    return await new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Could not create the PNG.')), 'image/png'
    ));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function fetchProfile(path) {
  const response = await fetch(PROFILE + path, { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not fetch ' + path + '.');
  return response.text();
}

function start() {
  const preview = document.querySelector('#preview');
  const download = document.querySelector('#download');
  const randomize = document.querySelector('#randomize');
  const status = document.querySelector('#status');
  const caption = document.querySelector('#quote');
  const themeButtons = [...document.querySelectorAll('button[data-theme]')];
  const buttons = [randomize, ...themeButtons];
  const cached = new Map();
  let history;
  let quote;
  let pngUrl;
  let tryAutoDownload = true;
  let theme = selectTheme(new URLSearchParams(location.search).get('theme'), matchMedia('(prefers-color-scheme: dark)').matches);

  async function render(nextTheme, pickNew) {
    for (const button of buttons) button.disabled = true;
    status.textContent = 'Preparing your PNG…';
    try {
      const [quotes, template] = await Promise.all([
        history || fetchProfile('quote/history.txt').then(parseHistory),
        cached.get(nextTheme) || fetchProfile('card-' + nextTheme + '.svg')
      ]);
      if (quotes.length) history = quotes;
      const nextQuote = pickNew || !quote ? chooseQuote(quotes, quote) : quote;
      const png = await makePng(template, nextQuote);
      cached.set(nextTheme, template);
      if (pngUrl) URL.revokeObjectURL(pngUrl);
      pngUrl = URL.createObjectURL(png);
      quote = nextQuote;
      theme = nextTheme;
      document.documentElement.dataset.cardTheme = theme;
      for (const button of themeButtons) button.setAttribute('aria-pressed', button.dataset.theme === theme);
      preview.src = pngUrl;
      preview.hidden = false;
      download.href = pngUrl;
      download.download = FILENAME;
      download.hidden = false;
      caption.textContent = quote.text + (quote.author ? ' — ' + quote.author : '');
      status.textContent = 'PNG ready. If it did not download automatically, use Download PNG.';
      if (tryAutoDownload) {
        tryAutoDownload = false;
        download.click();
      }
    } catch {
      status.textContent = 'Could not generate the card. Select a theme or choose Randomize Quote to retry.';
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  }

  randomize.addEventListener('click', () => render(theme, true));
  for (const button of themeButtons) button.addEventListener('click', () => render(button.dataset.theme, false));
  render(theme, true);
}

if (typeof document !== 'undefined') start();
