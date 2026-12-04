(function() {
    // ================================
    // 配置参数
    // ================================
    const CONFIG = {
        activeZIndex: 50,          // 激活条目的 z-index
        visibleCount: 11,          // 右侧可见条目数量（奇数）
        edgeOpacity: 0.15,
        opacityFalloffPower: 1.5,
        spacing: 15,               // 每条条目角度间隔（度数）
        mobileSpacing: 12,         // 移动端 spacing

        radius: 324,               // 圆弧半径
        scrollUnit: 120,           // 一格滚动单位
        scrollDirection: 1,        // 滚动方向：1 为默认，-1 为反向
        touchDirection: -1,        // 触控方向：1 为默认，-1 为反向
        animateSpeed: 5,           // 动画速度（数值越大越快）
        touchMoveFactor: 0.05,     // 触屏/拖拽灵敏度
        transformFollowMs: 200,    // JS 模拟 transform 0.2s 的追随时长
        offsetX: 0,                // X 轴偏移
        snapDelay: 70,             // 自动吸附延迟（ms）
        gapThreshold: 0.01,        // 位置差异阈值（小于该值时认为已到达目标位置）
        settleThreshold: 0.002,    // 贴近目标后直接钉住，避免静止态仍反复写 transform
        asyncRenderInternal: 30,   // 触发下一个 slot 异步渲染的时间间隔（ms）
        wheelStopGap: 0.55 / 60,
        wheelStopStableMs: 120,    // 真实停止判定：持续低速时长（ms）
        sliderSyncThreshold: 0.01
    };

    // ================================
    // 内部状态变量
    // ================================
    let halfVisible = Math.floor(CONFIG.visibleCount / 2);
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
    let trackPool = [];
    let poolAssignments = [];
    let slotUpdateTokens = [];
    let slotPendingSourceIndex = [];
    let slotPendingToken = [];
    let slotRenderedSourceIndex = [];
    let slotIsEmptyCard = [];
    let slotHeights = [];
    let slotDirty = [];
    let sourceSignatures = [];
    let slotRenderedSignature = [];
    let poolInitialized = false;
    let currentPoolHeadSource = 0;
    let resizeRafId = null;
    let slotRenderCursor = 0;
    let slotRenderUnlockAt = 0;
    let offset = 0;
    let targetOffset = 0;
    let wheelInputActive = false;
    let wheelDecayElapsedMs = 0;
    let wheelPrevGap = Infinity;
    let forcedActiveIndex = -1;
    let forceSelectionVisualUntil = 0;
    let heroCovers, heroSummary;
    let selectedIndex = -1;
    let selectionRevision = 0;
    let coverLayer = 0;
    const coverLoads = new Map();
    let cachedWheelCenterY = 0;
    let lastTimelineValue = NaN;
    let lastWheelMovingState = false;
    let trackVisualStates = new WeakMap();

    function getPoolSize() {
        // Keep one lightweight buffer slot while rendering only the right-side semicircle.
        return Math.max(2, CONFIG.visibleCount + 1);
    }

    function getLeadSlotCount() {
        // Keep one extra logical slot at the opposite center as a hidden buffer slot.
        return halfVisible + 1;
    }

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
        const progress = Math.min(Math.abs(distance) / halfVisible, 1);
        return 1 - (1 - CONFIG.edgeOpacity) * progress ** CONFIG.opacityFalloffPower;
    }

    function isPortraitMode() {
        return getComputedStyle(document.documentElement).getPropertyValue('--grid-tier').trim() === 'phone';
    }

    function updateWheelMetrics() {
        cachedWheelCenterY = osuWheel ? osuWheel.clientHeight * (isPortraitMode() ? .48 : .4) : 0;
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

    function resetTrackVisualState(track) {
        if (!track) return;
        track.dataset.visualReset = '1';
    }

    function setForcedActiveIndex(index) {
        const valid = isValidSourceIndex(index);
        forcedActiveIndex = valid ? index : -1;
        forceSelectionVisualUntil = valid ? performance.now() + 140 : 0;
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
            link: track.dataset.link || '#',
            title: track.dataset.title,
            author: track.dataset.author,
            minutes: Number(track.dataset.minutes),
            date: track.dataset.date,
            groups: JSON.parse(track.dataset.groups),
            tags: JSON.parse(track.dataset.tags),
            height: track.offsetHeight || track.getBoundingClientRect().height || 0,
            html: track.querySelector('.track-content').outerHTML,
            summary: track.querySelector('.wheel-post-template').content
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
        if (index === selectedIndex) return;
        selectedIndex = index;
        const revision = ++selectionRevision;
        const { summary, cover } = sourceTracks[index] || {};
        if (summary) heroSummary.replaceChildren(summary.cloneNode(true));
        else heroSummary.replaceChildren();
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

    function filterTracks(tracks, { query, minutes, covers, group, tag, sort }) {
        const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        return tracks.filter(post => {
            const searchable = [post.title, post.author, ...post.groups, ...post.tags].join(' ').toLowerCase();
            return terms.every(term => searchable.includes(term)) &&
                post.minutes <= minutes && (!covers || post.cover) &&
                (!group || post.groups.includes(group)) && (!tag || post.tags.includes(tag));
        }).sort((a, b) => {
            if (sort === 'title') return a.title.localeCompare(b.title);
            if (sort === 'time') return a.minutes - b.minutes;
            return b.date.localeCompare(a.date);
        });
    }

    function bindFilters() {
        const form = container.querySelector('.lazer-controls');
        const control = id => form.querySelector('#lazer-' + id);
        const coverButton = control('covers');
        const minutes = control('minutes');
        const empty = container.querySelector('.lazer-empty');
        const timeline = timelineSlider.closest('.osu-timeline');
        function applyFilters() {
            const current = sourceTracks[clampOffset(Math.round(targetOffset))];
            const max = minutes.value === minutes.max;
            control('time').value = max ? '∞' : minutes.value + 'm';
            sourceTracks = filterTracks(allTracks, {
                query: control('search').value,
                minutes: max ? Infinity : Number(minutes.value),
                covers: coverButton.getAttribute('aria-pressed') === 'false',
                group: control('group').value,
                tag: control('collection').value,
                sort: control('sort').value
            });
            control('matches').value = sourceTracks.length + ' matches';
            empty.hidden = Boolean(sourceTracks.length);
            timeline.hidden = !sourceTracks.length;
            timelineSlider.max = String(getMaxOffset());
            clearSnapTimer();
            resetWheelStopState();
            setForcedActiveIndex(-1);
            const same = sourceTracks.indexOf(current);
            offset = targetOffset = same >= 0 ? same : Math.floor(sourceTracks.length / 2);
            selectedIndex = -2;
            sourceSignatures = sourceTracks.map(buildTrackSignature);
            poolInitialized = false;
            lastTimelineValue = NaN;
            if (sourceTracks.length) render();
            else {
                for (const slot of trackPool) slot.style.display = 'none';
                syncHeroSelection(-1);
            }
        }
        form.addEventListener('input', applyFilters);
        form.addEventListener('submit', event => {
            event.preventDefault();
            applyFilters();
        });
        coverButton.addEventListener('click', () => {
            coverButton.setAttribute('aria-pressed', String(coverButton.getAttribute('aria-pressed') !== 'true'));
            applyFilters();
        });
    }

    function buildTrackSignature(trackData) {
        if (!trackData) return '';
        return [
            trackData.link || '',
            trackData.html || ''
        ].join('\u0001');
    }

    function clearDataset(el) {
        Object.keys(el.dataset).forEach((key) => {
            delete el.dataset[key];
        });
    }

    function applyTrackDataToSlot(slot, trackData, sourceIndex, slotIndex = -1) {
        clearDataset(slot);
        slot.innerHTML = trackData.html;
        slot.dataset.trackIndex = String(sourceIndex);
        slot.dataset.height = String(trackData.height || 0);
        slot.dataset.emptyCard = '0';
        if (slotIndex >= 0) {
            slotRenderedSourceIndex[slotIndex] = sourceIndex;
            slotIsEmptyCard[slotIndex] = false;
            slotHeights[slotIndex] = Number(trackData.height || 0);
            slotRenderedSignature[slotIndex] = sourceSignatures[sourceIndex] || '';
            slotDirty[slotIndex] = false;
        }
    }

    function applyEmptySlot(slot, slotIndex = -1) {
        clearDataset(slot);
        slot.innerHTML = '';
        slot.dataset.trackIndex = '-1';
        slot.dataset.height = '0';
        if (slotIndex >= 0) {
            slotRenderedSourceIndex[slotIndex] = -1;
            slotIsEmptyCard[slotIndex] = false;
            slotHeights[slotIndex] = 0;
            slotRenderedSignature[slotIndex] = '';
            slotDirty[slotIndex] = false;
        }
    }

    function clearSlotPending(slotIndex) {
        slotPendingSourceIndex[slotIndex] = null;
        slotPendingToken[slotIndex] = 0;
    }

    function isSlotInRefreshZone(slotIndex) {
        // One fixed hidden buffer slot only.
        return slotIndex === 0;
    }

    function cancelSlotRenderQueue() {
        // Queue is driven directly from render(); keep only state reset here.
        slotRenderUnlockAt = 0;
        slotRenderCursor = 0;
    }

    function bindSlotSourceAsync(slotIndex, sourceIndex) {
        const slot = trackPool[slotIndex];
        if (!slot) return;

        const token = (slotUpdateTokens[slotIndex] || 0) + 1;
        slotUpdateTokens[slotIndex] = token;
        slotPendingSourceIndex[slotIndex] = sourceIndex;
        slotPendingToken[slotIndex] = token;
        poolAssignments[slotIndex] = sourceIndex;
        slotDirty[slotIndex] = true;

        if (!isValidSourceIndex(sourceIndex)) {
            applyEmptySlot(slot, slotIndex);
            slot.classList.remove('is-content-hidden');
            slotDirty[slotIndex] = false;
        }
    }

    function bindSlotSourceSync(slotIndex, sourceIndex) {
        const slot = trackPool[slotIndex];
        if (!slot) return;

        clearSlotPending(slotIndex);
        poolAssignments[slotIndex] = sourceIndex;
        slotUpdateTokens[slotIndex] = (slotUpdateTokens[slotIndex] || 0) + 1;

        if (isValidSourceIndex(sourceIndex)) {
            applyTrackDataToSlot(slot, sourceTracks[sourceIndex], sourceIndex, slotIndex);
            slot.classList.remove('is-content-hidden');
        } else {
            applyEmptySlot(slot, slotIndex);
            slot.classList.remove('is-content-hidden');
        }
        // 首屏同步渲染不做淡入，直接完整显示
    }

    const hasPendingSlotRenders = () => slotPendingSourceIndex.some((idx) => idx !== null);
    const hasDirtySlots = () => slotDirty.some(Boolean);

    function processOneSlotRender(slotIndex) {
        const sourceIndex = slotPendingSourceIndex[slotIndex];
        if (sourceIndex === null || sourceIndex === undefined) return;
        const token = slotPendingToken[slotIndex] || 0;
        if (token <= 0) return;

        const slot = trackPool[slotIndex];
        if (!slot) return;

        // 只按“应该渲染的文章 index”判定是否需要渲染。
        const expectedIndex = poolAssignments[slotIndex];
        const renderedIndex = slotRenderedSourceIndex[slotIndex] ?? -1;
        const isEmptyCard = Boolean(slotIsEmptyCard[slotIndex]);
        const isDirty = Boolean(slotDirty[slotIndex]);

        // 若 pending 已过期（不是当前应该渲染的 index），直接丢弃，等待新任务。
        if (sourceIndex !== expectedIndex) {
            slot.classList.remove('is-content-hidden');
            clearSlotPending(slotIndex);
            return;
        }

        // 仅保留该 slot 最新一次 async 请求结果
        if (token !== slotUpdateTokens[slotIndex]) {
            slot.classList.remove('is-content-hidden');
            clearSlotPending(slotIndex);
            return;
        }

        if (!isDirty) {
            slot.classList.remove('is-content-hidden');
            clearSlotPending(slotIndex);
            return;
        }

        // 已经是正确 index 且不是空卡，直接跳过，不重复渲染。
        if (renderedIndex === expectedIndex && !isEmptyCard) {
            const nextSignature = sourceSignatures[sourceIndex] || '';
            const currentSignature = slotRenderedSignature[slotIndex] || '';
            if (nextSignature === currentSignature) {
                slotDirty[slotIndex] = false;
                slot.classList.remove('is-content-hidden');
                clearSlotPending(slotIndex);
                return;
            }
        }

        if (isValidSourceIndex(sourceIndex)) {
            applyTrackDataToSlot(slot, sourceTracks[sourceIndex], sourceIndex, slotIndex);
            // Synchronous reveal guarantees convergence (no stale rAF reveal loss).
            slot.classList.remove('is-content-hidden');
        } else {
            applyEmptySlot(slot, slotIndex);
            slot.classList.remove('is-content-hidden');
        }
        clearSlotPending(slotIndex);
    }

    function processSlotRenderQueue(timestamp) {
        if (!trackPool.length || !getTrackCount()) return;

        // 当前内容淡入尚未结束，延后处理下一个 slot，避免抢 wheel 动画帧。
        if (timestamp < slotRenderUnlockAt) return;

        const count = trackPool.length;
        let picked = -1;
        for (let step = 0; step < count; step++) {
            const idx = (slotRenderCursor + step) % count;
            if (slotPendingSourceIndex[idx] !== null && slotPendingSourceIndex[idx] !== undefined) {
                picked = idx;
                break;
            }
        }

        if (picked >= 0) {
            processOneSlotRender(picked);
            slotRenderCursor = (picked + 1) % count;
            slotRenderUnlockAt = timestamp + Math.max(1, CONFIG.asyncRenderInternal);
        }

    }

    // ================================
    // 初始化 track 池
    // ================================
    function initTracks() {
        const rawTracks = Array.from(osuWheel.querySelectorAll('.track'));

        allTracks = sourceTracks = rawTracks.map(captureTrackData);
        sourceSignatures = sourceTracks.map(buildTrackSignature);

        const poolSize = getPoolSize();
        trackPool = [];
        trackVisualStates = new WeakMap();
        poolAssignments = new Array(poolSize).fill(-1);
        slotUpdateTokens = new Array(poolSize).fill(0);
        slotPendingSourceIndex = new Array(poolSize).fill(null);
        slotPendingToken = new Array(poolSize).fill(0);
        slotRenderedSourceIndex = new Array(poolSize).fill(-1);
        slotIsEmptyCard = new Array(poolSize).fill(false);
        slotHeights = new Array(poolSize).fill(0);
        slotDirty = new Array(poolSize).fill(false);
        slotRenderedSignature = new Array(poolSize).fill('');
        poolInitialized = false;
        slotRenderCursor = 0;
        slotRenderUnlockAt = 0;
        currentPoolHeadSource = -getLeadSlotCount();
        cancelSlotRenderQueue();

        osuWheel.innerHTML = '';

        for (let i = 0; i < poolSize; i++) {
            const slot = document.createElement('div');
            slot.className = 'track';
            slot.dataset.slotIndex = String(i);
            slot.style.position = 'absolute';
            slot.style.right = '0';
            slot.style.top = '0';
            slot.style.transformOrigin = 'right center';
            slot.style.willChange = 'transform, opacity';
            resetTrackVisualState(slot);
            trackPool.push(slot);
            osuWheel.appendChild(slot);
        }
    }

    // ================================
    // track 点击 / 触摸激活
    // ================================
    function isNavigableAnchorTarget(target) {
        if (!(target instanceof Element)) return false;
        const anchor = target.closest('a');
        if (!anchor) return false;
        const href = anchor.getAttribute('href') || '';
        return Boolean(href && href !== '#');
    }

    function initTrackInteraction() {
        trackPool.forEach((track) => {
            let touchMoved = false;
            const activate = (event) => {
                if (event && isNavigableAnchorTarget(event.target)) return;
                const slotIndex = trackPool.indexOf(track);
                const idx = Number(track.dataset.trackIndex || '-1');
                // Prefer cached rendered index if available to avoid dataset parse.
                const cachedIdx = slotIndex >= 0 ? slotRenderedSourceIndex[slotIndex] : -1;
                const resolvedIdx = Number.isInteger(cachedIdx) && cachedIdx >= 0 ? cachedIdx : idx;
                if (isValidSourceIndex(resolvedIdx)) {
                    setForcedActiveIndex(resolvedIdx);
                    setWheelTargetOffset(resolvedIdx);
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

    // ================================
    // 监听 track 高度变化
    // ================================
    function observeTrackHeights() {
        resizeObserver = new ResizeObserver(entries => {
            for (const entry of entries) {
                const h = entry.target.offsetHeight;
                entry.target.dataset.height = h;
                const idx = trackPool.indexOf(entry.target);
                if (idx >= 0) slotHeights[idx] = h;
            }
        });
        trackPool.forEach(track => resizeObserver.observe(track));
    }

    // ================================
    // 获取当前 spacing（响应式）
    // ================================
    function getSpacing() {
        return getComputedStyle(document.documentElement).getPropertyValue('--grid-tier').trim() === 'phone'
            ? CONFIG.mobileSpacing
            : CONFIG.spacing;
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
            if (!isTimelineTouchDragging || !isPortraitMode() || e.touches.length !== 1 || !getTrackCount()) return;
            e.preventDefault();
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
    // 更新轮盘可见条目
    // ================================
    function syncPoolAssignments() {
        if (!trackPool.length) return;

        const base = Math.floor(offset);
        const desiredHead = base - getLeadSlotCount();

        if (!poolInitialized) {
            currentPoolHeadSource = desiredHead;
            for (let i = 0; i < trackPool.length; i++) {
                bindSlotSourceSync(i, currentPoolHeadSource + i);
            }
            poolInitialized = true;
            return;
        }
        if (currentPoolHeadSource === desiredHead) return;

        while (currentPoolHeadSource < desiredHead) {
            // 向前滚动时，复用左侧最底部离场槽位（index 0）到末尾
            const firstTrack = trackPool.shift();
            const firstAssign = poolAssignments.shift();
            const firstToken = slotUpdateTokens.shift();
            const firstPendingSource = slotPendingSourceIndex.shift();
            const firstPendingToken = slotPendingToken.shift();
            const firstRenderedSource = slotRenderedSourceIndex.shift();
            const firstEmptyCard = slotIsEmptyCard.shift();
            const firstHeight = slotHeights.shift();
            const firstDirty = slotDirty.shift();
            const firstRenderedSig = slotRenderedSignature.shift();
            if (!firstTrack || firstAssign === undefined || firstToken === undefined) break;

            trackPool.push(firstTrack);
            poolAssignments.push(firstAssign);
            slotUpdateTokens.push(firstToken);
            slotPendingSourceIndex.push(firstPendingSource);
            slotPendingToken.push(firstPendingToken);
            slotRenderedSourceIndex.push(firstRenderedSource);
            slotIsEmptyCard.push(firstEmptyCard);
            slotHeights.push(firstHeight);
            slotDirty.push(firstDirty);
            slotRenderedSignature.push(firstRenderedSig);
            resetTrackVisualState(firstTrack);

            currentPoolHeadSource += 1;
            const tailIndex = trackPool.length - 1;
            poolAssignments[tailIndex] = currentPoolHeadSource + tailIndex;
            slotUpdateTokens[tailIndex] = (slotUpdateTokens[tailIndex] || 0) + 1;
            slotDirty[tailIndex] = true;
            clearSlotPending(tailIndex);
        }

        while (currentPoolHeadSource > desiredHead) {
            const lastTrack = trackPool.pop();
            const lastAssign = poolAssignments.pop();
            const lastToken = slotUpdateTokens.pop();
            const lastPendingSource = slotPendingSourceIndex.pop();
            const lastPendingToken = slotPendingToken.pop();
            const lastRenderedSource = slotRenderedSourceIndex.pop();
            const lastEmptyCard = slotIsEmptyCard.pop();
            const lastHeight = slotHeights.pop();
            const lastDirty = slotDirty.pop();
            const lastRenderedSig = slotRenderedSignature.pop();
            if (!lastTrack || lastAssign === undefined || lastToken === undefined) break;

            trackPool.unshift(lastTrack);
            poolAssignments.unshift(lastAssign);
            slotUpdateTokens.unshift(lastToken);
            slotPendingSourceIndex.unshift(lastPendingSource);
            slotPendingToken.unshift(lastPendingToken);
            slotRenderedSourceIndex.unshift(lastRenderedSource);
            slotIsEmptyCard.unshift(lastEmptyCard);
            slotHeights.unshift(lastHeight);
            slotDirty.unshift(lastDirty);
            slotRenderedSignature.unshift(lastRenderedSig);
            resetTrackVisualState(lastTrack);

            currentPoolHeadSource -= 1;
            poolAssignments[0] = currentPoolHeadSource;
            slotUpdateTokens[0] = (slotUpdateTokens[0] || 0) + 1;
            slotDirty[0] = true;
            clearSlotPending(0);
        }
    }

    // ================================
    // 渲染函数
    // ================================
    function render(deltaSec = 0) {
        if (!getTrackCount() || !trackPool.length) return;

        const frameNow = performance.now();
        const centerY = cachedWheelCenterY || osuWheel.clientHeight / 2;
        const computedActiveIndex = clampOffset(Math.round(offset));
        const activeIndex = isValidSourceIndex(forcedActiveIndex) ? forcedActiveIndex : computedActiveIndex;
        const shouldSnapSelectionVisual = frameNow < forceSelectionVisualUntil;
        const frac = offset - Math.floor(offset);
        const spacing = getSpacing();
        const expandedHeight = isPortraitMode() ? 42 : 54;
        const radius = CONFIG.radius;
        const spacingPx = Math.sin(spacing * Math.PI / 180) * radius;
        const wheelMoving = isWheelMoving();
        const followFactor = getTransformFollowFactor(deltaSec);
        const visualHighlightIndex = activeIndex;

        if (wheelMoving !== lastWheelMovingState) {
            container?.classList.toggle('is-wheel-moving', wheelMoving);
            lastWheelMovingState = wheelMoving;
        }

        syncPoolAssignments();

        for (let i = 0; i < trackPool.length; i++) {
            const track = trackPool[i];
            const sourceIndex = poolAssignments[i];
            const sourceDiff = sourceIndex - offset;

            const logicalSlot = (i - frac) - getLeadSlotCount();
            const angle = logicalSlot * spacing;
            const rad = angle * Math.PI / 180;
            const trackHeight = slotHeights[i] || 0;

            const x = CONFIG.offsetX + (1 - Math.cos(rad)) * radius * .64;
            const expansion = clamp((sourceDiff - .25) / .75, 0, 1) * expandedHeight;
            const y = centerY - trackHeight / 2 + logicalSlot * spacingPx + expansion;

            const isValidSource = isValidSourceIndex(sourceIndex);
            const isSelected = isValidSource && sourceIndex === activeIndex;
            const isHighlighted = isValidSource && sourceIndex === visualHighlightIndex;
            const scale = isSelected ? 1 : .97;
            const shouldRefreshHere = isSlotInRefreshZone(i);
            // One hidden buffer slot (opposite center) + visibleCount visible slots.
            const isBufferSlot = shouldRefreshHere;
            const isInVisibleRange = logicalSlot >= -halfVisible && logicalSlot <= halfVisible;
            const shouldRender = isValidSource && !isBufferSlot && isInVisibleRange;

            if (shouldRender) {
                const renderedIndex = slotRenderedSourceIndex[i] ?? -1;
                const isEmptyCard = Boolean(slotIsEmptyCard[i]);
                const hasPendingSameSource = slotPendingSourceIndex[i] === sourceIndex;
                const signatureChanged = (slotRenderedSignature[i] || '') !== (sourceSignatures[sourceIndex] || '');
                if (renderedIndex !== sourceIndex || isEmptyCard || signatureChanged) {
                    slotDirty[i] = true;
                }
                if (slotDirty[i]) {
                    track.classList.add('is-content-hidden');
                }
                if (slotDirty[i] && shouldRefreshHere && !hasPendingSameSource) {
                    bindSlotSourceAsync(i, sourceIndex);
                }
                // Keep feeding dirty queue even while wheel is moving.
                if (slotDirty[i] && !hasPendingSameSource) {
                    bindSlotSourceAsync(i, sourceIndex);
                }
            }

            if (isBufferSlot) {
                if (track.style.display !== 'none') track.style.display = 'none';
                track.style.visibility = 'hidden';
                track.style.pointerEvents = 'none';
                continue;
            }

            const nextVisibility = shouldRender ? 'visible' : 'hidden';
            const nextPointerEvents = shouldRender ? 'auto' : 'none';
            const nextDisplay = shouldRender ? '' : 'none';

            let visual = trackVisualStates.get(track);
            if (!visual || track.dataset.visualReset === '1' || !shouldRender || shouldSnapSelectionVisual) {
                visual = { x, y, scale };
                trackVisualStates.set(track, visual);
                delete track.dataset.visualReset;
            } else {
                visual.x += (x - visual.x) * followFactor;
                visual.y += (y - visual.y) * followFactor;
                visual.scale += (scale - visual.scale) * followFactor;
            }

            if (visual.visibility !== nextVisibility) {
                track.style.visibility = nextVisibility;
                visual.visibility = nextVisibility;
            }
            if (visual.pointerEvents !== nextPointerEvents) {
                track.style.pointerEvents = nextPointerEvents;
                visual.pointerEvents = nextPointerEvents;
            }
            if (track.style.display !== nextDisplay) {
                track.style.display = nextDisplay;
            }

            const transformChanged =
                visual.appliedX !== visual.x ||
                visual.appliedY !== visual.y ||
                visual.appliedScale !== visual.scale;
            if (transformChanged) {
                const transformValue = `translate3d(${visual.x}px, ${visual.y}px, 0px) scale(${visual.scale})`;
                track.style.transform = transformValue;
                visual.appliedX = visual.x;
                visual.appliedY = visual.y;
                visual.appliedScale = visual.scale;
            }
            if (visual.isHighlighted !== isHighlighted) {
                track.classList.toggle('active', isHighlighted);
                visual.isHighlighted = isHighlighted;
            }
            const tabIndex = shouldRender && isHighlighted && slotRenderedSourceIndex[i] === sourceIndex ? 0 : -1;
            if (visual.tabIndex !== tabIndex || visual.renderedIndex !== slotRenderedSourceIndex[i]) {
                const link = track.querySelector('a');
                if (link) link.tabIndex = tabIndex;
                visual.tabIndex = tabIndex;
                visual.renderedIndex = slotRenderedSourceIndex[i];
            }

            const nextZIndex = CONFIG.activeZIndex - Math.round(Math.abs(sourceDiff));
            if (visual.zIndex !== nextZIndex) {
                track.style.zIndex = String(nextZIndex);
                visual.zIndex = nextZIndex;
            }
            const opacity = .84 + .16 * getTrackOpacity(logicalSlot);
            if (visual.opacity !== opacity) {
                track.style.opacity = String(opacity);
                visual.opacity = opacity;
            }

            // 兜底：只要可见且真实内容已写入，不允许残留 hidden
            if (shouldRender && !slotIsEmptyCard[i] && !slotDirty[i] && slotPendingSourceIndex[i] === null) {
                track.classList.remove('is-content-hidden');
            }
        }

        const nowMs = frameNow;
        if (isValidSourceIndex(forcedActiveIndex) && Math.abs(offset - targetOffset) <= CONFIG.gapThreshold) {
            setForcedActiveIndex(-1);
        }
        processSlotRenderQueue(nowMs);
        if (!hasPendingSlotRenders() && hasDirtySlots()) {
            for (let i = 0; i < trackPool.length; i++) {
                const sourceIndex = poolAssignments[i];
                if (!isValidSourceIndex(sourceIndex) || !slotDirty[i]) continue;
                bindSlotSourceAsync(i, sourceIndex);
                break;
            }
        }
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
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const deltaOffset = (e.deltaY / CONFIG.scrollUnit) * CONFIG.scrollDirection;
        const nextOffset = clampOffset(targetOffset + deltaOffset);
        if (!setWheelTargetOffset(nextOffset, { markInput: true })) return;
        e.preventDefault();
        e.stopPropagation();
        setForcedActiveIndex(-1);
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
                    heroSummary.querySelector('a')?.click();
                    e.preventDefault();
                }
                return;
            default: return;
        }
        e.preventDefault();
        clearSnapTimer();
        resetWheelStopState();
        setForcedActiveIndex(-1);
        setWheelTargetOffset(clampOffset(next));
    }

    // ================================
    // 触屏拖动事件
    // ================================
    function handleTouchStart(e) {
        if (e.touches.length !== 1) return;
        e.stopPropagation();
        setForcedActiveIndex(-1);

        isTouchDragging = true;
        startY = e.touches[0].clientY;
        startOffset = targetOffset;
        clearSnapTimer();
        resetWheelStopState();
    }

    function handleTouchMove(e) {
        if (e.touches.length !== 1) return;
        e.preventDefault();
        e.stopPropagation();
        if (!isTouchDragging) return;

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

            if (delta > 0) {
                offset += (targetOffset - offset) * (1 - offsetDecay ** (delta * 60));
                if (Math.abs(targetOffset - offset) <= CONFIG.settleThreshold) {
                    offset = targetOffset;
                }
                maybeSnapOnPhysicalStop(delta);
            }

            render(delta);
        }
        animationFrameId = requestAnimationFrame(animate);
    }

    // ================================
    // 主初始化函数
    // ================================
    function initOsuWheel() {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        cancelSlotRenderQueue();
        slotRenderUnlockAt = 0;
        slotRenderCursor = 0;
        resetWheelRuntimeState();
        container = document.querySelector('.osu-container');
        osuWheel = document.querySelector('.osu-wheel');
        heroCovers = document.querySelectorAll('.wheel-hero-cover');
        heroSummary = container?.querySelector('.wheel-post-summary');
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
                    setForcedActiveIndex(-1);
                    const nextOffset = clampOffset(sliderToOffset(timelineSlider.value));
                    setWheelTargetOffset(nextOffset, { markInput: true });
                });

                timelineSlider.addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    isSliderDragging = true;
                    setForcedActiveIndex(-1);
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
        observeTrackHeights();
        syncPoolAssignments();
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
