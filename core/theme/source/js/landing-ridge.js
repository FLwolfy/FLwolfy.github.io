(() => {
  const landscape = document.querySelector('.hero-landscape');
  const tooltip = document.querySelector('.ridge-tooltip');
  if (!landscape || !tooltip) return;

  const waves = document.getElementById('waves');
  const canHover = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const hourLine = tooltip.querySelector('.ridge-tooltip-hour');
  const totalLine = tooltip.querySelector('.ridge-tooltip-total');
  const weeksLine = tooltip.querySelector('.ridge-tooltip-weeks');
  const number = new Intl.NumberFormat(document.documentElement.lang || undefined);
  let active, counts, lastHour;

  const format = (template, ...values) => template.replace(/%s/g, () => values.shift());
  const hide = () => {
    active?.removeAttribute('data-ridge-active');
    tooltip.removeAttribute('data-visible');
  };

  landscape.addEventListener('animationend', event => {
    if (event.target === landscape && event.animationName === 'landing-mountains-in') {
      landscape.setAttribute('data-ridges-ready', '');
    }
  });

  function show(event) {
    const layer = event.target.closest('.mountain-ridge-hit')?.parentElement;
    if (!canHover.matches || event.pointerType === 'touch' || !layer?.dataset.activity) return hide();

    if (layer !== active) {
      hide();
      const activity = JSON.parse(layer.dataset.activity);
      active = layer;
      counts = activity.counts;
      lastHour = undefined;
      totalLine.textContent = format(tooltip.dataset.total, number.format(counts.reduce((a, b) => a + b, 0)));
      weeksLine.textContent = format(tooltip.dataset.weeks, activity.firstWeek, activity.lastWeek, activity.stride);
    }

    const { left, top, width, height } = landscape.getBoundingClientRect();
    if (!width || !height) return hide();
    const x = event.clientX - left;
    const y = event.clientY - top;
    const hour = Math.max(0, Math.min(counts.length - 1, Math.round(x / width * (counts.length - 1))));
    if (hour !== lastHour) {
      lastHour = hour;
      const hh = String(hour).padStart(2, '0');
      hourLine.textContent = format(tooltip.dataset.hour, hh, hh, number.format(counts[hour]));
    }

    const gap = parseFloat(getComputedStyle(tooltip).getPropertyValue('--ridge-tooltip-gap'));
    const place = (point, size, limit) => Math.max(gap, Math.min(limit - size - gap,
      point + gap + size <= limit - gap ? point + gap : point - size - gap));
    const waterline = waves ? Math.min(height, waves.getBoundingClientRect().top - top) : height;
    tooltip.style.transform = `translate(${place(x, tooltip.offsetWidth, width)}px, ${place(y, tooltip.offsetHeight, waterline)}px)`;
    layer.setAttribute('data-ridge-active', '');
    tooltip.setAttribute('data-visible', '');
  }

  landscape.addEventListener('pointerover', show);
  landscape.addEventListener('pointermove', show);
  landscape.addEventListener('pointerleave', hide);
  landscape.addEventListener('pointercancel', hide);
  canHover.addEventListener('change', hide);
})();
