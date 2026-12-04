(() => {
    const button = document.querySelector('.hero-scroll-down');
    const main = document.querySelector('main');
    const page = document.scrollingElement;
    if (!button || !main || !page) return;

    let frame = 0;
    let scrollFrame = 0;

    function cancelScroll() {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = 0;
    }

    function update() {
        frame = 0;
        button.hidden = main.getBoundingClientRect().top <= 1 ||
            page.scrollHeight - page.clientHeight - page.scrollTop <= 1;
    }
    function queue() {
        if (!frame) frame = requestAnimationFrame(update);
    }
    const sizes = new ResizeObserver(queue);
    sizes.observe(document.documentElement);
    sizes.observe(document.getElementById('container'));
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    window.addEventListener('pageshow', queue);
    window.addEventListener('pagehide', cancelScroll);
    window.addEventListener('wheel', cancelScroll, { capture: true, passive: true });
    window.addEventListener('touchstart', cancelScroll, { capture: true, passive: true });
    window.addEventListener('keydown', event => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancelScroll();
    }, { capture: true });
    button.addEventListener('click', () => {
        cancelScroll();
        main.tabIndex = -1;
        main.focus({ preventScroll: true });
        const start = page.scrollTop;
        const destination = Math.min(start + main.getBoundingClientRect().top, page.scrollHeight - page.clientHeight);
        const move = top => window.scrollTo({ top, behavior: 'instant' });
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            move(destination);
            return;
        }

        const started = performance.now();
        function animate(now) {
            const progress = Math.min((now - started) / 800, 1);
            const eased = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
            move(start + (destination - start) * eased);
            scrollFrame = progress < 1 ? requestAnimationFrame(animate) : 0;
        }
        scrollFrame = requestAnimationFrame(animate);
    });
    update();
})();
