(() => {
  const storageKey = 'page-transition';
  const fade = 450;
  const minimum = 550;
  const maximum = 2500;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pending = 'page-transition-pending';
  const leaving = 'page-transition-leaving';
  const arriving = 'page-transition-arriving';
  let frame, leaveTimer, readyTimer, safetyTimer, overlay, content;
  let mark;

  try {
    mark = JSON.parse(sessionStorage.getItem(storageKey));
    sessionStorage.removeItem(storageKey);
  } catch {}

  const address = href => {
    const url = new URL(href);
    url.hash = '';
    return url.href;
  };

  const navigation = performance.getEntriesByType('navigation')[0];
  if (motion.matches && navigation?.type === 'navigate' &&
      mark?.url === address(location.href) && Date.now() - mark.time < 60000) {
    root.classList.add(pending);
    try {
      const theme = localStorage.getItem('theme');
      if (theme === 'dark' || (!theme && document.currentScript.dataset.dark === 'true')) {
        root.setAttribute('data-theme', 'dark');
      }
    } catch {}
  }

  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(leaveTimer);
    clearTimeout(readyTimer);
    clearTimeout(safetyTimer);
    root.classList.remove(leaving, pending, arriving);
    overlay?.classList.remove('page-transition-revealed');
    if (content) content.inert = false;
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) reset();
  });

  document.addEventListener('click', event => {
    if (!motion.matches || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || link.getAttribute('href').trim().startsWith('#')) return;
    const target = link.target || document.querySelector('base[target]')?.target;
    if (target && target.toLowerCase() !== '_self') return;
    const url = new URL(link.href, location.href);
    if (!/^https?:$/.test(url.protocol) || url.origin !== location.origin ||
        address(url.href) === address(location.href)) return;
    if (root.classList.contains(leaving)) {
      event.preventDefault();
      return;
    }
    const mark = JSON.stringify({ url: address(url.href), time: Date.now() });
    try {
      sessionStorage.setItem(storageKey, mark);
    } catch { return; }
    event.preventDefault();
    root.style.setProperty('--page-transition-leave-duration', `${fade}ms`);
    root.classList.add(leaving);
    leaveTimer = setTimeout(() => location.assign(url.href), fade);
  });

  function animateBraid(paths) {
    const start = performance.now();
    function draw(now) {
      const cycle = (now - start) / 1800 * 2 * Math.PI;
      for (const [line, path] of paths.entries()) {
        const height = t => {
          const envelope = Math.sin(Math.PI * t) ** 4;
          const angle = envelope * (1 - Math.cos(cycle)) * Math.PI * (.3 + t * .4);
          const phase = line * Math.PI * 2 / 3;
          return 17 + (line - 1) * 7 +
            envelope * 10 * (Math.sin(phase + angle) - Math.sin(phase));
        };
        const sections = 20;
        const step = 1 / sections;
        let curve = `M0 ${height(0)}`;
        for (let i = 0; i < sections; i++) {
          const t = i * step;
          const next = t + step;
          const start = height(t) + (height(t + step) - height(t - step)) / 6;
          const end = height(next) - (height(next + step) - height(next - step)) / 6;
          curve += `C${(t + step / 3) * 180} ${start.toFixed(2)} ${(next - step / 3) * 180} ${end.toFixed(2)} ${next * 180} ${height(next).toFixed(2)}`;
        }
        path.setAttribute('d', curve);
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  if (!root.classList.contains(pending)) return;
  document.addEventListener('readystatechange', () => {
    overlay = document.getElementById('page-transition');
    content = document.getElementById('container');
    const title = overlay?.querySelector('.page-transition-title span');
    const loader = overlay?.querySelector('.page-transition-loader');
    if (!title || !motion.matches || !root.classList.contains(pending)) return reset();
    if (content) content.inert = true;
    animateBraid(overlay.querySelectorAll('.page-transition-braid path'));

    const home = root.classList.contains('landing-only');
    const reveal = () => {
      if (!root.classList.contains(pending)) return;
      clearTimeout(safetyTimer);
      cancelAnimationFrame(frame);
      if (content) content.inert = false;
      if (home) root.classList.add('home-intro', 'home-intro-typing', 'home-intro-typed', 'home-intro-arriving');
      loader.addEventListener('transitionend', event => {
        if (event.target !== loader || event.propertyName !== 'opacity') return;
        loader.hidden = true;
        root.classList.remove(arriving);
      });
      overlay.classList.add('page-transition-revealed');
      root.classList.replace(pending, arriving);
    };

    function burst() {
      if (!root.classList.contains(pending)) return;
      clearTimeout(readyTimer);
      clearTimeout(safetyTimer);
      if (!motion.matches) return reset();
      safetyTimer = setTimeout(reveal, 250);
      const homeTitle = home && document.querySelector('.home-title-text');
      if (title.parentElement.dataset.inkJets && window.playLandingInk) {
        const scene = homeTitle ? document.getElementById('imgs') : overlay;
        window.playLandingInk(scene, homeTitle || title, reveal);
      } else reveal();
    }

    motion.addEventListener('change', () => {
      if (!motion.matches && (root.classList.contains(pending) || root.classList.contains(arriving))) reset();
    });
    const loaded = document.readyState === 'complete' ? Promise.resolve() :
      new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    const started = performance.now();
    loaded.then(() => document.fonts?.ready).then(() => {
      if (root.classList.contains(pending)) {
        readyTimer = setTimeout(burst, Math.max(0, minimum - (performance.now() - started)));
      }
    });
    safetyTimer = setTimeout(burst, maximum);
  }, { once: true });
})();
