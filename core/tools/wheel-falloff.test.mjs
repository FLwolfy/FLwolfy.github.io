import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('wheel cards fade symmetrically from opaque center to faint edges, including fractional slots', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = { addEventListener() {} };
  const context = { window, document: { currentScript: { dataset: {} } } };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.getTrackOpacity = getTrackOpacity; })();'), context);
  const { getTrackOpacity: opacity } = window;

  assert.equal(opacity(0), 1);
  for (let d = 0.25; d <= 5; d += 0.25) {
    assert.equal(opacity(d), opacity(-d));
    const step = opacity(d - 0.25) - opacity(d);
    assert.ok(step > 0 && step < 0.07, `step at slot ${d}: ${step}`);
  }
  assert.ok(Math.abs(opacity(5) - 0.15) < 1e-12);
  assert.equal(opacity(6), opacity(5));
});

test('target selection crossfades only the latest decoded cover', async () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const pending = new Map();
  const layer = (src, shown = false) => ({
    src,
    getAttribute() { return this.src; },
    decode() {
      return new Promise((resolve, reject) => pending.set(this.src, { resolve, reject }));
    },
    classList: new Set(shown ? ['is-current'] : [])
  });
  const layers = [layer('/first', true), layer('')];
  for (const layer of layers) {
    layer.classList.remove = layer.classList.delete;
    layer.classList.contains = layer.classList.has;
  }
  const window = { addEventListener() {} };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.initSelection = layers => {
      heroCovers = layers;
      return syncHeroCover;
    };
  })();`), { window, document: {} });
  const select = window.initSelection(layers);
  const shown = () => layers.filter(layer => layer.classList.has('is-current')).map(layer => layer.src);
  async function finish(cover, ok = true) {
    pending.get(cover)[ok ? 'resolve' : 'reject']();
    await Promise.resolve();
    await Promise.resolve();
  }

  await select('/first');
  assert.ok(!pending.has('/second'), 'adjacent hero cover is not preloaded');
  select('/second');
  select('/third');
  assert.deepEqual(shown(), ['/first']);
  await finish('/third');
  await finish('/second');
  assert.deepEqual(shown(), ['/third']);
  select('');
  assert.deepEqual(shown(), []);
  select('/broken');
  await finish('/broken', false);
  assert.deepEqual(shown(), []);
});

test('post selection combines text, category and tag filters before sorting by reading time', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = {};
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.filterTracks = filterTracks; })();'), { window, document: {} });
  const post = { title: 'Night Sky', author: 'Ari', groups: ['Awards', 'Photography'], tags: ['stars'], minutes: 3, cover: '/image', date: '2025-04-03' };
  const second = { ...post, title: 'Another Night', cover: '/second', minutes: 2 };
  const withoutCover = { ...post, cover: '', minutes: 9 };
  const tracks = [post, second, withoutCover, { ...post, groups: ['Travel'] }, { ...post, tags: ['city'] }];
  const controls = { query: 'night ARI', groups: ['Photography'], tags: ['stars'], sort: 'time' };
  assert.deepEqual(Array.from(window.filterTracks(tracks, controls)), [second, post, withoutCover]);
  const pinned = { ...withoutCover, sticky: true };
  assert.deepEqual(Array.from(window.filterTracks([second, pinned, post], controls)), [pinned, second, post]);
  assert.deepEqual(Array.from(window.filterTracks([second, pinned], { ...controls, query: 'another' })), [second]);
  const combined = { ...controls, groups: ['Photography', 'Travel'], tags: ['stars', 'city'] };
  assert.equal(window.filterTracks(tracks, combined).length, 5);
  assert.equal(window.filterTracks(tracks, { ...controls, query: 'missing' }).length, 0);
  const indexedPost = { ...post, searchPath: 'https://example.test/one/' };
  const indexedMatches = new Map([[indexedPost.searchPath, 'body-only <mark>keyword</mark>']]);
  assert.deepEqual(Array.from(window.filterTracks([indexedPost, second], { ...controls, query: 'keyword', indexedMatches })), [indexedPost]);
  const described = { ...second, description: 'A KEYWORD in the description' };
  assert.deepEqual(Array.from(window.filterTracks([indexedPost, described], { ...controls, query: 'keyword', indexedMatches })), [described, indexedPost]);
});

test('Pagefind hits use the generated URL map without loading result fragments', async () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = {};
  const document = { baseURI: 'https://example.test/blog/' };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.searchIndex = searchIndex; })();'), { window, document, URL });
  const hit = { id: 'zh-cn_abcd', data() { assert.fail('Fragments must not load during matching'); } };
  const index = { async debouncedSearch(query, options, delay) {
    assert.equal(query, 'keyword');
    assert.ok(delay < 300);
    return { results: [hit] };
  } };
  const matches = await window.searchIndex(index, 'keyword', { [hit.id]: '/blog/post/' });
  assert.equal(matches.get('https://example.test/blog/post/').result, hit);
});

test('card culling follows the scaled card edges and current viewport dimensions', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = {};
  const properties = { '--wheel-card-height': '72px', '--wheel-card-indent': '15%', '--wheel-card-gutter': '16px' };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.intersects = cardIntersectsViewport;
    window.measurePhone = () => {
      container = { querySelector: () => ({ offsetHeight: 0, offsetTop: 0, querySelector: () => ({}), style: { setProperty() {} } }), style: { setProperty() {} } };
      osuWheel = { getBoundingClientRect: () => ({ width: 390, height: 600 }) };
      updateWheelMetrics();
      return [cardGutter, cardIndent];
    };
  })();`), {
    window, document: { querySelector() {} },
    getComputedStyle: () => ({ getPropertyValue: key => properties[key] ?? '0deg' })
  });
  const visible = (x, y, height = 400, width = 300, gutter = 0) =>
    window.intersects({ x, y, scale: .97 }, width, height, 80, width * .15 + gutter);
  assert.ok(visible(100, 398));
  assert.ok(!visible(100, 399));
  assert.ok(visible(100, 399, 401));
  assert.ok(visible(100, -78));
  assert.ok(!visible(100, -79));
  assert.ok(!visible(100, 30, 400, 120));
  assert.ok(visible(100, 30, 400, 130));
  assert.ok(visible(9, 30, 600, 390, 16), 'mobile neighbor remains visible with its gutter');
  assert.ok(!visible(310, 30, 600, 390, 16), 'mobile gutter is included in the clipping boundary');
  assert.ok(visible(310, 30, 600, 390), 'the same card without the gutter still intersects');
  const [gutter, indent] = window.measurePhone();
  assert.equal(gutter, 16);
  assert.equal(indent, 58.5);
});

