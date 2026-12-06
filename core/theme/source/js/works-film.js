(() => {
    const film = document.querySelector('.works-film');
    const root = document.documentElement;
    if (!film) return;
    const panel = film.closest('.browse-panel');
    const header = document.getElementById('header');
    const brand = header.querySelector('#brand');
    const waveLayer = header.nextElementSibling;
    const waves = waveLayer?.querySelector('.waves');
    const scroll = film.querySelector('.works-film-scroll');
    const canvas = film.querySelector('.works-film-canvas');
    const frames = [...film.querySelectorAll('.works-film-frame')];
    const backdrops = [...header.querySelectorAll('.works-film-backdrop img')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, pitch = 0, filmAspect;
    let paintFrame = 0, glideFrame = 0, wheelTimer = 0, drag = null, draggedAt = -Infinity;
    let render, loading, centeredSlot, centeredPosition, active = false;
    let position = 0, selected = -1, backdropIndex = 0, backdropRevision = 0, snapDestination;
    const copies = [];
    const wrap = (index, count) => ((index % count) + count) % count;

    function getOffset() {
        return active ? position * pitch : scroll.scrollLeft;
    }

    function setOffset(offset) {
        if (active) {
            position = offset / pitch;
            requestPaint();
        } else {
            scroll.scrollLeft = offset;
            updateSelection();
        }
    }

    function flatOffset(index) {
        const frame = frames[index];
        return frame.offsetLeft + (frame.offsetWidth - width) / 2;
    }

    function nearestSlot(offset = getOffset()) {
        if (active) return centeredSlot(offset / pitch);
        return frames.reduce((best, _, i) =>
            Math.abs(flatOffset(i) - offset) < Math.abs(flatOffset(best) - offset) ? i : best, 0);
    }

    function slotOffset(slot) {
        return active ? centeredPosition(slot) * pitch : flatOffset(Math.max(0, Math.min(frames.length - 1, slot)));
    }

    function frameSlot(index) {
        const near = nearestSlot(), count = frames.length + copies.length;
        return active ? index + Math.round((near - index) / count) * count : index;
    }

    function updateSelection() {
        if (!pitch) return -1;
        const current = wrap(nearestSlot(), active ? frames.length + copies.length : frames.length);
        const work = current % frames.length;
        for (const [index, frame] of [...frames, ...copies].entries()) {
            frame.toggleAttribute('data-selected', index === current);
            if (index < frames.length && frame.firstElementChild.matches('a')) {
                if (index === work) frame.firstElementChild.setAttribute('aria-current', 'true');
                else frame.firstElementChild.removeAttribute('aria-current');
            }
        }
        if (selected === work) return current;
        selected = work;
        const revision = ++backdropRevision;
        const image = frames[work].querySelector('img');
        if (!image) {
            for (const layer of backdrops) layer.removeAttribute('data-visible');
        } else {
            image.decode().then(() => {
                if (revision !== backdropRevision || backdrops.length < 2) return;
                const next = 1 - backdropIndex;
                backdrops[next].src = image.currentSrc || image.src;
                backdrops[next].setAttribute('data-visible', '');
                backdrops[backdropIndex].removeAttribute('data-visible');
                backdropIndex = next;
            }).catch(() => {
                if (revision === backdropRevision) for (const layer of backdrops) layer.removeAttribute('data-visible');
            });
        }
        return current;
    }

    function paint(now = performance.now()) {
        paintFrame = 0;
        if (!active || !width || !height || !pitch) return;
        render(position, width, height, updateSelection(), now, scroll.matches(':focus-visible'));
    }

    function resize() {
        const previousWidth = width;
        if (active) film.style.setProperty('--film-fit-width', `${Math.floor(panel.clientHeight / filmAspect)}px`);
        width = scroll.clientWidth;
        film.style.setProperty('--film-scroll-width', `${width}px`);
        header.style.setProperty('--film-title-half-height', `${brand.getBoundingClientRect().height / 2}px`);
        if (waves) {
            const box = waves.getBoundingClientRect();
            const view = waves.viewBox.baseVal;
            const crest = waves.querySelector('#gentle-wave').getBBox().y;
            const waveTop = waveLayer.offsetTop - header.offsetTop + box.top - waveLayer.getBoundingClientRect().top
                + (crest - view.y) * box.height / view.height;
            header.style.setProperty('--film-svg-wave-top', `${waveTop}px`);
        }
        if (active) {
            film.style.setProperty('--film-depth-height', `${width * filmAspect}px`);
            header.style.setProperty('--film-hero-depth-height', `${header.clientWidth * filmAspect}px`);
        } else {
            header.style.removeProperty('--film-hero-depth-height');
        }
        height = scroll.clientHeight;
        pitch = frames[0].getBoundingClientRect().width;
        if (!active && width !== previousWidth && pitch) {
            setOffset(flatOffset(selected < 0 ? Math.min(2, frames.length - 1) : selected));
        }
        if (paintFrame) cancelAnimationFrame(paintFrame);
        paint();
    }

    function requestPaint() {
        if (active && !paintFrame) paintFrame = requestAnimationFrame(paint);
    }

    function watchPixelRatio() {
        matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => {
            requestPaint();
            watchPixelRatio();
        }, { once: true });
    }

    function setDepth(state) {
        stopMotion();
        if (state) position = centeredPosition(Math.max(0, selected));
        active = state;
        for (const copy of copies) copy.hidden = !state;
        film.toggleAttribute('data-depth', state);
        resize();
        if (!state && pitch) setOffset(flatOffset(Math.max(0, selected)));
    }

    async function updateDepth() {
        if (reduced.matches) {
            stopMotion();
            if (active) setDepth(false);
            else if (pitch) snap(nearestSlot());
            return;
        }
        loading ??= import('./works-film-scene.js').then(({ createFilmScene, visibleFilmFrames, filmHeightPerWidth, centeredFilmSlot, centeredFilmPosition }) => {
            const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
            if (!gl?.getExtension('OES_standard_derivatives')) return null;
            filmAspect = filmHeightPerWidth;
            centeredSlot = centeredFilmSlot;
            centeredPosition = centeredFilmPosition;
            const count = Math.ceil(visibleFilmFrames / frames.length) * frames.length;
            for (let i = frames.length; i < count; i++) {
                const copy = frames[i % frames.length].cloneNode(true);
                copy.hidden = true;
                copy.setAttribute('aria-hidden', 'true');
                copy.firstElementChild.tabIndex = -1;
                frames[0].parentNode.append(copy);
                copies.push(copy);
            }
            return createFilmScene(canvas, gl, [...frames, ...copies], requestPaint);
        }).catch(() => null);
        render = await loading;
        if (!reduced.matches && render) setDepth(true);
    }

    async function waitForForeground() {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
        if (root.classList.contains('page-transition-pending')) {
            await new Promise(resolve => document.addEventListener('page-transition-reveal', resolve, { once: true }));
        }
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }

    async function revealHero(depth) {
        try {
            const title = brand.querySelector('.artboard');
            const style = getComputedStyle(title);
            await Promise.all([
                depth,
                waitForForeground(),
                document.fonts.load(`${style.fontSize} ${style.fontFamily}`, title.textContent).catch(() => {}),
            ]);
            resize();
        } finally {
            root.classList.replace('works-film-pending', 'works-film-ready');
        }
    }

    function stopMotion() {
        clearTimeout(wheelTimer);
        wheelTimer = 0;
        cancelAnimationFrame(glideFrame);
        glideFrame = 0;
        snapDestination = undefined;
    }

    function snap(slot) {
        stopMotion();
        const start = getOffset(), end = slotOffset(slot);
        if (reduced.matches || Math.abs(end - start) < 1) {
            setOffset(end);
            return;
        }
        snapDestination = end;
        const started = performance.now();
        const duration = Math.min(360, 140 + Math.abs(end - start) * .18);
        const step = now => {
            const progress = Math.min(1, (now - started) / duration);
            setOffset(start + (end - start) * (1 - (1 - progress) ** 3));
            if (progress < 1) glideFrame = requestAnimationFrame(step);
            else stopMotion();
        };
        glideFrame = requestAnimationFrame(step);
    }

    function glide(velocity) {
        if (reduced.matches || Math.abs(velocity) < .08) return snap(nearestSlot());
        let last = performance.now(), offset = getOffset();
        const step = now => {
            const dt = Math.min(now - last, 32);
            last = now;
            offset += velocity * dt;
            const limit = scroll.scrollWidth - scroll.clientWidth;
            setOffset(offset);
            velocity *= Math.exp(-dt / 105);
            if ((!active && (offset <= 0 || offset >= limit)) || Math.abs(velocity) < .035) return snap(nearestSlot());
            glideFrame = requestAnimationFrame(step);
        };
        glideFrame = requestAnimationFrame(step);
    }

    scroll.addEventListener('scroll', () => {
        if (!active) updateSelection();
    }, { passive: true });
    scroll.addEventListener('focusin', event => {
        const index = frames.indexOf(event.target.closest('.works-film-frame'));
        if (index >= 0 && event.target.matches(':focus-visible')) snap(frameSlot(index));
        requestPaint();
    });
    scroll.addEventListener('focusout', requestPaint);
    canvas.addEventListener('webglcontextlost', () => {
        loading = Promise.resolve(null);
        setDepth(false);
    });
    scroll.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        stopMotion();
        draggedAt = -Infinity;
        drag = {
            id: event.pointerId, x: event.clientX, y: event.clientY, start: getOffset(),
            lastX: event.clientX, time: event.timeStamp, velocity: 0, active: false
        };
    });
    scroll.addEventListener('pointermove', event => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        if (!drag.active) {
            if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
            drag.active = true;
            scroll.setPointerCapture(event.pointerId);
            scroll.dataset.dragging = '';
        }
        if (event.cancelable) event.preventDefault();
        if (event.clientX !== drag.lastX) {
            drag.velocity = Math.max(-2.5, Math.min(2.5, (drag.lastX - event.clientX) / Math.max(1, event.timeStamp - drag.time)));
            drag.lastX = event.clientX;
            drag.time = event.timeStamp;
        }
        setOffset(drag.start - dx);
    });
    function endDrag(event) {
        if (!drag || drag.id !== event.pointerId) return;
        if (drag.active) {
            draggedAt = performance.now();
            delete scroll.dataset.dragging;
            glide(event.type === 'pointerup' && event.timeStamp - drag.time < 140 ? drag.velocity : 0);
        }
        drag = null;
    }
    window.addEventListener('pointerup', endDrag);
    scroll.addEventListener('pointercancel', endDrag);
    scroll.addEventListener('lostpointercapture', event => {
        if (event.target === scroll) endDrag(event);
    });
    scroll.addEventListener('click', event => {
        if (event.detail && performance.now() - draggedAt < 400) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        const frame = event.target.closest('.works-film-frame');
        const index = [...frames, ...copies].indexOf(frame);
        if (index < 0 || !event.detail || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const slot = frameSlot(index);
        if (Math.abs(getOffset() - slotOffset(slot)) >= 2) {
            event.preventDefault();
            snap(slot);
        }
    }, { capture: true });
    scroll.addEventListener('dragstart', event => event.preventDefault());

    scroll.addEventListener('wheel', event => {
        if (event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
        const delta = event.deltaX || event.deltaY;
        if (!delta || !event.cancelable || (!active && scroll.scrollWidth <= width)) return;
        event.preventDefault();
        stopMotion();
        const pixels = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1);
        setOffset(getOffset() + pixels);
        wheelTimer = setTimeout(() => glide(Math.max(-2, Math.min(2, pixels / 55))), 90);
    }, { passive: false });
    scroll.addEventListener('keydown', event => {
        const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
        if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        snap(nearestSlot(snapDestination ?? getOffset()) + direction);
    });
    window.addEventListener('pagehide', stopMotion);
    panel.addEventListener('browse-panel-close', stopMotion);
    const observer = new ResizeObserver(resize);
    observer.observe(panel);
    observer.observe(scroll);
    observer.observe(brand);
    if (waves) observer.observe(waves);
    new MutationObserver(requestPaint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    watchPixelRatio();
    reduced.addEventListener('change', updateDepth);
    resize();
    revealHero(updateDepth());
})();
