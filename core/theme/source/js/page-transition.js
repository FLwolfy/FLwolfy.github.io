(() => {
  const storageKey = 'page-transition';
  const fade = 200;
  const inkLead = 80;
  const maximum = 2500;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pending = 'page-transition-pending';
  const leaving = 'page-transition-leaving';
  const arriving = 'page-transition-arriving';
  let leaveTimer, safetyTimer;
  const overlay = document.getElementById('page-transition');

  const address = href => {
    const url = new URL(href);
    url.hash = '';
    return url.href;
  };

  function reset() {
    clearTimeout(leaveTimer);
    clearTimeout(safetyTimer);
    const wasPending = root.classList.contains(pending);
    root.classList.remove(leaving, pending, arriving);
    overlay?.classList.remove('page-transition-heading-leaving', 'page-transition-revealed');
    if (wasPending) document.dispatchEvent(new Event('page-transition-reveal'));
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
    if (root.classList.contains(leaving) || root.classList.contains(pending)) {
      event.preventDefault();
      return;
    }
    const mark = JSON.stringify({ url: address(url.href), time: Date.now() });
    try {
      sessionStorage.setItem(storageKey, mark);
    } catch { return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    root.style.setProperty('--page-transition-leave-duration', `${fade}ms`);
    root.classList.add(leaving);
    leaveTimer = setTimeout(() => location.assign(url.href), fade);
  });

  if (!root.classList.contains(pending)) return;
  startArrival();

  function startArrival() {
    const title = overlay?.querySelector('.page-transition-title span');
    const loader = overlay?.querySelector('.page-transition-loader');
    if (!title || !motion.matches || !root.classList.contains(pending)) return reset();

    if (title.parentElement.dataset.awaitFont === 'true') {
      document.fonts?.load('16px "Page Transition Logo"', title.textContent).then(faces => {
        if (faces.some(face => face.status === 'loaded') && root.classList.contains(pending) &&
            !overlay.classList.contains('page-transition-heading-leaving')) {
          root.classList.add('page-transition-font-ready');
        }
      }, () => {});
    }

    const home = root.classList.contains('landing-only');
    const reveal = () => {
      if (!root.classList.contains(pending)) return;
      clearTimeout(safetyTimer);
      if (home) root.classList.add('home-intro', 'home-intro-typing', 'home-intro-typed', 'home-intro-arriving');
      loader.addEventListener('transitionend', event => {
        if (event.target !== loader || event.propertyName !== 'opacity') return;
        loader.hidden = true;
        root.classList.remove(arriving);
      });
      overlay.classList.add('page-transition-revealed');
      root.classList.replace(pending, arriving);
      document.dispatchEvent(new Event('page-transition-reveal'));
    };

    function burst() {
      safetyTimer = setTimeout(reveal, 250);
      const homeTitle = home && document.querySelector('.home-title-text');
      if (title.parentElement.dataset.inkJets && window.playLandingInk) {
        const scene = homeTitle ? document.getElementById('imgs') : overlay;
        window.playLandingInk(scene, homeTitle || title, reveal);
      } else reveal();
    }

    function dismissHeading() {
      if (!root.classList.contains(pending) || overlay.classList.contains('page-transition-heading-leaving')) return;
      if (!motion.matches) return reset();
      clearTimeout(safetyTimer);
      overlay.classList.add('page-transition-heading-leaving');
      safetyTimer = setTimeout(burst, inkLead);
    }

    motion.addEventListener('change', () => {
      if (!motion.matches && (root.classList.contains(pending) || root.classList.contains(arriving))) reset();
    });
    document.addEventListener('DOMContentLoaded', () => {
      Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(dismissHeading), dismissHeading);
    }, { once: true });
    safetyTimer = setTimeout(dismissHeading, maximum);
  }
})();
