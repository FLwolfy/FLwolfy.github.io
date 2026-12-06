(function() {
    // ================================
    // 配置参数
    // ================================
    const CONFIG = {
        activeZIndex: 50,          // 激活条目的 z-index
        edgeOpacity: 0.15,
        opacityFalloffPower: 1.5,
        spacing: 84,
        mobileSpacing: 67,
        stagger: 16,
        mobileStagger: 9,
        scrollUnit: 120,           // 一格滚动单位
        scrollDirection: 1,        // 滚动方向：1 为默认，-1 为反向
        touchDirection: -1,        // 触控方向：1 为默认，-1 为反向
        animateSpeed: 5,           // 动画速度（数值越大越快）
        touchMoveFactor: 0.05,     // 触屏/拖拽灵敏度
        transformFollowMs: 200,    // JS 模拟 transform 0.2s 的追随时长
        selectionScrollMs: 340,
        selectionScrollMsPerCard: 24,
        selectionScrollMaxMs: 460,
        selectionHeightRatio: .46,
        snapDelay: 70,             // 自动吸附延迟（ms）
        gapThreshold: 0.01,        // 位置差异阈值（小于该值时认为已到达目标位置）
        settleThreshold: 0.002,    // 贴近目标后直接钉住，避免静止态仍反复写 transform
        wheelStopGap: 0.55 / 60,
        wheelStopStableMs: 120,    // 真实停止判定：持续低速时长（ms）
        sliderSyncThreshold: 0.01
    };

    // ================================
    // 内部状态变量
    // ================================
    const opacityFalloffSlots = 5;
    let startY = 0;
    let startOffset = 0;
    let resizeObserver = null;
    let animationFrameId = null;
    let snapTimer = null;
    const offsetDecay = 1 - CONFIG.animateSpeed / 60;
    let lastTime = null;

    let isTouchDragging = false;

    let container = null;
    let osuWheel = null;
    let scrollSurface = null;
    let timelineSlider = null;
    let sliderPointer = null;
    let titleResizeHandler = null;

    let allTracks = [];
    let sourceTracks = [];
    let resizeRafId = null;
    let offset = 0;
    let targetOffset = 0;
    let wheelInputActive = false;
    let wheelDecayElapsedMs = 0;
    let wheelPrevGap = Infinity;
    let selectionScroll = null;
    let heroCovers, heroSummary, heroPreview;
    let selectedPost;
    let summaryTemplate, cardTemplate, openPostLink;
    let indexedMatches;
    let previewPost, previewRequest, previewBlocks, summaryHeightAnimation;
    let previewTemplate, previewBody, previewLoader, previewLayer;
    const previewCache = new Map();
    const slots = new Map();
    const spareSlots = [];
    let coverLayer = 0;
    let heroCoverUrl;
    let wheelWidth = 0;
    let wheelHeight = 0;
    let cardHeight = 0;
    let cardIndent = 0;
    let cardGutter = 0;
    let lastTimelineValue = NaN;
    let lastWheelMovingState = false;

    function getTrackCount() {
        return sourceTracks.length;
    }

    function getMaxOffset() {
        return Math.max(0, getTrackCount() - 1);
    }

    function clampOffset(value) {
        return clamp(value, 0, getMaxOffset());
    }

    function isValidSourceIndex(index) {
        return index >= 0 && index < getTrackCount();
    }

    function clamp(num, min, max) {
        return Math.max(min, Math.min(max, num));
    }

    function getTrackOpacity(distance) {
        const progress = Math.min(Math.abs(distance) / opacityFalloffSlots, 1);
        return 1 - (1 - CONFIG.edgeOpacity) * progress ** CONFIG.opacityFalloffPower;
    }

    function isPortraitMode() {
        return getComputedStyle(document.documentElement).getPropertyValue('--grid-tier').trim() === 'phone';
    }

    function updateWheelMetrics() {
        const controls = container.querySelector('.wheel-controls');
        const search = controls.querySelector('.wheel-search-row');
        const filters = controls.querySelector('.wheel-dropdown-row');
        const timeline = controls.querySelector('.osu-timeline');
        const angle = parseFloat(getComputedStyle(controls).getPropertyValue('--wheel-panel-angle'));
        const searchCenter = search.offsetTop + search.offsetHeight / 2;
        const rowShift = row => (searchCenter - row.offsetTop - row.offsetHeight / 2) * Math.tan(angle * Math.PI / 180) + 'px';
        controls.style.setProperty('--wheel-filter-row-shift', rowShift(filters));
        controls.style.setProperty('--wheel-timeline-row-shift', rowShift(timeline));
        const controlsBottom = controls.offsetTop + controls.offsetHeight;
        container.style.setProperty('--wheel-controls-bottom', controlsBottom + 'px');
        const style = getComputedStyle(osuWheel);
        ({ width: wheelWidth, height: wheelHeight } = osuWheel.getBoundingClientRect());
        cardHeight = parseFloat(style.getPropertyValue('--wheel-card-height'));
        cardIndent = wheelWidth * parseFloat(style.getPropertyValue('--wheel-card-indent')) / 100;
        cardGutter = parseFloat(style.getPropertyValue('--wheel-card-gutter'));
    }

    function cardIntersectsViewport({ x, y, scale }, width, height, cardHeight, indent) {
        const halfHeight = cardHeight * scale / 2;
        const center = y + cardHeight / 2;
        const left = width + x - (width - indent) * scale;
        return center + halfHeight > 0 && center - halfHeight < height && left < width && width + x > 0;
    }

    function handleResize() {
        if (resizeRafId !== null) return;
        resizeRafId = requestAnimationFrame(() => {
            resizeRafId = null;
            updateWheelMetrics();
            if (previewLayer === previewBody) fillPreview();
        });
    }

    function getTransformFollowFactor(deltaSec) {
        if (!deltaSec || deltaSec <= 0) return 1;
        return 1 - Math.pow(0.001, Math.min(1, deltaSec / (CONFIG.transformFollowMs / 1000)));
    }

    function selectionOffsetAt(start, end, progress) {
        return end - (end - start) * (1 - clamp(progress, 0, 1)) ** 3;
    }

    function scrollToSelection(index) {
        clearSnapTimer();
        resetWheelStopState();
        targetOffset = index;
        if (offset === index || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            selectionScroll = null;
            offset = index;
            render();
        } else {
            const duration = Math.min(CONFIG.selectionScrollMaxMs,
                CONFIG.selectionScrollMs + Math.abs(index - offset) * CONFIG.selectionScrollMsPerCard);
            selectionScroll = { offset, start: performance.now(), duration };
            render();
        }
    }

    function isWheelMoving() {
        return (
            isTouchDragging ||
            sliderPointer?.dragging ||
            Math.abs(targetOffset - offset) > CONFIG.gapThreshold
        );
    }

    function sliderPointerMetrics(clientX) {
        const rect = timelineSlider.getBoundingClientRect();
        const thumbWidth = parseFloat(getComputedStyle(timelineSlider).getPropertyValue('--wheel-thumb-width'));
        const travel = rect.width - thumbWidth;
        return { point: clientX - rect.left - thumbWidth / 2, travel, thumbWidth };
    }

    function sliderOffset(point, travel) {
        return clamp(point / travel, 0, 1) * getMaxOffset();
    }

    function clearSnapTimer() {
        if (!snapTimer) return;
        clearTimeout(snapTimer);
        snapTimer = null;
    }

    function resetWheelStopState() {
        wheelInputActive = false;
        wheelDecayElapsedMs = 0;
        wheelPrevGap = Infinity;
    }

    // ================================
    // DOM 查询 / IO 操作
    // ================================
    function metrics(post) {
        return [post.symbols, post.minutes + ' ' + container.dataset.minutes, post.dateLabel];
    }

    function syncHeroSelection(post) {
        if (post === selectedPost) return;
        selectedPost = post;
        const current = heroSummary.firstElementChild;
        const previousHeight = current?.getBoundingClientRect().height;
        summaryHeightAnimation?.cancel();
        if (!post) {
            heroSummary.replaceChildren();
            return;
        }
        const summary = current || heroSummary.appendChild(summaryTemplate.cloneNode(true));
        const title = summary.querySelector('h1 a');
        title.href = post.href;
        title.textContent = post.title;
        const description = summary.querySelector('.wheel-description');
        description.textContent = post.description;
        const values = metrics(post);
        summary.querySelectorAll('.wheel-metrics > span').forEach((el, i) => {
            el.lastChild.textContent = values[i];
        });
        summary.querySelector('.wheel-byline').textContent = [post.author, post.groups.join(', ')].filter(Boolean).join(' · ');
        if (previousHeight && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            const height = summary.getBoundingClientRect().height;
            if (height !== previousHeight) {
                summaryHeightAnimation = summary.animate(
                    [{ height: previousHeight + 'px' }, { height: height + 'px' }],
                    { duration: 240, easing: 'ease-out' }
                );
                summaryHeightAnimation.onfinish = () => {
                    if (previewLayer === previewBody) fillPreview();
                };
            }
        }
    }

    async function syncHeroCover(cover) {
        if (cover === heroCoverUrl) return;
        heroCoverUrl = cover;
        const current = heroCovers[coverLayer];
        if (!cover) {
            current.classList.remove('is-current');
            return;
        }
        if (current.getAttribute('src') === cover && current.classList.contains('is-current')) return;
        const next = heroCovers[1 - coverLayer];
        next.src = cover;
        try {
            await next.decode();
        } catch {
            if (cover === heroCoverUrl) current.classList.remove('is-current');
            return;
        }
        if (cover !== heroCoverUrl || next.getAttribute('src') !== cover) return;
        coverLayer = 1 - coverLayer;
        next.classList.add('is-current');
        current.classList.remove('is-current');
    }

    function abortPreviewRequest() {
        previewRequest?.abort();
        previewRequest = null;
    }

    function fadePreviewLayer(layer, visible) {
        const opacity = Number(getComputedStyle(layer).opacity);
        for (const animation of layer.getAnimations()) animation.cancel();
        const target = Number(visible);
        layer.style.opacity = target;
        if (visible) layer.hidden = false;
        if (layer === previewLoader) layer.setAttribute('aria-hidden', String(!visible));
        const finish = () => {
            if (visible) return;
            if (layer === previewBody || layer === previewLoader) layer.hidden = true;
            else layer.remove();
        };
        if (opacity === target || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            finish();
            return;
        }
        layer.animate([{ opacity }, { opacity: target }], { duration: 180, easing: 'ease-out' }).onfinish = finish;
    }

    function showPreviewLayer(next) {
        if (next === previewLayer) return;
        const previous = previewLayer;
        previewLayer = next;
        if (previous) fadePreviewLayer(previous, false);
        if (next) fadePreviewLayer(next, true);
    }

    function fillPreview() {
        if (!previewBody || !previewBlocks || !heroPreview.clientHeight) return;
        const body = previewBody;
        const limit = heroPreview.clientHeight * 1.08;
        const contents = document.createDocumentFragment();
        const block = document.createElement('template');
        for (const html of previewBlocks) {
            block.innerHTML = html;
            for (const image of block.content.querySelectorAll('img')) {
                image.loading = 'lazy';
                image.decoding = 'async';
            }
            contents.append(block.content);
        }
        body.replaceChildren(contents);
        const top = body.getBoundingClientRect().top;
        const firstOutside = Array.from(body.children).find(el => el.getBoundingClientRect().top - top >= limit);
        if (firstOutside) {
            while (body.lastElementChild !== firstOutside) body.lastElementChild.remove();
        }
    }

    function displayPreview(post, blocks) {
        if (previewBody?.hidden) previewBody.remove();
        previewPost = post;
        previewBlocks = blocks;
        previewBody = previewTemplate.cloneNode(true);
        heroPreview.insertBefore(previewBody, previewLoader);
        if (blocks) fillPreview();
        else previewBody.textContent = post.description;
        showPreviewLayer(previewBody);
    }

    async function showPreview(post) {
        if (!post || previewRequest) return;
        if (previewPost === post) {
            showPreviewLayer(previewBody);
            return;
        }
        if (!heroPreview.clientHeight) return;
        const cached = previewCache.get(post.preview);
        if (cached) {
            displayPreview(post, cached);
            return;
        }
        showPreviewLayer(previewLoader);
        const request = new AbortController();
        previewRequest = request;
        try {
            const response = await fetch(post.preview, { signal: request.signal });
            if (!response.ok) throw new Error('Preview unavailable');
            const blocks = await response.json();
            if (request.signal.aborted || previewRequest !== request) return;
            if (previewCache.size >= 16) previewCache.delete(previewCache.keys().next().value);
            previewCache.set(post.preview, blocks);
            displayPreview(post, blocks);
        } catch {
            if (!request.signal.aborted && previewRequest === request) displayPreview(post, null);
        } finally {
            if (previewRequest === request) previewRequest = null;
        }
    }

    function searchPath(url) {
        const parsed = new URL(url, document.baseURI);
        return parsed.origin + parsed.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
    }

    function prepareTracks(tracks) {
        for (const post of tracks) {
            post.title ||= container.dataset.untitled;
            post.searchPath = searchPath(post.href);
            post.searchText = [post.title, post.description, post.author, ...post.groups, ...post.tags].join(' ').toLowerCase();
        }
        return tracks;
    }

    async function searchIndex(index, query, urls) {
        const response = await index.debouncedSearch(query, undefined, 50);
        if (!response) return null;
        if (urls) {
            const matches = new Map();
            for (const result of response.results) {
                if (Object.hasOwn(urls, result.id)) matches.set(searchPath(urls[result.id]), { result });
            }
            return matches;
        }
        const results = await Promise.all(response.results.map(result => result.data()));
        return new Map(results.map(result => [searchPath(result.meta?.url || result.url), { excerpt: result.excerpt }]));
    }

    function visibleExcerpt(post) {
        const hit = indexedMatches?.get(post.searchPath);
        if (hit?.result) {
            const result = hit.result;
            hit.result = null;
            result.data().then(data => { hit.excerpt = data.excerpt; }).catch(() => {});
        }
        return hit?.excerpt;
    }

    function renderExcerpt(element, excerpt) {
        element.hidden = !excerpt;
        if (!excerpt) {
            element.replaceChildren();
            return;
        }
        const { body } = new DOMParser().parseFromString(excerpt, 'text/html');
        const nodes = Array.from(body.childNodes, node => {
            if (node.nodeName !== 'MARK') return document.createTextNode(node.textContent);
            const mark = document.createElement('mark');
            mark.textContent = node.textContent;
            return mark;
        });
        element.replaceChildren(...nodes);
    }

    function filterTracks(tracks, { query, groups, tags, sort, indexedMatches }) {
        const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        return tracks.filter(post => {
            const searchable = post.searchText ?? [post.title, post.description, post.author, ...post.groups, ...post.tags].join(' ').toLowerCase();
            const matches = indexedMatches?.has(post.searchPath) || terms.every(term => searchable.includes(term));
            return matches &&
                (!groups.length || groups.some(group => post.groups.includes(group))) &&
                (!tags.length || tags.some(tag => post.tags.includes(tag)));
        }).sort((a, b) => {
            if (sort === 'title') return a.title.localeCompare(b.title);
            if (sort === 'time') return a.minutes - b.minutes;
            return b.date.localeCompare(a.date);
        });
    }

    function bindDropdowns(form) {
        let expanded;
        function close(restoreFocus = false) {
            if (!expanded) return;
            const { trigger, menu } = expanded;
            expanded = null;
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
            if (restoreFocus) trigger.focus();
        }
        for (const dropdown of form.querySelectorAll('.wheel-dropdown')) {
            const trigger = dropdown.querySelector('.wheel-dropdown-trigger');
            const value = dropdown.querySelector('.wheel-dropdown-value');
            const menu = dropdown.querySelector('.wheel-dropdown-menu');
            const multiple = dropdown.dataset.multiple === 'true';
            function open() {
                close();
                expanded = { dropdown, trigger, menu };
                menu.hidden = false;
                trigger.setAttribute('aria-expanded', 'true');
            }
            function updateSummary() {
                const checked = menu.querySelectorAll('input:checked');
                value.textContent = checked.length === 0 ? form.dataset.all :
                    checked.length === 1 ? checked[0].nextElementSibling.textContent :
                    form.dataset.selected.replace('%s', checked.length);
            }
            trigger.addEventListener('click', () => {
                if (expanded?.trigger === trigger) close();
                else open();
            });
            trigger.addEventListener('keydown', event => {
                if (event.key !== 'ArrowDown') return;
                event.preventDefault();
                if (expanded?.trigger !== trigger) open();
                (menu.querySelector('input:checked') || menu.querySelector('input'))?.focus();
            });
            menu.addEventListener('input', updateSummary);
            if (!multiple) {
                menu.addEventListener('click', event => {
                    if (event.target.matches('input')) close(true);
                });
            }
        }
        document.addEventListener('pointerdown', event => {
            if (expanded && !expanded.dropdown.contains(event.target)) close();
        });
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !expanded) return;
            event.preventDefault();
            close(true);
        });
    }

    function bindFilters(onFilmResults) {
        const form = container.querySelector('.wheel-controls');
        const control = id => form.querySelector('#wheel-' + id);
        const searching = scrollSurface.querySelector('[data-wheel-status="searching"]');
        const empty = scrollSurface.querySelector('[data-wheel-status="empty"]');
        const timeline = timelineSlider.closest('.osu-timeline');
        const selectedValues = name => Array.from(form.querySelectorAll(`input[name="${name}"]:checked`), input => input.value);
        const search = control('search');
        const indexUrl = form.dataset.pagefind;
        let engine, urls;
        function warmSearch() {
            if (!indexUrl) return;
            if (!engine) {
                engine = import(indexUrl).then(async index => {
                    await index.init();
                    return index;
                }).catch(() => null);
                urls = fetch(new URL('wheel-urls.json', new URL(indexUrl, document.baseURI)))
                    .then(response => response.ok ? response.json() : null).catch(() => null);
            }
        }
        let query = '';
        let revision = 0;
        let composing = false;
        let searchPending = false;
        let indexPending = true;
        async function updateQuery() {
            if (composing) return;
            const next = search.value.trim();
            if (next === query) return;
            query = next;
            const request = ++revision;
            indexedMatches = undefined;
            searchPending = Boolean(next && indexUrl);
            applyFilters('query');
            if (searchPending) {
                try {
                    warmSearch();
                    const [index, lookup] = await Promise.all([engine, urls]);
                    if (request !== revision) return;
                    if (index) {
                        const matches = await searchIndex(index, next, lookup);
                        if (request === revision) indexedMatches = matches;
                    }
                } catch {
                } finally {
                    if (request === revision) {
                        searchPending = false;
                        applyFilters('query');
                    }
                }
            }
        }
        function applyFilters(reason) {
            const previousIndex = clampOffset(Math.round(targetOffset));
            const current = onFilmResults ? selectedPost : sourceTracks[previousIndex];
            const matchingTracks = filterTracks(allTracks, {
                query,
                indexedMatches,
                groups: selectedValues('group'),
                tags: selectedValues('collection'),
                sort: selectedValues('sort')[0]
            });
            const noResults = !matchingTracks.length;
            const waiting = searchPending || indexPending;
            searching.setAttribute('aria-hidden', String(!(noResults && waiting && Boolean(query))));
            empty.setAttribute('aria-hidden', String(!(noResults && !waiting)));
            if (noResults && !waiting) {
                osuWheel.removeAttribute('aria-activedescendant');
                abortPreviewRequest();
                showPreviewLayer(null);
                syncHeroSelection(null);
                syncHeroCover('');
            }
            if (onFilmResults) {
                sourceTracks = matchingTracks;
                control('matches').value = form.dataset.matches.replace('%s', sourceTracks.length);
                timeline.hidden = !sourceTracks.length;
                timelineSlider.max = String(getMaxOffset());
                onFilmResults(current);
                return;
            }
            if (matchingTracks.length === sourceTracks.length && matchingTracks.every((post, index) => post === sourceTracks[index])) return;
            sourceTracks = matchingTracks;
            control('matches').value = form.dataset.matches.replace('%s', sourceTracks.length);
            timeline.hidden = !sourceTracks.length;
            timelineSlider.max = String(getMaxOffset());
            clearSnapTimer();
            resetWheelStopState();
            selectionScroll = null;
            const same = sourceTracks.indexOf(current);
            const next = same >= 0 ? same : Math.floor(sourceTracks.length / 2);
            for (const [index, slot] of slots) recycleSlot(index, slot);
            lastTimelineValue = NaN;
            if (sourceTracks.length) {
                if (reason === 'query') {
                    offset = targetOffset = next;
                    render();
                    return;
                }
                if (reason === 'index' && same >= 0) {
                    offset = clampOffset(offset + same - previousIndex);
                    targetOffset = same;
                    render();
                    return;
                }
                offset = clampOffset(offset);
                if (Math.abs(offset - next) < 1) {
                    offset = clampOffset(next + (next < getMaxOffset() ? 1 : -1));
                }
                scrollToSelection(next);
            } else {
                offset = targetOffset = 0;
                osuWheel.removeAttribute('aria-activedescendant');
            }
        }
        bindDropdowns(form);
        search.addEventListener('compositionstart', () => { composing = true; });
        search.addEventListener('compositionend', () => {
            composing = false;
            updateQuery();
        });
        search.addEventListener('focus', warmSearch, { once: true });
        search.addEventListener('pointerenter', warmSearch, { once: true, passive: true });
        if (!navigator.connection?.saveData) {
            if (window.requestIdleCallback) window.requestIdleCallback(warmSearch, { timeout: 1800 });
            else setTimeout(warmSearch, 900);
        }
        form.addEventListener('input', event => {
            if (event.target === search) {
                if (!event.isComposing) updateQuery();
            }
            else applyFilters();
        });
        form.addEventListener('submit', event => {
            event.preventDefault();
            updateQuery();
        });
        function activate() {
            if (!composing && search.value.trim() !== query) updateQuery();
            else applyFilters('index');
        }
        return { activate, indexSettled() {
            indexPending = false;
            activate();
        } };
    }

    function openPost(post) {
        if (!post) return;
        openPostLink.href = post.href;
        openPostLink.click();
    }

    function activateCard(event) {
        const track = event.target.closest('.track');
        if (!track || track.hidden) return;
        const index = Number(track.dataset.trackIndex);
        if (!isValidSourceIndex(index)) return;
        osuWheel.focus({ preventScroll: true });
        if (index === Math.round(offset) && index === targetOffset) openPost(sourceTracks[index]);
        else scrollToSelection(index);
    }

    function setCardGlow(slot, visible, immediate = false) {
        if (!immediate && Boolean(slot.glowing) === visible) return;
        slot.glowing = visible;
        const { glow } = slot;
        const target = Number(visible);
        const animate = !immediate && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
        const opacity = animate ? Number(getComputedStyle(glow).opacity) : target;
        slot.glowAnimation?.cancel();
        glow.style.opacity = target;
        slot.glowAnimation = opacity === target ? null :
            glow.animate([{ opacity }, { opacity: target }], { duration: 200, easing: 'ease-out' });
    }

    function getSlot(index, post) {
        const existing = slots.get(index);
        if (existing) return existing;
        let slot = spareSlots.pop();
        if (!slot) {
            const track = cardTemplate.cloneNode(true);
            slot = {
                track,
                title: track.querySelector('.wheel-card-title'),
                stats: track.querySelectorAll('.wheel-card-meta > span > span'),
                excerpt: track.querySelector('.wheel-card-excerpt'),
                image: track.querySelector('.wheel-card-cover'),
                glow: track.querySelector('.wheel-card-glow'),
                loader: track.querySelector('.wheel-card-loader')
            };
            const settleCover = () => {
                if (!slot.image.hasAttribute('src') || !slot.image.complete) return;
                slot.image.hidden = !slot.image.naturalWidth;
                slot.loader.hidden = true;
            };
            slot.image.addEventListener('load', settleCover);
            slot.image.addEventListener('error', settleCover);
            osuWheel.append(track);
        }
        slot.track.dataset.trackIndex = index;
        slot.track.id = 'wheel-track-' + index;
        slot.title.textContent = post.title;
        const [symbols, time, date] = metrics(post);
        slot.stats[0].textContent = time;
        slot.stats[1].textContent = date;
        slot.stats[2].textContent = symbols;
        slot.loader.hidden = !post.cover;
        slot.excerptText = undefined;
        slot.active = undefined;
        slot.selected = undefined;
        slot.visual = null;
        slots.set(index, slot);
        return slot;
    }

    function recycleSlot(index, slot) {
        slots.delete(index);
        slot.track.hidden = true;
        setCardGlow(slot, false, true);
        slot.track.removeAttribute('id');
        slot.image.removeAttribute('src');
        slot.image.hidden = true;
        slot.loader.hidden = true;
        spareSlots.push(slot);
    }

    function observeWheelGeometry() {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(osuWheel);
        resizeObserver.observe(heroPreview);
        resizeObserver.observe(container.querySelector('.wheel-controls'));
    }

    // ================================
    // 自动吸附函数
    // ================================
    function startSnapTimer() {
        clearSnapTimer();
        snapTimer = setTimeout(() => {
            targetOffset = Math.round(targetOffset);
            resetWheelStopState();
            snapTimer = null;
        }, CONFIG.snapDelay);
    }

    function markWheelInputActive() {
        wheelInputActive = true;
        wheelDecayElapsedMs = 0;
        wheelPrevGap = Infinity;
        clearSnapTimer();
    }

    function maybeSnapOnPhysicalStop(deltaSec) {
        if (!wheelInputActive || deltaSec <= 0) return;
        const gap = Math.abs(targetOffset - offset);
        const isDecaying = gap <= wheelPrevGap + 0.0001 / 60;
        wheelPrevGap = gap;

        if (isDecaying && gap <= CONFIG.wheelStopGap) {
            wheelDecayElapsedMs += deltaSec * 1000;
        } else {
            wheelDecayElapsedMs = 0;
        }

        if (wheelDecayElapsedMs >= CONFIG.wheelStopStableMs) {
            resetWheelStopState();
            targetOffset = Math.round(targetOffset);
        }
    }

    function setWheelTargetOffset(nextOffset, { markInput = false } = {}) {
        if (!Number.isFinite(nextOffset) || (nextOffset === targetOffset && !selectionScroll)) return false;
        selectionScroll = null;
        targetOffset = nextOffset;
        if (markInput) markWheelInputActive();
        return true;
    }

    function resetWheelRuntimeState() {
        clearSnapTimer();
        resetWheelStopState();
        if (resizeObserver) resizeObserver.disconnect();
        if (resizeRafId !== null) {
            cancelAnimationFrame(resizeRafId);
            resizeRafId = null;
        }
        if (titleResizeHandler) {
            window.removeEventListener('resize', titleResizeHandler);
            titleResizeHandler = null;
        }

    }

    function cardWindow(offset, height, cardHeight, spacing, count) {
        const center = height * CONFIG.selectionHeightRatio;
        const margin = cardHeight + 2 * spacing;
        return [
            Math.max(0, Math.floor(offset - (center + margin) / spacing)),
            Math.min(count - 1, Math.ceil(offset + (height - center + margin) / spacing))
        ];
    }

    // ================================
    // 渲染函数
    // ================================
    function render(deltaSec = 0, scrollingToSelection = Boolean(selectionScroll)) {
        if (!getTrackCount()) return;

        const activeIndex = clampOffset(Math.round(offset));
        const activeId = 'wheel-track-' + activeIndex;
        if (osuWheel.getAttribute('aria-activedescendant') !== activeId) osuWheel.setAttribute('aria-activedescendant', activeId);
        const portrait = isPortraitMode();
        const spacing = portrait ? CONFIG.mobileSpacing : CONFIG.spacing;
        const stagger = portrait ? CONFIG.mobileStagger : CONFIG.stagger;
        const wheelMoving = isWheelMoving() || Boolean(selectionScroll || snapTimer);
        const followFactor = getTransformFollowFactor(deltaSec);

        if (wheelMoving !== lastWheelMovingState) {
            container.classList.toggle('is-wheel-moving', wheelMoving);
            if (wheelMoving) abortPreviewRequest();
            lastWheelMovingState = wheelMoving;
        }

        if (wheelMoving) {
            const target = sourceTracks[clampOffset(Math.round(targetOffset))];
            const ready = previewBody && (target === previewPost || previewCache.has(target.preview));
            showPreviewLayer(ready ? previewBody : previewLoader);
        } else {
            const post = sourceTracks[activeIndex];
            if (post !== selectedPost) abortPreviewRequest();
            syncHeroSelection(post);
            syncHeroCover(post.cover);
            showPreview(post);
        }

        const [first, last] = cardWindow(offset, wheelHeight, cardHeight, spacing, getTrackCount());
        for (const [index, slot] of slots) {
            if (index < first || index > last) recycleSlot(index, slot);
        }
        let coverBudget = wheelMoving ? 0 : 1;
        for (let index = first; index <= last; index++) {
            const distance = index - offset;
            const x = Math.abs(distance) * stagger;
            const y = wheelHeight * CONFIG.selectionHeightRatio - cardHeight / 2 + distance * spacing;
            const active = index === activeIndex;
            const scale = scrollingToSelection
                ? 1 - .03 * Math.min(1, Math.abs(distance))
                : active ? 1 : .97;
            const post = sourceTracks[index];
            const slot = getSlot(index, post);
            const { track, image } = slot;
            let visual = slot.visual;
            if (!visual) {
                visual = { x, y, scale };
                slot.visual = visual;
            } else {
                visual.x += (x - visual.x) * followFactor;
                visual.y += (y - visual.y) * followFactor;
                visual.scale += (scale - visual.scale) * followFactor;
            }

            const visible = cardIntersectsViewport(visual, wheelWidth, wheelHeight, cardHeight, cardGutter + (active ? 0 : cardIndent));
            if (track.hidden === visible) {
                track.hidden = !visible;
                if (!visible) setCardGlow(slot, false, true);
            }
            if (!visible) continue;
            const excerpt = visibleExcerpt(post);
            if (slot.excerptText !== excerpt || slot.excerpt.hidden === Boolean(excerpt)) {
                renderExcerpt(slot.excerpt, excerpt);
                slot.excerptText = excerpt;
            }
            if (coverBudget && post.cover && !image.hasAttribute('src')) {
                image.src = post.cover;
                coverBudget--;
            }

            if (visual.appliedX !== visual.x || visual.appliedY !== visual.y || visual.appliedScale !== visual.scale) {
                track.style.transform = `translate3d(${visual.x}px, ${visual.y}px, 0) scale(${visual.scale})`;
                track.style.setProperty('--wheel-card-x', visual.x + 'px');
                track.style.setProperty('--wheel-card-scale', visual.scale);
                visual.appliedX = visual.x;
                visual.appliedY = visual.y;
                visual.appliedScale = visual.scale;
            }
            if (slot.active !== active) {
                track.classList.toggle('active', active);
                slot.active = active;
            }
            const selected = post === selectedPost;
            if (slot.selected !== selected) {
                track.classList.toggle('is-selected', selected);
                track.setAttribute('aria-selected', selected);
                slot.selected = selected;
            }
            setCardGlow(slot, active && selected);
            const zIndex = CONFIG.activeZIndex - Math.round(Math.abs(distance));
            if (visual.zIndex !== zIndex) {
                track.style.zIndex = String(zIndex);
                visual.zIndex = zIndex;
            }
            const opacity = .84 + .16 * getTrackOpacity(distance);
            if (visual.opacity !== opacity) {
                track.style.opacity = String(opacity);
                visual.opacity = opacity;
            }
        }

        if (timelineSlider) {
            const nextTimelineValue = offset;
            if (!Number.isFinite(lastTimelineValue) || Math.abs(nextTimelineValue - lastTimelineValue) >= CONFIG.sliderSyncThreshold) {
                timelineSlider.value = String(nextTimelineValue);
                lastTimelineValue = nextTimelineValue;
            }
        }
    }

    // ================================
    // 鼠标滚轮事件（统一 scrollUnit）
    // ================================
    function isOverScrollSurface(x, y) {
        return document.elementsFromPoint(x, y).includes(scrollSurface);
    }

    function handleWheel(e) {
        if (!e.target.closest('.osu-wheel, .wheel-scroll-surface') ||
            !isOverScrollSurface(e.clientX, e.clientY)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const deltaOffset = (e.deltaY / CONFIG.scrollUnit) * CONFIG.scrollDirection;
        const nextOffset = clampOffset((selectionScroll ? offset : targetOffset) + deltaOffset);
        if (!setWheelTargetOffset(nextOffset, { markInput: true })) return;
        startSnapTimer();
    }

    function handleKey(e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const selected = clampOffset(Math.round(targetOffset));
        let next;
        switch (e.key) {
            case 'ArrowUp': next = selected - 1; break;
            case 'ArrowDown': next = selected + 1; break;
            case 'ArrowLeft':
            case 'ArrowRight':
                if (e.target !== timelineSlider) return;
                next = selected + (e.key === 'ArrowLeft' ? -1 : 1);
                break;
            case 'Home': next = 0; break;
            case 'End': next = getMaxOffset(); break;
            case 'Enter':
                if (e.target === osuWheel) {
                    openPost(sourceTracks[Math.round(offset)]);
                    e.preventDefault();
                }
                return;
            default: return;
        }
        e.preventDefault();
        clearSnapTimer();
        resetWheelStopState();
        setWheelTargetOffset(clampOffset(next));
    }

    // ================================
    // 触屏拖动事件
    // ================================
    function handleTouchStart(e) {
        if (e.touches.length !== 1 || !getTrackCount()) return;
        const touch = e.touches[0];
        if (!e.target.closest('.osu-wheel, .wheel-scroll-surface') ||
            !isOverScrollSurface(touch.clientX, touch.clientY)) return;
        e.stopPropagation();

        if (selectionScroll) setWheelTargetOffset(offset);
        isTouchDragging = true;
        startY = touch.clientY;
        startOffset = targetOffset;
        clearSnapTimer();
        resetWheelStopState();
    }

    function handleTouchMove(e) {
        if (!isTouchDragging) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.touches.length !== 1) return;

        const deltaY = e.touches[0].clientY - startY;
        const touchDirection = CONFIG.touchDirection;
        const nextOffset = clampOffset(startOffset + deltaY * CONFIG.touchMoveFactor * touchDirection);
        setWheelTargetOffset(nextOffset);
    }

    function handleTouchEnd() {
        if (!isTouchDragging) return;
        isTouchDragging = false;
        startSnapTimer();
    }

    // ================================
    // 动画循环
    // ================================
    function animate(timestamp) {
        if (timestamp !== undefined) {
            if (lastTime === null) lastTime = timestamp;
            const delta = Math.min(.05, (timestamp - lastTime) / 1000);
            lastTime = timestamp;

            const scrollingToSelection = Boolean(selectionScroll);
            if (selectionScroll) {
                const progress = (timestamp - selectionScroll.start) / selectionScroll.duration;
                offset = selectionOffsetAt(selectionScroll.offset, targetOffset, progress);
                if (progress >= 1) selectionScroll = null;
            } else if (delta > 0) {
                offset += (targetOffset - offset) * (1 - offsetDecay ** (delta * 60));
                if (Math.abs(targetOffset - offset) <= CONFIG.settleThreshold) {
                    offset = targetOffset;
                }
                maybeSnapOnPhysicalStop(delta);
            }

            render(scrollingToSelection ? 0 : delta, scrollingToSelection);
        }
        animationFrameId = requestAnimationFrame(animate);
    }

    // ================================
    // 主初始化函数
    // ================================
    const wheel = document.querySelector?.('.osu-container');
    const indexRequest = wheel && fetch(wheel.dataset.wheelIndex).then(response => {
        if (!response.ok) throw new Error('Wheel index unavailable');
        return response.json();
    }).catch(() => null);

    function initFilmBrowser() {
        container = wheel;
        const panel = container.closest('.browse-panel');
        osuWheel = container.querySelector('.osu-wheel');
        scrollSurface = container.querySelector('.wheel-scroll-surface');
        heroCovers = panel.querySelectorAll('.wheel-panel-covers .wheel-hero-cover');
        heroSummary = container.querySelector('.wheel-post-summary');
        heroPreview = container.querySelector('.track-detail');
        timelineSlider = container.querySelector('#osu-timeline-slider');
        previewTemplate = heroPreview.querySelector('template').content.firstElementChild;
        previewLayer = previewLoader = heroPreview.querySelector('.wheel-preview-loader');
        summaryTemplate = heroSummary.firstElementChild.cloneNode(true);
        allTracks = sourceTracks = prepareTracks(JSON.parse(container.querySelector('.wheel-seed').textContent));
        const initial = searchPath(container.dataset.initial);
        selectedPost = allTracks.find(post => post.searchPath === initial);
        let lastResult = '';
        const filters = bindFilters(current => {
            const urls = sourceTracks.map(post => new URL(post.href, document.baseURI).href);
            const signature = JSON.stringify(urls);
            if (signature === lastResult) return;
            lastResult = signature;
            panel.dispatchEvent(new CustomEvent('film-filter', { detail: {
                urls, href: current ? new URL(current.href, document.baseURI).href : urls[0]
            } }));
        });
        panel.addEventListener('film-selection', ({ detail }) => {
            const index = sourceTracks.findIndex(post => post.searchPath === searchPath(detail));
            if (index < 0) return;
            const post = sourceTracks[index];
            if (post !== selectedPost) abortPreviewRequest();
            timelineSlider.value = String(index);
            syncHeroSelection(post);
            syncHeroCover(post.cover);
            showPreview(post);
        });
        panel.addEventListener('browse-panel-open', () => showPreview(selectedPost));
        new ResizeObserver(() => {
            if (previewBody && previewLayer === previewBody) fillPreview();
            else showPreview(selectedPost);
        }).observe(heroPreview);
        timelineSlider.addEventListener('input', () =>
            panel.dispatchEvent(new CustomEvent('film-seek', { detail: Number(timelineSlider.value) })));
        new ResizeObserver(updateWheelMetrics).observe(container.querySelector('.wheel-controls'));
        container.classList.add('is-wheel-revealed');
        indexRequest.then(() => filters.indexSettled());
    }

    function initOsuWheel() {
        if (wheel?.classList.contains('wheel-film-mode')) return initFilmBrowser();
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        resetWheelRuntimeState();
        container = wheel;
        osuWheel = document.querySelector('.osu-wheel');
        scrollSurface = container?.querySelector('.wheel-scroll-surface');
        const panel = container?.closest('.browse-panel');
        heroCovers = panel?.querySelectorAll('.wheel-panel-covers .wheel-hero-cover');
        heroSummary = container?.querySelector('.wheel-post-summary');
        heroPreview = container?.querySelector('.track-detail');
        const timeline = container?.querySelector('.osu-timeline');
        timelineSlider = document.getElementById('osu-timeline-slider');
        if (!container || !osuWheel) return;
        previewTemplate = heroPreview.querySelector('template').content.firstElementChild;
        previewLayer = previewLoader = heroPreview.querySelector('.wheel-preview-loader');
        container.classList.add('is-wheel-revealed');
        updateWheelMetrics();
        lastTimelineValue = NaN;

        summaryTemplate = heroSummary.firstElementChild.cloneNode(true);
        cardTemplate = osuWheel.querySelector('template').content.firstElementChild;
        openPostLink = osuWheel.querySelector('.wheel-open-post');
        const indexLoader = scrollSurface.querySelector('.wheel-index-loader');
        const filters = bindFilters();
        allTracks = sourceTracks = prepareTracks(JSON.parse(container.querySelector('.wheel-seed').textContent));
        indexLoader.hidden = true;
        osuWheel.classList.add('is-wheel-ready');
        timeline.hidden = false;
        updateWheelMetrics();
        offset = Math.floor(getTrackCount() / 2);
        targetOffset = offset;

        if (timelineSlider) {
            timelineSlider.min = '0';
            timelineSlider.max = String(getMaxOffset());
            timelineSlider.step = '0.01';
            timelineSlider.value = String(offset);

            if (!timelineSlider.dataset.trackSliderBound) {
                timelineSlider.addEventListener('input', () => {
                    const nextOffset = clampOffset(timelineSlider.valueAsNumber);
                    setWheelTargetOffset(nextOffset, { markInput: true });
                });

                timelineSlider.addEventListener('pointerdown', (e) => {
                    const maximum = getMaxOffset();
                    if (e.button !== 0 || !maximum || sliderPointer) return;
                    const { point, travel, thumbWidth } = sliderPointerMetrics(e.clientX);
                    if (travel <= 0) return;
                    e.preventDefault();
                    timelineSlider.blur();
                    const grab = point - (timelineSlider.valueAsNumber / maximum) * travel;
                    const dragging = Math.abs(grab) <= thumbWidth / 2;
                    sliderPointer = { id: e.pointerId, startX: e.clientX, grab: dragging ? grab : 0, dragging };
                    timelineSlider.setPointerCapture?.(e.pointerId);
                    if (dragging) setWheelTargetOffset(offset, { markInput: true });
                    else scrollToSelection(Math.round(sliderOffset(point, travel)));
                });

                timelineSlider.addEventListener('pointermove', (e) => {
                    if (sliderPointer?.id !== e.pointerId) return;
                    if (!sliderPointer.dragging && Math.abs(e.clientX - sliderPointer.startX) < 4) return;
                    const { point, travel } = sliderPointerMetrics(e.clientX);
                    if (travel <= 0) return;
                    e.preventDefault();
                    sliderPointer.dragging = true;
                    setWheelTargetOffset(sliderOffset(point - sliderPointer.grab, travel), { markInput: true });
                });

                const endSliderPointer = (e) => {
                    if (sliderPointer?.id !== e.pointerId) return;
                    if (sliderPointer.dragging) startSnapTimer();
                    sliderPointer = null;
                };
                timelineSlider.addEventListener('pointerup', endSliderPointer);
                timelineSlider.addEventListener('lostpointercapture', endSliderPointer);
                timelineSlider.addEventListener('keydown', handleKey);
                timelineSlider.dataset.trackSliderBound = '1';
            }
        }

        osuWheel.addEventListener('click', activateCard);
        observeWheelGeometry();
        titleResizeHandler = handleResize;
        window.addEventListener('resize', titleResizeHandler);

        container.addEventListener('wheel', handleWheel, { passive: false });
        container.addEventListener('touchstart', handleTouchStart, { passive: true });
        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd);
        container.addEventListener('touchcancel', handleTouchEnd);
        osuWheel.addEventListener('keydown', handleKey);

        function startAnimation() {
            if (animationFrameId !== null) return;
            lastTime = null;
            animate();
        }
        if (panel) {
            panel.addEventListener('browse-panel-open', startAnimation);
            panel.addEventListener('browse-panel-close', () => {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            });
        }
        if (!panel?.inert) startAnimation();
        render();
        filters.activate();
        indexRequest.then(tracks => {
            if (tracks) {
                const seed = new Map(allTracks.map(post => [post.searchPath, post]));
                allTracks = prepareTracks(tracks).map(post => seed.get(post.searchPath) || post);
            }
            filters.indexSettled();
        });
    }

    if (document.documentElement?.classList.contains('page-transition-pending')) {
        document.addEventListener('page-transition-reveal', initOsuWheel, { once: true });
    } else if (document.documentElement) {
        initOsuWheel();
    }

})();
