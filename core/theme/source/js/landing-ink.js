(() => {
  const splats = [
    // Time, offset from the title, velocity, and dye strength.
    [0, -.036, .022, -340, 145, .86],
    [.07, .041, .034, 370, 38, .78],
    [.15, .006, -.024, 110, -270, .72],
    [.25, -.069, -.022, -310, -115, .57],
    [.37, .079, .003, 340, -160, .62],
    [.53, -.024, .062, -170, 160, .45],
  ];

  function channels(value) {
    const tint = value.trim();
    const hex = tint.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    const rgb = tint.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    return (hex || rgb)?.slice(1).map(channel => parseInt(channel, hex ? 16 : 10) / 255);
  }

  window.playLandingInk = (scene, title) => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches || !scene || !window.createAquaInk) return;
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const style = getComputedStyle(scene);
    const glow = channels(style.getPropertyValue('--landscape-glow'));
    const mist = channels(style.getPropertyValue('--landscape-mist'));
    if (!glow || !mist) return;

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

    const label = title.getBoundingClientRect();
    const centerY = 1 - (label.top + label.height * .5 - bounds.top) / bounds.height;
    const aspect = bounds.width / bounds.height;
    let frame;
    function stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener('pagehide', stop);
      motion.removeEventListener('change', stop);
      canvas.removeEventListener('webglcontextlost', stop);
      canvas.remove();
      fluid.dispose();
    }

    canvas.className = 'hero-ink';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.opacity = 0;
    scene.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', stop);
    window.addEventListener('pagehide', stop);
    motion.addEventListener('change', stop);

    let start, previous, next = 0;
    function draw(now) {
      start ??= now;
      const age = (now - start) / 1000;
      if (age >= 4.4) return stop();
      if (previous === undefined || now - previous >= 30) {
        while (next < splats.length && splats[next][0] <= age) {
          const [, x, y, dx, dy, strength] = splats[next];
          const blend = next++ % 2 ? .33 : .83;
          const [r, g, b] = glow.map((channel, i) => (channel * blend + mist[i] * (1 - blend)) * strength);
          fluid.splat(.5 + x / Math.max(1, aspect), centerY + y, dx, dy, { r, g, b });
        }
        fluid.step(previous === undefined ? 1 / 60 : Math.min(.034, (now - previous) / 1000));
        fluid.render();
        const fade = Math.min(1, Math.max(0, (age - 2.1) / 2.3));
        canvas.style.opacity = .9 * Math.min(1, age / .16) * (1 - fade * fade * (3 - 2 * fade));
        previous = now;
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  };
})();
