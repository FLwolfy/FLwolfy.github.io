(() => {
    const container = document.querySelector('.publication-covers[data-covers]');
    if (!container) return;
    const covers = JSON.parse(container.dataset.covers);
    if (!covers.length) return;

    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const images = [...container.querySelectorAll('img')];
    let layer = 0;
    let remaining = [];
    let timer;

    function schedule() {
        clearTimeout(timer);
        if (motion.matches && !document.hidden && !document.documentElement.classList.contains('page-transition-pending')) {
            timer = setTimeout(advance, 6500);
        }
    }

    async function advance() {
        const current = images[layer];
        const next = images[1 - layer];
        if (!remaining.length) remaining = [...covers];
        const choices = remaining.filter(cover => cover !== current.getAttribute('src'));
        if (!choices.length) {
            remaining = [];
            schedule();
            return;
        }
        const cover = choices[Math.floor(Math.random() * choices.length)];
        remaining.splice(remaining.indexOf(cover), 1);
        next.src = cover;
        try {
            await next.decode();
            if (motion.matches && !document.hidden) {
                current.classList.remove('is-current');
                next.classList.add('is-current');
                layer = 1 - layer;
            }
        } catch {}
        schedule();
    }

    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    document.addEventListener('page-transition-reveal', schedule, { once: true });
    schedule();
})();
