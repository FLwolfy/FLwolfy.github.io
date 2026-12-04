(() => {
    const button = document.querySelector('.hero-scroll-down');
    const main = document.querySelector('main');
    const page = document.scrollingElement;
    if (!button || !main || !page) return;

    let frame = 0;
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
    button.addEventListener('click', () => {
        main.tabIndex = -1;
        main.focus({ preventScroll: true });
        window.scrollTo({ top: page.scrollTop + main.getBoundingClientRect().top,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    update();
})();
