(() => {
  const STEP = 1 / 30;
  const DURATION = 5;

  function channels(value) {
    const tint = value.trim();
    const hex = tint.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    const rgb = tint.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    return (hex || rgb)?.slice(1).map(channel => parseInt(channel, hex ? 16 : 10) / 255);
  }

  window.playLandingInk = (scene, title, onBurst) => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches || !scene || !window.createAquaInk) return onBurst?.();
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return onBurst?.();
    const style = getComputedStyle(scene);
    const glow = channels(style.getPropertyValue('--landscape-glow'));
    const mist = channels(style.getPropertyValue('--landscape-mist'));
    if (!glow || !mist) return onBurst?.();

    const portrait = bounds.height > bounds.width;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, (portrait ? 700 : 900) / Math.max(bounds.width, bounds.height));
    canvas.width = Math.max(1, Math.round(bounds.width * scale));
    canvas.height = Math.max(1, Math.round(bounds.height * scale));
    const fluid = window.createAquaInk(canvas, {
      simResolution: portrait ? 76 : 100,
      dyeResolution: portrait ? 256 : 384,
    });
    if (!fluid) return onBurst?.();

    const label = title.parentElement.getBoundingClientRect();
    const jets = Number(title.parentElement.dataset?.inkJets ?? 10);
    const brightness = title.parentElement.dataset?.inkBrightness ?? 1;
    const centerX = (label.left + label.width / 2 - bounds.left) / bounds.width;
    const centerY = 1 - (label.top + label.height / 2 - bounds.top) / bounds.height;
    const unit = Math.min(bounds.width, bounds.height);
    const radius = unit * .068;
    const rotation = Math.random() * Math.PI * 2;
    let frame, previous, elapsed = STEP, tick = 0;

    function signalBurst() {
      onBurst?.();
      onBurst = undefined;
    }

    function stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener('pagehide', stop);
      motion.removeEventListener('change', stop);
      canvas.removeEventListener('webglcontextlost', stop);
      canvas.remove();
      fluid.dispose();
      signalBurst();
    }

    canvas.className = 'hero-ink';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.opacity = 0;
    canvas.style.setProperty('--landing-ink-brightness', brightness);
    scene.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', stop);
    window.addEventListener('pagehide', stop);
    motion.addEventListener('change', stop);

    function jet(index) {
      const angle = rotation + index * Math.PI * 2 / jets;
      const x = Math.cos(angle), y = Math.sin(angle);
      const speed = 560 + Math.random() * 350;
      const shade = Math.random();
      const density = .34 + .46 * shade;
      const [r, g, b] = glow.map((channel, i) => (mist[i] + (channel - mist[i]) * shade) * density);
      fluid.splat(
        centerX + x * radius / bounds.width,
        centerY + y * radius / bounds.height,
        x * speed * unit / bounds.width,
        y * speed * unit / bounds.height,
        { r, g, b },
      );
    }

    function draw(now) {
      elapsed += Math.min(STEP * 2, (now - (previous ?? now)) / 1000);
      previous = now;
      if (elapsed + 1e-7 >= STEP) {
        while (elapsed + 1e-7 >= STEP) {
          if (tick * STEP >= DURATION) return stop();
          if (tick === 0) {
            for (let i = 0; i < jets; i++) jet(i);
          }
          fluid.step(STEP);
          tick++;
          elapsed -= STEP;
        }
        fluid.render();
        const age = tick * STEP;
        const fade = Math.max(0, (age - 2.3) / (DURATION - 2.3));
        canvas.style.opacity = .8 * Math.min(1, age / .16) * (1 - fade * fade * (3 - 2 * fade));
        signalBurst();
      }
      frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
  };
})();
