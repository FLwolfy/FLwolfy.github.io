(() => {
    const film = document.querySelector('.works-film');
    if (!film) return;
    const scroll = film.querySelector('.works-film-scroll');
    const canvas = film.querySelector('.works-film-canvas');
    const header = film.closest('#header');
    const frames = [...film.querySelectorAll('.works-film-frame')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, pitch = 0;
    let paintFrame = 0, glideFrame = 0, drag = null, draggedAt = -Infinity;
    let render, titleEdge, loading, active = false;
    let position = 1;
    const copies = [];

    function getOffset() {
        return active ? position * pitch : scroll.scrollLeft;
    }

    function setOffset(offset) {
        if (active) {
            position = offset / pitch;
            requestPaint();
        } else {
            scroll.scrollLeft = offset;
        }
    }

    function paint() {
        paintFrame = 0;
        if (!active || !width || !height || !pitch) return;
        render(position, width, height);
    }

    function resize() {
        width = scroll.clientWidth;
        height = scroll.clientHeight;
        pitch = frames[0].getBoundingClientRect().width;
        if (active) {
            header.style.setProperty('--film-title-edge', `${film.offsetTop + titleEdge(width, height)}px`);
        } else {
            header.style.removeProperty('--film-title-edge');
        }
        if (paintFrame) cancelAnimationFrame(paintFrame);
        paint();
    }

    function requestPaint() {
        if (active && !paintFrame) paintFrame = requestAnimationFrame(paint);
    }

    function setDepth(state) {
        active = state;
        for (const copy of copies) copy.hidden = !state;
        film.toggleAttribute('data-depth', state);
        resize();
    }

    async function updateDepth() {
        if (reduced.matches) {
            stopGlide();
            if (active) setDepth(false);
            return;
        }
        loading ??= import('./works-film-scene.js').then(({ createFilmScene, filmTitleEdge, visibleFilmFrames }) => {
            titleEdge = filmTitleEdge;
            const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
            if (!gl) return null;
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

    function stopGlide() {
        cancelAnimationFrame(glideFrame);
        glideFrame = 0;
    }

    function glide(velocity) {
        if (reduced.matches || Math.abs(velocity) < .08) return;
        let last = performance.now(), offset = getOffset();
        const step = now => {
            if (reduced.matches) return stopGlide();
            const dt = Math.min(now - last, 32);
            last = now;
            offset += velocity * dt;
            const limit = scroll.scrollWidth - scroll.clientWidth;
            setOffset(offset);
            velocity *= Math.exp(-dt / 105);
            if ((!active && (offset <= 0 || offset >= limit)) || Math.abs(velocity) < .035) return stopGlide();
            glideFrame = requestAnimationFrame(step);
        };
        glideFrame = requestAnimationFrame(step);
    }

    scroll.addEventListener('scroll', requestPaint, { passive: true });
    scroll.addEventListener('pointerover', requestPaint);
    scroll.addEventListener('pointerout', requestPaint);
    scroll.addEventListener('focusin', event => {
        if (active) {
            const index = frames.indexOf(event.target.closest('.works-film-frame'));
            if (index >= 0 && !(parseFloat(event.target.style.getPropertyValue('--film-hit-w')) > 0)) {
                const count = frames.length + copies.length;
                const near = position + 1;
                const slot = index + Math.round((near - index) / count) * count;
                setOffset((slot - 1) * pitch);
            }
        }
        requestPaint();
    });
    scroll.addEventListener('focusout', requestPaint);
    canvas.addEventListener('webglcontextlost', () => {
        loading = Promise.resolve(null);
        setDepth(false);
    });
    scroll.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        stopGlide();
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
            if (event.type === 'pointerup' && event.timeStamp - drag.time < 140) glide(drag.velocity);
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
        }
    }, { capture: true });
    scroll.addEventListener('dragstart', event => event.preventDefault());

    scroll.addEventListener('wheel', event => {
        if (event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
        const delta = event.deltaX || event.deltaY;
        if (!delta || !event.cancelable || (!active && scroll.scrollWidth <= width)) return;
        event.preventDefault();
        stopGlide();
        setOffset(getOffset() + delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1));
    }, { passive: false });
    scroll.addEventListener('keydown', event => {
        const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
        if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        stopGlide();
        setOffset(getOffset() + direction * pitch);
    });
    window.addEventListener('pagehide', stopGlide);
    new ResizeObserver(resize).observe(scroll);
    reduced.addEventListener('change', updateDepth);
    resize();
    updateDepth();
})();
