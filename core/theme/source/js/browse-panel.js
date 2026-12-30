(() => {
    const trigger = document.getElementById('browse-toggle');
    const panel = document.getElementById('browse-panel');
    if (!trigger || !panel) return;
    const input = panel.querySelector('input');
    const results = panel.querySelector('[role=listbox]');
    const status = panel.querySelector('.browse-status');
    const loader = panel.querySelector('.loading-braid');
    const template = panel.querySelector('template');
    const body = panel.querySelector('.browse-body');
    const content = panel.querySelector('.browse-content');
    const groups = panel.querySelector('.browse-groups');
    const clear = panel.querySelector('.browse-clear');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let entries, fullText, selected, timer, resize;
    let currentItems = [];
    let pending = false;
    let revision = 0;

    async function load(url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
    }

    function searchPath(href) {
        return new URL(href, document.baseURI).pathname.replace(/\/index\.html$/, '/');
    }

    async function search(query) {
        entries ??= load(panel.dataset.index);
        const items = await entries;
        const matches = new Set();
        if (panel.dataset.pagefind) {
            const url = new URL(panel.dataset.pagefind, document.baseURI);
            fullText ??= Promise.all([import(url.href), load(new URL('wheel-urls.json', url))]);
            try {
                const [index, paths] = await fullText;
                const response = await index.search(query);
                for (const hit of response.results) {
                    if (paths[hit.id]) matches.add(searchPath(paths[hit.id]));
                }
            } catch {
                // Metadata search remains available if the full-text index is offline.
                fullText = null;
            }
        }
        const terms = query.toLowerCase().split(/\s+/);
        const titles = [], others = [];
        for (const item of items) {
            const title = item.title.toLowerCase();
            const text = [title, item.description, ...item.groups, ...item.tags].join(' ').toLowerCase();
            if (terms.every(term => title.includes(term))) titles.push(item);
            else if (terms.every(term => text.includes(term)) || matches.has(searchPath(item.href))) others.push(item);
        }
        return titles.concat(others);
    }

    function select(row) {
        selected?.setAttribute('aria-selected', 'false');
        selected = row;
        if (row) {
            row.setAttribute('aria-selected', 'true');
            input.setAttribute('aria-activedescendant', row.id);
        } else input.removeAttribute('aria-activedescendant');
    }

    // Start at the visible height even if a previous search is still expanding.
    function resizeBody(from, to) {
        if (resize) {
            resize.onfinish = null;
            resize.cancel();
        }
        body.style.height = to ? '' : '0px';
        if (!panel.open || reduced.matches || from === to) return;
        resize = body.animate([{ height: from + 'px' }, { height: to + 'px' }], {
            duration: to > from ? 320 : 230,
            easing: 'cubic-bezier(.2,.82,.24,1)'
        });
    }

    function renderRows(items) {
        const positions = new Map();
        const previous = new Map();
        for (const row of results.children) {
            previous.set(row.href, row);
            if (!reduced.matches) positions.set(row, row.getBoundingClientRect().top);
        }
        const fragment = document.createDocumentFragment();
        for (const [index, item] of items.entries()) {
            let row = previous.get(new URL(item.href, document.baseURI).href);
            if (!row) {
                row = template.content.firstElementChild.cloneNode(true);
                row.href = item.href;
                const image = row.querySelector('img');
                if (item.cover) image.src = item.cover;
                else image.hidden = true;
                row.querySelector('strong').textContent = item.title;
                row.querySelector('small').textContent = [item.dateLabel, ...item.groups].join(' · ');
            }
            row.id = 'browse-option-' + index;
            fragment.append(row);
        }
        results.replaceChildren(fragment);
        results.hidden = !items.length;
        results.scrollTop = 0;
        input.setAttribute('aria-expanded', String(!results.hidden));
        select(results.firstElementChild);
        if (reduced.matches) return;
        const visible = Array.from(results.children).slice(0, 10);
        const tops = visible.map(row => row.getBoundingClientRect().top);
        for (const [index, row] of visible.entries()) {
            if (!positions.has(row)) {
                row.animate([{ opacity: 0, transform: 'translateY(12%)' }, { opacity: 1, transform: 'none' }],
                    { duration: 190, delay: index * 16, easing: 'ease-out', fill: 'backwards' });
            } else if (positions.get(row) !== tops[index]) {
                const offset = positions.get(row) - tops[index];
                row.animate([{ transform: 'translateY(' + offset + 'px)' }, { transform: 'none' }],
                    { duration: 230, easing: 'cubic-bezier(.2,.82,.24,1)' });
            }
        }
    }

    function render(items, message = '') {
        const from = body.offsetHeight;
        content.getAnimations().forEach(animation => animation.cancel());
        currentItems = items;
        const categories = new Set(items.flatMap(item => item.groups));
        groups.hidden = categories.size < 2;
        groups.replaceChildren();
        groups.scrollLeft = 0;
        if (!groups.hidden) {
            for (const category of ['', ...categories]) {
                const button = document.createElement('button');
                button.type = 'button';
                button.value = category;
                button.textContent = category || groups.dataset.all;
                button.setAttribute('aria-pressed', String(!category));
                groups.append(button);
            }
        }
        status.hidden = !message;
        status.textContent = message;
        renderRows(items);
        resizeBody(from, content.getBoundingClientRect().height);
    }

    groups.addEventListener('wheel', event => {
        if (event.ctrlKey || event.deltaX || groups.scrollWidth <= groups.clientWidth) return;
        event.preventDefault();
        const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? groups.clientHeight :
            event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? groups.clientWidth : 1;
        groups.scrollLeft += event.deltaY * unit;
    }, { passive: false });

    groups.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || pending) return;
        const from = body.offsetHeight;
        for (const chip of groups.children) chip.setAttribute('aria-pressed', String(chip === button));
        renderRows(currentItems.filter(item => !button.value || item.groups.includes(button.value)));
        resizeBody(from, content.getBoundingClientRect().height);
        input.focus({ preventScroll: true });
    });

    function collapse() {
        const from = body.offsetHeight;
        if (!from || reduced.matches) return render([]);
        select(null);
        input.setAttribute('aria-expanded', 'false');
        body.inert = true;
        resizeBody(from, 0);
        const fade = content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
        resize.onfinish = () => {
            fade.cancel();
            render([]);
        };
    }

    function setPending(value) {
        pending = value;
        body.inert = value;
        loader.getAnimations().forEach(animation => animation.cancel());
        if (value || reduced.matches || !input.value.trim() || loader.hidden) {
            loader.hidden = !value;
            return;
        }
        const fade = loader.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 240, easing: 'ease-in', fill: 'forwards'
        });
        fade.onfinish = () => {
            loader.hidden = true;
            fade.cancel();
        };
    }

    function update() {
        if (panel.hasAttribute('data-closing')) return;
        const request = ++revision;
        clearTimeout(timer);
        const query = input.value.trim();
        clear.hidden = !input.value;
        setPending(Boolean(query));
        if (!query) return collapse();
        timer = setTimeout(async () => {
            try {
                const items = await search(query);
                if (request === revision) render(items, items.length ? '' : status.dataset.empty);
            } catch {
                entries = null;
                if (request === revision) render([], status.dataset.error);
            } finally {
                if (request === revision) setPending(false);
            }
        }, 45);
    }

    function dismiss() {
        if (!panel.open || panel.hasAttribute('data-closing')) return;
        ++revision;
        clearTimeout(timer);
        panel.setAttribute('data-closing', '');
        const exit = panel.getAnimations().find(animation => animation.animationName === 'browse-out');
        if (exit) exit.finished.then(finishDismiss, finishDismiss);
        else finishDismiss();
    }

    function finishDismiss() {
        if (!panel.hasAttribute('data-closing')) return;
        panel.close();
        panel.removeAttribute('data-closing');
        trigger.setAttribute('aria-expanded', 'false');
        input.value = '';
        clear.hidden = true;
        setPending(false);
        render([]);
    }

    function toggle() {
        if (panel.open && panel.hasAttribute('data-closing')) {
            panel.removeAttribute('data-closing');
            input.focus();
            update();
            return;
        }
        if (panel.open) return dismiss();
        panel.showModal();
        trigger.setAttribute('aria-expanded', 'true');
        input.focus({ preventScroll: true });
    }

    trigger.hidden = false;
    trigger.addEventListener('click', toggle);
    panel.querySelector('.browse-dismiss').addEventListener('click', dismiss);
    clear.addEventListener('click', () => {
        input.value = '';
        input.focus();
        update();
    });
    panel.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss();
    });
    panel.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(panel.querySelectorAll('button, input'))
            .filter(control => control.offsetWidth && !control.closest('[inert]'));
        const first = controls[0];
        const end = controls.at(-1);
        if (document.activeElement !== (event.shiftKey ? first : end)) return;
        event.preventDefault();
        (event.shiftKey ? end : first).focus();
    });
    panel.addEventListener('click', event => {
        if (event.target.closest('a')) return dismiss();
        if (event.target !== panel) return;
        const rect = panel.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
    });
    results.addEventListener('pointermove', event => {
        const row = event.target.closest('a');
        if (row && row !== selected) select(row);
    });
    input.addEventListener('input', event => { if (!event.isComposing) update(); });
    input.addEventListener('compositionend', update);
    input.addEventListener('keydown', event => {
        if (pending || !selected || event.isComposing) return;
        if (event.key === 'Enter') selected.click();
        else if (event.key === 'ArrowDown') select(selected.nextElementSibling || results.firstElementChild);
        else if (event.key === 'ArrowUp') select(selected.previousElementSibling || results.lastElementChild);
        else return;
        event.preventDefault();
        selected?.scrollIntoView({ block: 'nearest' });
    });
    document.addEventListener('keydown', event => {
        if (event.isComposing || event.altKey || event.shiftKey || event.repeat) return;
        if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') || (event.metaKey && event.code === 'Space')) {
            event.preventDefault();
            toggle();
        }
    });
})();
