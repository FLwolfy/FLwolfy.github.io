(() => {
  const openingSplats = [
    [0, .16, .65, 280, 145],
    [.09, .78, .68, -310, 85],
    [.18, .36, .30, -215, 160],
    [.29, .64, .35, 285, -105],
    [.41, .43, .82, 125, -200],
    [.54, .86, .22, -260, 190],
    [.68, .12, .19, 180, 225],
  ];

  function channels(value) {
    const tint = value.trim();
    const hex = tint.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    const rgb = tint.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    return (hex || rgb)?.slice(1).map(channel => parseInt(channel, hex ? 16 : 10) / 255);
  }

  window.playLandingInk = scene => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches || !scene || !window.createAquaInk) return;
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const portrait = bounds.height > bounds.width;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, (portrait ? 700 : 900) / Math.max(bounds.width, bounds.height));
    canvas.width = Math.max(1, Math.round(bounds.width * scale));
    canvas.height = Math.max(1, Math.round(bounds.height * scale));
    const fluid = window.createAquaInk(canvas, {
      simResolution: portrait ? 76 : 100,
      dyeResolution: portrait ? 256 : 384,
    });
    if (!fluid) return;

    let frame, previous, pointer, pending;
    let age = 0, next = 0, ambientAt = 2.8;

    function queuePointer(event) {
      if (!event.isPrimary || document.hidden) return;
      pending = {
        id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp,
        fresh: event.type === 'pointerdown' || pending?.fresh,
      };
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = previous = pointer = pending = undefined;
    }

    function syncVisibility() {
      if (document.hidden) pause();
      else if (frame === undefined) frame = requestAnimationFrame(draw);
    }

    function leave(event) {
      if (event.persisted) pause();
      else stop();
    }

    function stop() {
      pause();
      window.removeEventListener('pointermove', queuePointer);
      window.removeEventListener('pointerdown', queuePointer);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', syncVisibility);
      document.removeEventListener('visibilitychange', syncVisibility);
      motion.removeEventListener('change', stop);
      canvas.removeEventListener('webglcontextlost', stop);
      canvas.remove();
      fluid.dispose();
    }

    canvas.className = 'hero-ink';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.opacity = .73;
    scene.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', stop);
    window.addEventListener('pointermove', queuePointer, { passive: true });
    window.addEventListener('pointerdown', queuePointer, { passive: true });
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', syncVisibility);
    document.addEventListener('visibilitychange', syncVisibility);
    motion.addEventListener('change', stop);

    function splat(x, y, dx, dy, strength) {
      const style = getComputedStyle(scene);
      const glow = channels(style.getPropertyValue('--landscape-glow'));
      const mist = channels(style.getPropertyValue('--landscape-mist'));
      if (!glow || !mist) return;
      const shade = Math.random();
      const density = strength * (.34 + .66 * shade);
      const [r, g, b] = glow.map((channel, i) => (mist[i] + (channel - mist[i]) * shade) * density);
      fluid.splat(x, y, dx, dy, { r, g, b });
    }

    function drawPointer() {
      const sample = pending;
      pending = undefined;
      const { left, top, width, height } = scene.getBoundingClientRect();
      if (!width || !height) return;
      const x = (sample.x - left) / width;
      const y = 1 - (sample.y - top) / height;
      if (x < 0 || x > 1 || y < 0 || y > 1) {
        pointer = undefined;
        return;
      }
      const continuous = !sample.fresh && pointer?.id === sample.id && sample.time - pointer.time < 180;
      const clamp = v => Math.max(-470, Math.min(470, v));
      const dx = continuous ? clamp((sample.x - pointer.x) * 7) : 90;
      const dy = continuous ? clamp((pointer.y - sample.y) * 7) : 60;
      pointer = sample;
      splat(x, y, dx, dy, continuous ? .22 : .32);
    }

    function draw(now) {
      if (document.hidden) return pause();
      if (previous === undefined || now - previous >= 30) {
        const elapsed = previous === undefined ? 1 / 60 : (now - previous) / 1000;
        age += Math.min(.1, elapsed);
        while (next < openingSplats.length && openingSplats[next][0] <= age) {
          const [, x, y, dx, dy] = openingSplats[next++];
          splat(x, y, dx, dy, .75);
        }
        if (age >= ambientAt) {
          const angle = Math.random() * Math.PI * 2;
          splat(.07 + Math.random() * .86, .10 + Math.random() * .80, 170 * Math.cos(angle), 170 * Math.sin(angle), .46);
          ambientAt = age + 2.8 + Math.random() * 1.7;
        }
        if (pending) drawPointer();
        fluid.step(Math.min(.034, elapsed));
        fluid.render();
        previous = now;
      }
      frame = requestAnimationFrame(draw);
    }
    syncVisibility();
  };
})();
