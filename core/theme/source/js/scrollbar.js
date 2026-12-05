(function () {
    const root = document.documentElement;
    const page = document.scrollingElement;
    if (!page) return;

    const lockSelector = '.page-transition-pending, .page-transition-leaving, .home-intro:not(.home-intro-arriving)';
    const axes = [
        { name: 'vertical', size: 'Height', scroll: 'scrollTop', coord: 'clientY', origin: 'top', start: 'top', end: 'bottom', extent: 'height' },
        { name: 'horizontal', size: 'Width', scroll: 'scrollLeft', coord: 'clientX', origin: 'left', start: 'left', end: 'right', extent: 'width' }
    ];
    const overflow = /^(auto|scroll|overlay)$/;
    const states = [];
    let nextId = 0;
    let frame = 0;

    function metrics(length, viewport, total, scroll, minimum = 24) {
        const maximum = Math.max(0, total - viewport);
        const size = Math.min(length, Math.max(minimum, length * viewport / total || 0));
        const travel = Math.max(0, length - size);
        return { maximum, size, travel, offset: maximum ? travel * Math.max(0, Math.min(scroll, maximum)) / maximum : 0 };
    }

    function render() {
        frame = 0;
        const width = root.clientWidth;
        const height = root.clientHeight;
        const gap = 4;
        for (const state of states) {
            const { axis, track, thumb, target, documentTrack } = state;
            const box = documentTrack ? { top: 0, left: 0, right: width, bottom: height } : target?.getBoundingClientRect();
            const vert = axis.name === 'vertical';
            const start = box ? Math.max(0, box[axis.start]) + gap : 0;
            const end = box ? Math.min(vert ? height : width, box[axis.end]) - gap : 0;
            const cross = box ? Math.min(vert ? width : height, vert ? box.right : box.bottom) : 0;
            const length = Math.max(0, end - start);
            track.hidden = !target?.isConnected || length < 24 || cross <= 16 ||
                (!documentTrack && !overflows(target, axis)) ||
                target['scroll' + axis.size] <= target['client' + axis.size] + 1;
            if (track.hidden) continue;
            state.data = metrics(length, target['client' + axis.size], target['scroll' + axis.size], target[axis.scroll]);
            const data = state.data;
            track.style[axis.origin] = start + 'px';
            track.style[vert ? 'left' : 'top'] = cross - 16 + 'px';
            track.style[axis.extent] = length + 'px';
            thumb.style[axis.extent] = data.size + 'px';
            thumb.style.transform = vert ? `translateY(${data.offset}px)` : `translateX(${data.offset}px)`;
            track.setAttribute('aria-valuenow', String(Math.round(100 * target[axis.scroll] / data.maximum)));
        }
    }

    function queue() {
        if (!frame) frame = requestAnimationFrame(render);
    }

    function wake(state) {
        clearTimeout(state.timer);
        state.track.classList.add('is-awake');
        if (!state.hover && !state.drag) {
            state.timer = setTimeout(() => state.track.classList.remove('is-awake'), 850);
        }
        queue();
    }

    function cancelTrackScroll(state) {
        cancelAnimationFrame(state.scrollFrame);
        state.scrollFrame = 0;
    }

    function scrollTrackTo(state, destination) {
        cancelTrackScroll(state);
        const { axis, target } = state;
        const start = target[axis.scroll];
        if (start === destination || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            target[axis.scroll] = destination;
            wake(state);
            return;
        }
        const started = performance.now();
        function animate(now) {
            state.scrollFrame = 0;
            if (root.matches(lockSelector)) return;
            const progress = Math.min((now - started) / 360, 1);
            target[axis.scroll] = destination - (destination - start) * (1 - progress) ** 3;
            wake(state);
            if (progress < 1) state.scrollFrame = requestAnimationFrame(animate);
        }
        wake(state);
        state.scrollFrame = requestAnimationFrame(animate);
    }

    function overflows(target, axis, style = getComputedStyle(target)) {
        return target['scroll' + axis.size] > target['client' + axis.size] + 1 &&
            overflow.test(axis.name === 'vertical' ? style.overflowY : style.overflowX);
    }

    function connect(state, target) {
        if (!target || state.drag || state.track === document.activeElement && state.target !== target) return;
        if (state.target !== target) {
            if (state.target) state.observer.unobserve(state.target);
            state.target = target;
            state.observer.observe(target);
        }
        if (!target.id) {
            let id;
            do id = 'site-scroll-area-' + ++nextId;
            while (document.getElementById(id));
            target.id = id;
        }
        state.track.setAttribute('aria-controls', target.id);
        wake(state);
    }

    function create(axis, documentTrack) {
        const track = document.createElement('div');
        const thumb = document.createElement('span');
        const state = { axis, track, thumb, target: documentTrack ? page : null, documentTrack, observer: new ResizeObserver(queue) };
        track.className = 'site-scrollbar';
        track.hidden = true;
        track.tabIndex = 0;
        track.setAttribute('role', 'scrollbar');
        track.setAttribute('aria-orientation', axis.name);
        track.setAttribute('aria-label', (documentTrack ? 'Page' : 'Scroll area') + ' ' + axis.name + ' scroll');
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', '100');
        thumb.className = 'site-scroll-thumb';
        track.append(thumb);
        document.body.append(track);
        if (documentTrack) track.setAttribute('aria-controls', 'container');

        track.addEventListener('pointerenter', () => { state.hover = true; wake(state); });
        track.addEventListener('pointerleave', () => { state.hover = false; wake(state); });
        track.addEventListener('focus', () => wake(state));
        function pointerDestination(point, grab) {
            const data = state.data;
            return Math.max(0, Math.min(1, (point - grab) / data.travel)) * data.maximum;
        }
        track.addEventListener('pointerdown', event => {
            if (event.button !== 0 || !state.data?.travel || !state.data.maximum || state.drag || root.matches(lockSelector)) return;
            event.preventDefault();
            const start = event[axis.coord];
            const point = start - track.getBoundingClientRect()[axis.origin];
            const { offset, size } = state.data;
            const onThumb = point >= offset && point <= offset + size;
            const grab = onThumb ? point - offset : size / 2;
            const pending = documentTrack && !onThumb;
            state.drag = { id: event.pointerId, grab, start, pending };
            track.setPointerCapture(event.pointerId);
            if (pending) scrollTrackTo(state, pointerDestination(point, grab));
            else {
                track.classList.add('is-dragging');
                if (!onThumb) state.target[axis.scroll] = pointerDestination(point, grab);
                wake(state);
            }
        });
        track.addEventListener('pointermove', event => {
            const { drag } = state;
            if (drag?.id !== event.pointerId || !state.data?.travel || root.matches(lockSelector)) return;
            const coord = event[axis.coord];
            if (drag.pending) {
                if (Math.abs(coord - drag.start) < 4) return;
                cancelTrackScroll(state);
                drag.pending = false;
                track.classList.add('is-dragging');
            }
            state.target[axis.scroll] = pointerDestination(coord - track.getBoundingClientRect()[axis.origin], drag.grab);
            wake(state);
        });
        track.addEventListener('lostpointercapture', () => {
            state.drag = null;
            track.classList.remove('is-dragging');
            wake(state);
        });
        track.addEventListener('keydown', event => {
            if (root.matches(lockSelector) || !state.data || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const vertical = axis.name === 'vertical';
            const value = state.target[axis.scroll];
            const step = state.target['client' + axis.size] * .9;
            const movements = { Home: 0, End: state.data.maximum, PageUp: value - step, PageDown: value + step };
            movements[vertical ? 'ArrowUp' : 'ArrowLeft'] = value - 40;
            movements[vertical ? 'ArrowDown' : 'ArrowRight'] = value + 40;
            if (!Object.hasOwn(movements, event.key)) return;
            event.preventDefault();
            state.target[axis.scroll] = movements[event.key];
            wake(state);
        });
        states.push(state);
        return state;
    }

    const main = axes.map(axis => create(axis, true));
    const nested = axes.map(axis => create(axis, false));
    function cancelPageTrackScroll() {
        for (const state of main) cancelTrackScroll(state);
    }
    window.addEventListener('wheel', cancelPageTrackScroll, { capture: true, passive: true });
    window.addEventListener('pointerdown', cancelPageTrackScroll, { capture: true, passive: true });
    window.addEventListener('pagehide', cancelPageTrackScroll);
    window.addEventListener('keydown', event => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancelPageTrackScroll();
    }, { capture: true });
    const pageObserver = new ResizeObserver(queue);
    pageObserver.observe(root);
    pageObserver.observe(document.getElementById('container') || document.body);
    window.addEventListener('resize', queue, { passive: true });
    window.addEventListener('pageshow', queue);
    document.addEventListener('scroll', event => {
        const target = event.target;
        if (target === document || target === page) {
            for (const state of main) wake(state);
        } else if (target instanceof HTMLElement && target !== document.body) {
            for (const state of nested) if (overflows(target, state.axis)) connect(state, target);
        }
        queue();
    }, { capture: true, passive: true });

    function findNested(event) {
        if (root.matches(lockSelector) || !(event.target instanceof HTMLElement) || event.target.closest('.site-scrollbar')) return;
        const remaining = new Set(nested);
        for (let target = event.target; target && target !== document.body && remaining.size; target = target.parentElement) {
            if (target.scrollHeight <= target.clientHeight + 1 && target.scrollWidth <= target.clientWidth + 1) continue;
            const style = getComputedStyle(target);
            for (const state of remaining) {
                if (overflows(target, state.axis, style)) {
                    connect(state, target);
                    remaining.delete(state);
                }
            }
        }
    }
    document.addEventListener('pointerover', findNested, { passive: true });
    document.addEventListener('focusin', findNested);
    queue();
})();
