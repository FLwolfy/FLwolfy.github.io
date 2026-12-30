(() => {
  const storageKey = 'page-transition';
  const fade = 200;
  const inkLead = 80;
  const historyHold = 320;
  const maximum = 2500;
  const warmTimeout = 4000;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pending = 'page-transition-pending';
  const leaving = 'page-transition-leaving';
  const navigating = 'page-transition-navigating';
  const arriving = 'page-transition-arriving';
  let leaveTimer, safetyTimer, warming;
  const overlay = document.getElementById('page-transition');
  const loader = overlay?.querySelector('.page-transition-loader');
  const braid = overlay?.querySelector('.braid-strip');

  const address = href => {
    const url = new URL(href);
    url.hash = '';
    return url.href;
  };

  function destination(event) {
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || link.getAttribute('href').trim().startsWith('#')) return;
    const target = link.target || document.querySelector('base[target]')?.target;
    if (target && target.toLowerCase() !== '_self') return;
    const url = new URL(link.href, location.href);
    if (/^https?:$/.test(url.protocol) && url.origin === location.origin &&
        address(url.href) !== address(location.href)) return url;
  }

  function warm(url) {
    if (navigator.connection?.saveData) return;
    const href = address(url.href);
    if (warming?.href === href) return warming.done;
    warming?.controller.abort();

    const controller = new AbortController();
    let timer;
    const deadline = new Promise(resolve => {
      timer = setTimeout(() => {
        controller.abort();
        resolve();
      }, warmTimeout);
    });
    const transfer = fetch(href, { mode: 'same-origin', credentials: 'same-origin', signal: controller.signal })
      .then(response => {
        if (response.ok && /^text\/html\b/i.test(response.headers.get('content-type') || '') &&
            !response.headers.has('content-disposition')) return response.arrayBuffer();
        controller.abort();
      })
      .catch(() => {});
    const done = Promise.race([transfer, deadline]).finally(() => {
      clearTimeout(timer);
      if (warming?.controller === controller) warming = null;
    });
    warming = { href, controller, done };
    return done;
  }

  function speculate(event) {
    if (warming || !motion.matches || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        root.classList.contains(leaving) || root.classList.contains(pending)) return;
    const url = destination(event);
    if (url) warm(url);
  }

  function reset() {
    clearTimeout(leaveTimer);
    clearTimeout(safetyTimer);
    warming?.controller.abort();
    warming = null;
    const wasPending = root.classList.contains(pending);
    root.classList.remove(leaving, navigating, pending, arriving);
    root.style.removeProperty('--page-transition-braid-delay');
    overlay?.classList.remove('page-transition-heading-leaving', 'page-transition-revealed');
    if (wasPending) document.dispatchEvent(new Event('page-transition-reveal'));
  }

  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    reset();
    if (!motion.matches || !loader) return;
    loader.hidden = false;
    root.classList.add(pending);
    startArrival(true);
  });

  document.addEventListener('pointerover', speculate, { passive: true });
  document.addEventListener('focusin', speculate);

  document.addEventListener('click', event => {
    if (!motion.matches || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const url = destination(event);
    if (!url) return;
    if (root.classList.contains(leaving) || root.classList.contains(pending)) {
      event.preventDefault();
      return;
    }
    if (!loader || !braid) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    root.style.setProperty('--page-transition-leave-duration', `${fade}ms`);
    root.classList.add(leaving);
    leaveTimer = setTimeout(() => {
      loader.hidden = false;
      overlay.classList.remove('page-transition-heading-leaving', 'page-transition-revealed');
      root.classList.remove(arriving);
      root.style.removeProperty('--page-transition-braid-delay');
      root.classList.add(navigating);
      const navigate = () => {
        if (!root.classList.contains(navigating)) return;
        clearTimeout(leaveTimer);
        const animation = braid.getAnimations()[0];
        const time = animation?.startTime == null ? Date.now() : performance.timeOrigin + animation.startTime;
        try {
          sessionStorage.setItem(storageKey, JSON.stringify({ url: address(url.href), time }));
        } catch {}
        location.assign(url.href);
      };
      const painted = new Promise(resolve => {
        leaveTimer = setTimeout(resolve, fade);
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      Promise.all([painted, warm(url)]).then(navigate);
    }, fade);
  });

  loader?.addEventListener('transitionend', event => {
    if (event.target !== loader || event.propertyName !== 'opacity' || !root.classList.contains(arriving)) return;
    loader.hidden = true;
    root.classList.remove(arriving);
  });

  motion.addEventListener('change', () => {
    if (!motion.matches && (root.classList.contains(pending) || root.classList.contains(arriving))) reset();
  });

  if (root.classList.contains(pending)) startArrival(false);

  function startArrival(restored) {
    const title = overlay?.querySelector('.page-transition-title span');
    if (!title || !motion.matches || !root.classList.contains(pending)) return reset();

    const home = root.classList.contains('landing-only');
    const reveal = () => {
      if (!root.classList.contains(pending)) return;
      clearTimeout(safetyTimer);
      if (home) root.classList.add('home-intro', 'home-intro-typing', 'home-intro-typed', 'home-intro-arriving');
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

    if (restored) {
      safetyTimer = setTimeout(dismissHeading, historyHold);
      return;
    }
    document.addEventListener('DOMContentLoaded', () => {
      const fonts = document.fonts?.ready;
      const ready = performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
        ? Promise.all([fonts, new Promise(resolve => setTimeout(resolve, historyHold))])
        : Promise.resolve(fonts);
      ready.then(() => requestAnimationFrame(dismissHeading), dismissHeading);
    }, { once: true });
    safetyTimer = setTimeout(dismissHeading, maximum);
  }
})();
