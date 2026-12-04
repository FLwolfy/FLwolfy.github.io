(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const loading = () => motion.matches && root.matches(
    '.page-transition-pending, .page-transition-leaving, .home-intro:not(.home-intro-arriving)'
  );
  let skipPointer;
  let inertBody;

  function updateInert() {
    if (loading()) {
      if (document.body && !document.body.inert) {
        inertBody = document.body;
        inertBody.inert = true;
      }
    } else if (inertBody) {
      inertBody.inert = false;
      inertBody = undefined;
    }
  }

  new MutationObserver(updateInert).observe(root, { attributes: true, attributeFilter: ['class'] });
  updateInert();
  document.addEventListener('readystatechange', updateInert, { once: true });
  motion.addEventListener('change', updateInert);

  function block(event) {
    if (event.type === 'pointerdown') skipPointer = undefined;
    const skipClick = event.type === 'click' && skipPointer !== undefined &&
      (event.pointerId === skipPointer || (event.pointerId == null && event.detail > 0));
    if (!loading() && !skipClick) return;

    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
    if (skipClick) skipPointer = undefined;
    if (event.type === 'pointerdown' && event.isPrimary && event.button === 0 &&
        root.matches('.home-intro-typing:not(.home-intro-typed):not(.page-transition-leaving):not(.page-transition-pending)')) {
      skipPointer = event.pointerId;
      document.dispatchEvent(new Event('home-intro-skip'));
    }
  }

  for (const type of ['pointerdown', 'pointerup', 'pointermove', 'pointerover', 'pointerenter',
    'mousedown', 'mouseup', 'mousemove', 'mouseover', 'mouseenter',
    'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel',
    'touchstart', 'touchmove', 'touchend', 'keydown', 'keyup', 'keypress']) {
    window.addEventListener(type, block, { capture: true, passive: false });
  }
})();
