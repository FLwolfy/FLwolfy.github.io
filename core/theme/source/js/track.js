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
    let timelineSlider = null;
    let isSliderDragging = false;
    let sliderPointerId = null;
    let titleResizeHandler = null;
    let isTimelineTouchDragging = false;
    let timelineTouchStartY = 0;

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
    let selectionRevision = 0;
    let coverLayer = 0;
    const coverLoads = new Map();
    let wheelWidth = 0;
    let wheelHeight = 0;
    let cardHeight = 0;
    let cardIndent = 0;
    let lastTimelineValue = NaN;
    let lastWheelMovingState = false;
    let trackVisualStates = new WeakMap();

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

    function sliderToOffset(value) {
        return getTrackCount() - 1 - Number(value);
    }

    function offsetToSlider(value) {
        return getTrackCount() - 1 - value;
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
        const main = document.querySelector('#waves + main');
        if (main) {
            const bottom = container.getBoundingClientRect().bottom - main.getBoundingClientRect().top;
            container.style.setProperty('--wheel-viewport-bottom', bottom + 'px');
        }
        const header = container.offsetParent;
        const fish = header.querySelector('#jsi-flying-fish-container');
        const timelineEnd = fish?.getClientRects().length ? Math.min(header.clientHeight, fish.offsetTop) : header.clientHeight;
        container.style.setProperty('--wheel-timeline-bottom', (container.offsetTop + container.clientHeight - timelineEnd) + 'px');
        const controls = container.querySelector('.wheel-controls');
        if (isPortraitMode()) {
            const top = controls.getBoundingClientRect().bottom - container.getBoundingClientRect().top;
            container.style.setProperty('--wheel-mobile-top', top + 'px');
        }
        const style = getComputedStyle(osuWheel);
        ({ width: wheelWidth, height: wheelHeight } = osuWheel.getBoundingClientRect());
        cardHeight = parseFloat(style.getPropertyValue('--wheel-card-height'));
        cardIndent = parseFloat(style.getPropertyValue('--wheel-card-indent')) / 100;
    }

    function cardIntersectsViewport({ x, y, scale }, width, height, cardHeight, indent) {
        const halfHeight = cardHeight * scale / 2;
        const center = y + cardHeight / 2;
        const left = width + x - width * (1 - indent) * scale;
        return center + halfHeight > 0 && center - halfHeight < height && left < width && width + x > 0;
    }

    function handleResize() {
        if (resizeRafId !== null) return;
        resizeRafId = requestAnimationFrame(() => {
            resizeRafId = null;
            updateWheelMetrics();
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
            isTimelineTouchDragging ||
            isSliderDragging ||
            Math.abs(targetOffset - offset) > CONFIG.gapThreshold
        );
    }

    function setSliderTargetFromPointer(clientX, clientY) {
        if (!timelineSlider) return null;
        const rect = timelineSlider.getBoundingClientRect();
        if (rect.height <= 0) return null;

        const ratio = clamp((rect.bottom - clientY) / rect.height, 0, 1);
        const sliderValue = ratio * getMaxOffset();
        return clampOffset(sliderToOffset(sliderValue));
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
    function captureTrackData(track) {
        return {
            cover: track.dataset.cover || '',
            element: track,
            link: track.querySelector('.wheel-card-title'),
            excerpt: track.querySelector('.wheel-card-excerpt'),
            title: track.dataset.title,
            author: track.dataset.author,
            minutes: Number(track.dataset.minutes),
            date: track.dataset.date,
            groups: JSON.parse(track.dataset.groups),
            tags: JSON.parse(track.dataset.tags),
            summary: track.querySelector('.wheel-post-template').content,
            preview: track.querySelector('.wheel-preview-template').content
        };
    }

    function loadCover(url) {
        if (!coverLoads.has(url)) {
            const image = new Image();
            image.src = url;
            coverLoads.set(url, image.decode().then(() => true, () => false));
        }
        return coverLoads.get(url);
    }

    function syncHeroSelection(index) {
        const post = sourceTracks[index] || null;
        if (post === selectedPost) return;
        selectedPost = post;
        const revision = ++selectionRevision;
        const { summary, cover, preview } = post || {};
        if (summary) heroSummary.replaceChildren(summary.cloneNode(true));
        else heroSummary.replaceChildren();
        heroPreview.replaceChildren(...(preview ? [preview.cloneNode(true)] : []));
        heroPreview.hidden = !preview;
        const current = heroCovers[coverLayer];
        if (cover && current.getAttribute('src') === cover) {
            current.classList.add('is-current');
            loadCover(cover).then((ready) => {
                if (!ready && selectionRevision === revision) current.classList.remove('is-current');
            });
        } else if (cover) {
            loadCover(cover).then((ready) => {
                if (selectionRevision !== revision) return;
                if (ready) {
                    coverLayer = 1 - coverLayer;
                    const next = heroCovers[coverLayer];
                    next.src = cover;
                    next.classList.add('is-current');
                }
                current.classList.remove('is-current');
            });
        } else {
            current.classList.remove('is-current');
        }
        for (const adjacent of [index - 1, index + 1]) {
            const url = sourceTracks[adjacent]?.cover;
            if (url) loadCover(url);
        }
    }

    function searchPath(url) {
        const parsed = new URL(url, document.baseURI);
        return parsed.origin + parsed.pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
    }

    async function searchIndex(index, query) {
        const response = await index.debouncedSearch(query);
        if (!response) return null;
        const results = await Promise.all(response.results.map(result => result.data()));
        return new Map(results.map(result => [searchPath(result.meta?.url || result.url), result.excerpt]));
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
            const searchable = [post.title, post.author, ...post.groups, ...post.tags].join(' ').toLowerCase();
            const matches = indexedMatches ? indexedMatches.has(post.searchPath) : terms.every(term => searchable.includes(term));
            return matches &&
                (!groups.length || groups.some(group => post.groups.includes(group))) &&
                (!tags.length || tags.some(tag => post.tags.includes(tag)));
        }).sort((a, b) => {
            if (sort === 'title') return a.title.localeCompare(b.title);
            if (sort === 'time') return a.minutes - b.minutes;
            return b.date.localeCompare(a.date);
        });
    }

    function bindDropdowns(form, applyFilters) {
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
            menu.addEventListener('click', event => {
                if (event.target.matches('.wheel-dropdown-clear')) {
                    for (const input of menu.querySelectorAll('input:checked')) input.checked = false;
                    updateSummary();
                    applyFilters();
                } else if (!multiple && event.target.matches('input')) {
                    close(true);
                }
            });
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

    function bindFilters() {
        const form = container.querySelector('.wheel-controls');
        const control = id => form.querySelector('#wheel-' + id);
        const empty = container.querySelector('.wheel-empty');
        const timeline = timelineSlider.closest('.osu-timeline');
        const selectedValues = name => Array.from(form.querySelectorAll(`input[name="${name}"]:checked`), input => input.value);
        const search = control('search');
        const indexUrl = form.dataset.pagefind;
        let index;
        let query = '';
        let indexedMatches;
        let revision = 0;
        async function updateQuery() {
            const next = search.value.trim();
            if (next === query) return;
            query = next;
            const request = ++revision;
            if (next && indexUrl) {
                try {
                    index ||= import(indexUrl);
                    const matches = await searchIndex(await index, next);
                    if (request !== revision || !matches) return;
                    indexedMatches = matches;
                } catch {
                    if (request !== revision) return;
                    indexedMatches = undefined;
                }
            } else {
                indexedMatches = undefined;
            }
            for (const post of allTracks) renderExcerpt(post.excerpt, indexedMatches?.get(post.searchPath));
            applyFilters();
        }
        function applyFilters() {
            const current = sourceTracks[clampOffset(Math.round(targetOffset))];
            const matchingTracks = filterTracks(allTracks, {
                query,
                indexedMatches,
                groups: selectedValues('group'),
                tags: selectedValues('collection'),
                sort: selectedValues('sort')[0]
            });
            if (matchingTracks.length === sourceTracks.length && matchingTracks.every((post, index) => post === sourceTracks[index])) return;
            sourceTracks = matchingTracks;
            control('matches').value = form.dataset.matches.replace('%s', sourceTracks.length);
            empty.hidden = Boolean(sourceTracks.length);
            timeline.hidden = !sourceTracks.length;
            timelineSlider.max = String(getMaxOffset());
            clearSnapTimer();
            resetWheelStopState();
            selectionScroll = null;
            const same = sourceTracks.indexOf(current);
            const next = same >= 0 ? same : Math.floor(sourceTracks.length / 2);
            const matching = new Set(sourceTracks);
            for (const post of allTracks) {
                post.element.classList.remove('active');
                if (!matching.has(post)) {
                    post.element.hidden = true;
                }
            }
            indexTracks();
            trackVisualStates = new WeakMap();
            lastTimelineValue = NaN;
            if (sourceTracks.length) {
                offset = clampOffset(offset);
                if (Math.abs(offset - next) < 1) {
                    offset = next + (next < getMaxOffset() ? 1 : -1);
                }
                scrollToSelection(next);
            } else {
                offset = targetOffset = 0;
                syncHeroSelection(-1);
            }
        }
        bindDropdowns(form, applyFilters);
        form.addEventListener('input', event => {
            if (event.target === search) updateQuery();
            else applyFilters();
        });
        form.addEventListener('submit', event => {
            event.preventDefault();
            updateQuery();
        });
    }

    function initTracks() {
        allTracks = sourceTracks = Array.from(osuWheel.querySelectorAll('.track'), captureTrackData);
        for (const post of allTracks) post.searchPath = searchPath(post.link.href);
        indexTracks();
    }

    function indexTracks() {
        sourceTracks.forEach(({ element }, index) => {
            element.dataset.trackIndex = String(index);
        });
    }

    function isNavigableAnchorTarget(target) {
        if (!(target instanceof Element)) return false;
        const anchor = target.closest('a');
        if (!anchor) return false;
        const href = anchor.getAttribute('href') || '';
        return Boolean(href && href !== '#');
    }

    function initTrackInteraction() {
        allTracks.forEach(({ element: track }) => {
            let touchMoved = false;
            const activate = (event) => {
                if (event && isNavigableAnchorTarget(event.target)) return;
                const resolvedIdx = Number(track.dataset.trackIndex);
                if (isValidSourceIndex(resolvedIdx)) {
                    scrollToSelection(resolvedIdx);
                }
            };

            track.addEventListener('click', activate);
            track.addEventListener('touchstart', () => {
                touchMoved = false;
            }, { passive: true });
            track.addEventListener('touchmove', () => {
                touchMoved = true;
            }, { passive: true });
            track.addEventListener('touchend', (e) => {
                if (isNavigableAnchorTarget(e.target)) return;
                if (!touchMoved) {
                    e.preventDefault();
                    activate(e);
                }
            });
        });
    }

    function observeWheelGeometry() {
        resizeObserver = new ResizeObserver(handleResize);
        const waves = document.getElementById('waves');
        if (waves) resizeObserver.observe(waves);
        resizeObserver.observe(osuWheel);
        resizeObserver.observe(container.querySelector('.wheel-controls'));
        container.offsetParent.addEventListener('fish-ready', handleResize, { once: true });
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
        if (!Number.isFinite(nextOffset) || nextOffset === targetOffset) return false;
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

    function bindTimelineEvents(timeline) {
        if (!timeline || timeline.dataset.trackTimelineBound) return;

        // 吞掉事件，避免 timeline 面板滚动/拖动触发页面或外层 wheel 行为
        const absorbEvents = ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'click'];
        absorbEvents.forEach((eventName) => {
            timeline.addEventListener(eventName, (e) => e.stopPropagation(), { passive: true });
        });

        timeline.addEventListener('wheel', (e) => {
            handleWheel(e);
        }, { passive: false });

        timeline.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            if (!isPortraitMode() || e.touches.length !== 1 || !getTrackCount()) return;
            isTimelineTouchDragging = true;
            timelineTouchStartY = e.touches[0].clientY;
            startOffset = targetOffset;
            clearSnapTimer();
            resetWheelStopState();
        }, { passive: true });

        timeline.addEventListener('touchmove', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (!isTimelineTouchDragging || !isPortraitMode() || e.touches.length !== 1 || !getTrackCount()) return;
            const deltaY = e.touches[0].clientY - timelineTouchStartY;
            const touchDirection = CONFIG.touchDirection;
            const nextOffset = clampOffset(startOffset + deltaY * CONFIG.touchMoveFactor * touchDirection);
            setWheelTargetOffset(nextOffset);
        }, { passive: false });

        timeline.addEventListener('touchend', (e) => {
            e.stopPropagation();
            if (!isTimelineTouchDragging) return;
            isTimelineTouchDragging = false;
            startSnapTimer();
        }, { passive: true });

        timeline.addEventListener('touchcancel', (e) => {
            e.stopPropagation();
            if (!isTimelineTouchDragging) return;
            isTimelineTouchDragging = false;
            startSnapTimer();
        }, { passive: true });

        timeline.dataset.trackTimelineBound = '1';
    }

    // ================================
    // 渲染函数
    // ================================
    function render(deltaSec = 0, scrollingToSelection = Boolean(selectionScroll)) {
        if (!getTrackCount()) return;

        const activeIndex = clampOffset(Math.round(offset));
        const portrait = isPortraitMode();
        const spacing = portrait ? CONFIG.mobileSpacing : CONFIG.spacing;
        const stagger = portrait ? CONFIG.mobileStagger : CONFIG.stagger;
        const wheelMoving = isWheelMoving();
        const followFactor = getTransformFollowFactor(deltaSec);

        if (wheelMoving !== lastWheelMovingState) {
            container.classList.toggle('is-wheel-moving', wheelMoving);
            lastWheelMovingState = wheelMoving;
        }

        sourceTracks.forEach(({ element: track, link }, index) => {
            const distance = index - offset;
            const x = Math.abs(distance) * stagger;
            const y = wheelHeight * CONFIG.selectionHeightRatio - cardHeight / 2 + distance * spacing;
            const active = index === activeIndex;
            const scale = scrollingToSelection
                ? 1 - .03 * Math.min(1, Math.abs(distance))
                : active ? 1 : .97;
            let visual = trackVisualStates.get(track);
            if (!visual) {
                visual = { x, y, scale };
                trackVisualStates.set(track, visual);
            } else {
                visual.x += (x - visual.x) * followFactor;
                visual.y += (y - visual.y) * followFactor;
                visual.scale += (scale - visual.scale) * followFactor;
            }

            const visible = cardIntersectsViewport(visual, wheelWidth, wheelHeight, cardHeight, active ? 0 : cardIndent);
            if (track.hidden === visible) track.hidden = !visible;
            if (!visible) {
                if (visual.active) {
                    track.classList.remove('active');
                    visual.active = undefined;
                }
                return;
            }

            if (visual.appliedX !== visual.x || visual.appliedY !== visual.y || visual.appliedScale !== visual.scale) {
                track.style.transform = `translate3d(${visual.x}px, ${visual.y}px, 0) scale(${visual.scale})`;
                visual.appliedX = visual.x;
                visual.appliedY = visual.y;
                visual.appliedScale = visual.scale;
            }
            if (visual.active !== active) {
                track.classList.toggle('active', active);
                link.tabIndex = active ? 0 : -1;
                visual.active = active;
            }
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
        });

        syncHeroSelection(clampOffset(Math.round(targetOffset)));

        if (timelineSlider) {
            const nextTimelineValue = offsetToSlider(offset);
            if (!Number.isFinite(lastTimelineValue) || Math.abs(nextTimelineValue - lastTimelineValue) >= CONFIG.sliderSyncThreshold) {
                timelineSlider.value = String(nextTimelineValue);
                lastTimelineValue = nextTimelineValue;
            }
        }
    }

    // ================================
    // 鼠标滚轮事件（统一 scrollUnit）
    // ================================
    function handleWheel(e) {
        e.preventDefault();
        e.stopPropagation();
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const deltaOffset = (e.deltaY / CONFIG.scrollUnit) * CONFIG.scrollDirection;
        const nextOffset = clampOffset(targetOffset + deltaOffset);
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
            case 'Home': next = 0; break;
            case 'End': next = getMaxOffset(); break;
            case 'Enter':
                if (e.target === osuWheel) {
                    sourceTracks[selected]?.link.click();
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
        if (e.touches.length !== 1) return;
        e.stopPropagation();

        isTouchDragging = true;
        startY = e.touches[0].clientY;
        startOffset = targetOffset;
        clearSnapTimer();
        resetWheelStopState();
    }

    function handleTouchMove(e) {
        e.preventDefault();
        e.stopPropagation();
        if (!isTouchDragging || e.touches.length !== 1) return;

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
    function initOsuWheel() {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        resetWheelRuntimeState();
        container = document.querySelector('.osu-container');
        osuWheel = document.querySelector('.osu-wheel');
        heroCovers = document.querySelectorAll('.wheel-hero-cover');
        heroSummary = container?.querySelector('.wheel-post-summary');
        heroPreview = container?.querySelector('.track-detail');
        const timeline = document.querySelector('.osu-timeline');
        timelineSlider = document.getElementById('osu-timeline-slider');
        if (!container || !osuWheel) return;
        updateWheelMetrics();
        lastTimelineValue = NaN;

        bindTimelineEvents(timeline);

        initTracks();
        if (!getTrackCount()) return;
        osuWheel.classList.add('is-wheel-ready');
        offset = Math.floor(getTrackCount() / 2);
        targetOffset = offset;
        bindFilters();

        if (timelineSlider) {
            timelineSlider.min = '0';
            timelineSlider.max = String(getMaxOffset());
            timelineSlider.step = '0.01';
            timelineSlider.value = String(getMaxOffset());

            if (!timelineSlider.dataset.trackSliderBound) {
                timelineSlider.addEventListener('input', () => {
                    const nextOffset = clampOffset(sliderToOffset(timelineSlider.value));
                    setWheelTargetOffset(nextOffset, { markInput: true });
                });

                timelineSlider.addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    isSliderDragging = true;
                    sliderPointerId = e.pointerId;
                    timelineSlider.setPointerCapture?.(e.pointerId);
                    const nextOffset = setSliderTargetFromPointer(e.clientX, e.clientY);
                    if (nextOffset === null) return;
                    setWheelTargetOffset(nextOffset, { markInput: true });
                });

                timelineSlider.addEventListener('pointermove', (e) => {
                    if (!isSliderDragging || (sliderPointerId !== null && e.pointerId !== sliderPointerId)) return;
                    e.preventDefault();
                    const nextOffset = setSliderTargetFromPointer(e.clientX, e.clientY);
                    if (nextOffset === null) return;
                    setWheelTargetOffset(nextOffset, { markInput: true });
                });

                timelineSlider.addEventListener('pointerup', (e) => {
                    if (sliderPointerId !== null && e.pointerId !== sliderPointerId) return;
                    isSliderDragging = false;
                    sliderPointerId = null;
                    startSnapTimer();
                });

                timelineSlider.addEventListener('pointercancel', (e) => {
                    if (sliderPointerId !== null && e.pointerId !== sliderPointerId) return;
                    isSliderDragging = false;
                    sliderPointerId = null;
                    startSnapTimer();
                });
                timelineSlider.dataset.trackSliderBound = '1';
            }
        }

        initTrackInteraction();
        observeWheelGeometry();
        titleResizeHandler = handleResize;
        window.addEventListener('resize', titleResizeHandler);

        osuWheel.addEventListener('wheel', handleWheel, { passive: false });
        osuWheel.addEventListener('touchstart', handleTouchStart, { passive: true });
        osuWheel.addEventListener('touchmove', handleTouchMove, { passive: false });
        osuWheel.addEventListener('touchend', handleTouchEnd);
        osuWheel.addEventListener('touchcancel', handleTouchEnd);
        osuWheel.addEventListener('keydown', handleKey);

        lastTime = null;
        animate();
        render();
    }

    if (document.documentElement?.classList.contains('page-transition-pending')) {
        document.addEventListener('page-transition-reveal', initOsuWheel, { once: true });
    } else if (document.documentElement) {
        initOsuWheel();
    }

})();