test('selection scroll interpolates from the current position and settles exactly at its destination', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = {};
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.ease = selectionOffsetAt; })();'), { window, document: {} });
  assert.equal(window.ease(1, 5, 0), 1);
  assert.equal(window.ease(1, 5, .5), 4.5);
  assert.equal(window.ease(5, 1, .5), 1.5);
  assert.equal(window.ease(1, 5, 1), 5);
  assert.equal(window.ease(1, 5, 1.1), 5);
  const steps = [.25, .5, .75, 1].map((end, i) => window.ease(1, 5, end) - window.ease(1, 5, i / 4));
  assert.ok(steps.every((step, i) => step > 0 && (!i || step < steps[i - 1])));
});

test('the card window tracks the offset without scaling with the number of posts', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = {};
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'window.cardWindow = cardWindow; })();'), { window, document: {} });
  const [left, right] = window.cardWindow(1500, 900, 92, 84, 3000);
  assert.ok(left < 1500 && right > 1500 && right - left < 22);
  assert.equal(window.cardWindow(0, 900, 92, 84, 3000)[0], 0);
  assert.equal(window.cardWindow(2999, 900, 92, 84, 3000)[1], 2999);
});

test('leaving the active position hides the old glow and the new glow waits for the summary', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = { matchMedia: () => ({ matches: false }) };
  const getComputedStyle = () => ({ getPropertyValue: () => 'desktop' });
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.run = (posts, elements, summary) => {
      sourceTracks = posts;
      container = { classList: { toggle() {}, add() {} }, closest: () => null };
      osuWheel = { getAttribute() {}, setAttribute() {} };
      wheelWidth = 580;
      wheelHeight = 670;
      cardHeight = 92;
      getSlot = index => elements[index];
      syncHeroCover = showPreview = () => {};
      syncHeroSelection = post => { selectedPost = summary.current = post; };
      return (position, target, animate) => {
        offset = position;
        targetOffset = target;
        selectionScroll = animate;
        render();
      };
    };
  })();`), { window, document: {}, getComputedStyle });
  const posts = [{ title: 'First' }, { title: 'Second' }];
  const summary = {};
  const elements = posts.map(() => {
    const classes = new Set();
    return {
      classes,
      track: {
        classList: { toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name) },
        hidden: true, style: { setProperty() {} }, setAttribute() {}
      },
      excerpt: { hidden: true },
      image: {},
      glow: { style: { opacity: 0 } }
    };
  });
  const render = window.run(posts, elements, summary);
  const selected = () => elements.map(element => element.classes.has('is-selected'));
  const glow = () => elements.map(element => element.glow.style.opacity);
  render(0, 0, false);
  assert.equal(summary.current, posts[0]);
  assert.deepEqual(selected(), [true, false]);
  assert.deepEqual(glow(), [1, 0]);
  render(1, 1, true);
  assert.ok(elements[1].classes.has('active'));
  assert.equal(summary.current, posts[0]);
  assert.deepEqual(selected(), [true, false]);
  assert.deepEqual(glow(), [0, 0]);
  render(1, 1, false);
  assert.equal(summary.current, posts[1]);
  assert.deepEqual(selected(), [false, true]);
  assert.deepEqual(glow(), [0, 1]);
});

test('the selection glow reverses from its painted opacity and recycling clears it', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = { matchMedia: () => ({ matches: true }) };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, 'Object.assign(window, { setCardGlow, recycleSlot }); })();'), {
    window, document: {}, getComputedStyle: glow => ({ opacity: glow.opacity })
  });
  const attrs = { removeAttribute() {} };
  const slot = {
    track: { ...attrs }, image: { ...attrs }, loader: {},
    glow: {
      opacity: 0, style: {},
      animate(frames, options) {
        return { frames, options, cancel() { this.canceled = true; } };
      }
    }
  };
  window.setCardGlow(slot, true);
  const incoming = slot.glowAnimation;
  assert.equal(incoming.frames[1].opacity, 1);
  assert.equal(incoming.options.duration, 200);
  slot.glow.opacity = .46;
  window.setCardGlow(slot, false);
  const outgoing = slot.glowAnimation;
  assert.equal(incoming.canceled, true);
  assert.equal(outgoing.frames[0].opacity, .46);
  assert.equal(outgoing.frames[1].opacity, 0);
  window.recycleSlot(0, slot);
  assert.equal(outgoing.canceled, true);
  assert.equal(slot.glowAnimation, null);
  assert.equal(slot.glow.style.opacity, 0);
  assert.equal(slot.track.hidden, true);
});

test('Blog excerpts only load while the larger-screen panel is open', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const bodies = [];
  const loader = { hidden: true };
  const window = { matchMedia: () => ({ matches: false }) };
  const document = { createElement(tag) {
    assert.equal(tag, 'iframe');
    return {
      dataset: {},
      addEventListener(event, listener) { assert.equal(event, 'load'); this.load = listener; },
      remove() { this.removed = true; }
    };
  } };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.setup = (host, loader) => {
      heroPreview = host;
      previewLoader = loader;
      return { showPreview, clearPreview };
    };
  })();`), { window, document });
  let closed = true;
  const host = { closest: () => closed, append: body => bodies.push(body) };
  const { showPreview, clearPreview } = window.setup(host, loader);
  const first = { preview: '/wheel/previews/first/', title: 'First' };
  showPreview(first);
  assert.equal(bodies.length, 0);
  closed = false;
  showPreview(first, true);
  assert.equal(bodies.length, 0);
  showPreview(first);
  showPreview(first);
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].src, first.preview);
  assert.equal(bodies[0].inert, true);
  bodies[0].load();
  assert.equal(loader.hidden, true);
  const second = { preview: '/wheel/previews/second/', title: 'Second' };
  showPreview(second);
  assert.equal(loader.hidden, false);
  assert.equal(bodies[0].removed, true);
  showPreview(second, true);
  assert.equal(bodies[1].removed, true);
  bodies[1].load();
  assert.equal(loader.hidden, true);
  showPreview(second);
  clearPreview();
  assert.equal(bodies[2].removed, true);
  assert.equal(loader.hidden, true);
});

