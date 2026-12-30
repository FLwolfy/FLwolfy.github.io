(() => {
    const trigger = document.getElementById('browse-toggle');
    const panel = document.getElementById('browse-panel');
    if (!trigger || !panel) return;
    const input = panel.querySelector('input');
    const results = panel.querySelector('[role=listbox]');
    const status = panel.querySelector('[role=status]');
    const template = panel.querySelector('template');
    let entries, fullText, selected, timer;
    let revision = 0;

    async function load(url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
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
                    if (paths[hit.id]) matches.add(new URL(paths[hit.id], document.baseURI).pathname);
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
            else if (terms.every(term => text.includes(term)) || matches.has(new URL(item.href, document.baseURI).pathname)) others.push(item);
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

    function render(items, message = '') {
        results.replaceChildren();
        for (const [index, item] of items.entries()) {
            const row = template.content.firstElementChild.cloneNode(true);
            row.id = 'browse-option-' + index;
            row.href = item.href;
            const image = row.querySelector('img');
            if (item.cover) image.src = item.cover;
            else image.hidden = true;
            row.querySelector('strong').textContent = item.title;
            row.querySelector('small').textContent = [item.dateLabel, ...item.groups].join(' · ');
            results.append(row);
        }
        results.hidden = !items.length;
        results.scrollTop = 0;
        input.setAttribute('aria-expanded', String(!results.hidden));
        select(results.firstElementChild);
        status.hidden = !message;
        status.textContent = message;
    }

    function update() {
        const request = ++revision;
        clearTimeout(timer);
        const query = input.value.trim();
        render([]);
        if (!query) return;
        timer = setTimeout(async () => {
            const loading = setTimeout(() => {
                if (request === revision) render([], status.dataset.loading);
            }, 180);
            try {
                const items = await search(query);
                if (request === revision) render(items, items.length ? '' : status.dataset.empty);
            } catch {
                entries = null;
                if (request === revision) render([], status.dataset.error);
            } finally {
                clearTimeout(loading);
            }
        }, 70);
    }

    function toggle() {
        if (panel.open) return panel.close();
        panel.showModal();
        trigger.setAttribute('aria-expanded', 'true');
        input.focus({ preventScroll: true });
    }

    trigger.hidden = false;
    trigger.addEventListener('click', toggle);
    const closeButton = panel.querySelector('button');
    closeButton.addEventListener('click', () => panel.close());
    panel.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        event.preventDefault();
        (document.activeElement === input ? closeButton : input).focus();
    });
    panel.addEventListener('click', event => {
        if (event.target === panel || event.target.closest('a')) panel.close();
    });
    panel.addEventListener('close', () => {
        trigger.setAttribute('aria-expanded', 'false');
        input.value = '';
        update();
    });
    results.addEventListener('pointermove', event => {
        const row = event.target.closest('a');
        if (row && row !== selected) select(row);
    });
    input.addEventListener('input', event => { if (!event.isComposing) update(); });
    input.addEventListener('compositionend', update);
    input.addEventListener('keydown', event => {
        if (!selected || event.isComposing) return;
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
