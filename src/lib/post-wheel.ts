import { follow, wheelPose, wrap } from './wheel-motion.mjs';

type Item = { title: string; summary: string; topic: string; href: string };

function mount(wheel: HTMLElement) {
  const items: Item[] = JSON.parse(wheel.dataset.items ?? '[]');
  const track = wheel.querySelector<HTMLElement>('[data-wheel-track]');
  const title = wheel.querySelector('[data-wheel-title]');
  const summary = wheel.querySelector('[data-wheel-summary]');
  const link = wheel.querySelector<HTMLAnchorElement>('[data-wheel-link]');
  const count = wheel.querySelector('[data-wheel-count]');
  const slots = Array.from(wheel.querySelectorAll<HTMLElement>('[data-wheel-slot]'), (element) => ({
    element, topic: element.querySelector('span'), title: element.querySelector('strong'), index: -1,
  }));
  if (items.length < 2 || !track || !title || !summary || !link || !count || !slots.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let position = 0;
  let target = 0;
  let frame = 0;
  let previousTime = 0;
  let snapTimer: ReturnType<typeof setTimeout>;
  let active = 0;
  let drag: { id: number; y: number; start: number; moved: boolean } | undefined;
  const decimal = (value: number) => String(value).padStart(2, '0');

  function paint(value: number) {
    const lead = Math.round(value) - Math.floor(slots.length / 2);
    for (let distance = 0; distance < slots.length; distance++) {
      const unit = lead + distance;
      const slot = slots[wrap(unit, slots.length)];
      const index = wrap(unit, items.length);
      if (slot.index !== index) {
        if (slot.topic) slot.topic.textContent = items[index].topic;
        if (slot.title) slot.title.textContent = items[index].title;
        slot.index = index;
      }
      const pose = wheelPose(unit - value);
      slot.element.style.transform = `translate3d(${pose.x}px, calc(-50% + ${pose.y}px), 0) scale(${pose.scale})`;
      slot.element.style.opacity = String(pose.opacity * Math.min(1, Math.max(0, (slots.length / 2 - Math.abs(unit - value)) * 2)));
    }
  }

  function updateSelection() {
    const next = wrap(Math.round(position), items.length);
    if (next === active || !title || !summary || !link || !count) return;
    active = next;
    const item = items[next];
    title.textContent = item.title;
    summary.textContent = item.summary;
    link.href = item.href;
    count.textContent = `${decimal(next + 1)} / ${decimal(items.length)} · ${item.title}`;
  }

  function animate(now: number) {
    const elapsed = previousTime ? Math.min(now - previousTime, 48) : 16;
    position = follow(position, target, elapsed, reduced.matches);
    paint(position);
    if (position !== target) {
      previousTime = now;
      frame = requestAnimationFrame(animate);
    } else {
      previousTime = frame = 0;
      if (Number.isInteger(target)) updateSelection();
    }
  }

  function move(value: number, snap = false) {
    target = reduced.matches ? Math.round(value) : value;
    clearTimeout(snapTimer);
    if (snap) snapTimer = setTimeout(() => move(Math.round(target)), 85);
    if (!frame) frame = requestAnimationFrame(animate);
  }

  wheel.querySelector('[data-previous]')?.addEventListener('click', () => move(Math.round(target) - 1));
  wheel.querySelector('[data-next]')?.addEventListener('click', () => move(Math.round(target) + 1));
  track.addEventListener('keydown', (event) => {
    const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    move(Math.round(target) + direction);
  });
  track.addEventListener('wheel', (event) => {
    if (event.ctrlKey || !event.deltaY || !event.cancelable) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 / 105 : event.deltaMode === 1 ? .32 : 1);
    move(reduced.matches ? target + Math.sign(delta) : position + Math.max(-3, Math.min(3, target + delta - position)), true);
  }, { passive: false });
  track.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, y: event.clientY, start: target, moved: false };
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const delta = drag.y - event.clientY;
    if (Math.abs(delta) > 4) drag.moved = true;
    if (drag.moved) move(drag.start + delta / 42);
  });
  track.addEventListener('lostpointercapture', () => {
    if (drag?.moved) move(Math.round(target));
    drag = undefined;
  });
  paint(position);
  wheel.hidden = false;
}

document.querySelectorAll<HTMLElement>('[data-post-wheel]').forEach(mount);