test('summary height retargets from the displayed height and skips motion when reduced', () => {
  const source = readFileSync(new URL('../theme/source/js/track.js', import.meta.url), 'utf8');
  const window = { matchMedia: () => ({ matches: true }) };
  runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    window.select = (summary, post) => {
      heroSummary = { firstElementChild: summary };
      container = { dataset: {} };
      syncHeroSelection(post);
    };
  })();`), { window, document: {} });
  const animations = [];
  const description = { textContent: 'Two lines' };
  let displayedHeight;
  const summary = {
    querySelector: selector => selector === '.wheel-description' ? description : {},
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ height: displayedHeight ?? ({ 'Two lines': 180, Short: 148, '': 112 })[description.textContent] }),
    animate(frames, { duration }) {
      const animation = { frames, duration, cancel() { this.cancelled = true; displayedHeight = undefined; } };
      animations.push(animation);
      return animation;
    }
  };
  window.select(summary, { description: 'Short', groups: [] });
  assert.equal(animations[0].frames[0].height, '180px');
  assert.equal(animations[0].frames[1].height, '148px');
  assert.equal(animations[0].frames[0].opacity, 0);
  assert.equal(animations[0].frames[1].opacity, 1);
  assert.equal(animations[0].duration, 240);
  displayedHeight = 165;
  window.select(summary, { description: '', groups: [] });
  assert.equal(animations[0].cancelled, true);
  assert.equal(animations[1].frames[0].height, '165px');
  assert.equal(animations[1].frames[1].height, '112px');
  window.matchMedia = () => ({ matches: false });
  window.select(summary, { description: 'Two lines', groups: [] });
  assert.equal(animations[1].cancelled, true);
  assert.equal(animations.length, 2);
  assert.equal(summary.getBoundingClientRect().height, 180);
});
