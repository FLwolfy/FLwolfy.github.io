const cardWidth = 2.1;
const cardHeight = 1.32;
const pitch = cardWidth + .03;
const slices = 28;
const rows = 3;
const coverInset = { side: .014, top: .134, bottom: .862 };

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const lerp = (a, b, t) => a.map((n, i) => mix(n, b[i], t));
const delta = (a, b) => a.map((n, i) => n - b[i]);
const length = v => Math.hypot(...v);
const unit = v => {
    const magnitude = length(v);
    return v.map(n => n / magnitude);
};

const controls = Array.from({ length: 161 }, (_, i) => {
    const t = i / 160;
    const ph = mix(-1.5, 2 * Math.PI + 1.35, t);
    const cs = Math.cos(ph), u = 2 * t - 1;
    const depth = cs > 0 ? 7.6 + 16.4 * cs ** .9 : 7.6 + 2.2 * cs;
    const edge = .84 + .5 * clamp((.14 - t) / .14, 0, 1) + .8 * clamp((t - .84) / .16, 0, 1);
    return [edge * Math.sin(ph) * depth * .561, .5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * .63, -depth];
});

function spline(t) {
    const f = clamp(t, 0, 1) * 160, i = Math.min(159, Math.floor(f));
    const p1 = controls[i], p2 = controls[i + 1];
    const p0 = controls[i - 1] ?? lerp(p2, p1, 2);
    const p3 = controls[i + 2] ?? lerp(p1, p2, 2);
    const t1 = Math.sqrt(length(delta(p1, p0)));
    const t2 = t1 + Math.sqrt(length(delta(p2, p1)));
    const t3 = t2 + Math.sqrt(length(delta(p3, p2)));
    const k = mix(t1, t2, f - i);
    const a = lerp(p0, p1, k / t1);
    const b = lerp(p1, p2, (k - t1) / (t2 - t1));
    const c = lerp(p2, p3, (k - t2) / (t3 - t2));
    return lerp(lerp(a, b, k / t2), lerp(b, c, (k - t1) / (t3 - t1)), (k - t1) / (t2 - t1));
}

const divisions = 1500, samples = 1200;
const arc = [0];
for (let i = 1, prev = spline(0); i <= divisions; i++) {
    const point = spline(i / divisions);
    arc.push(arc.at(-1) + length(delta(point, prev)));
    prev = point;
}
const railLength = arc.at(-1);
const rail = Array.from({ length: samples + 1 }, (_, i) => {
    const s = i / samples * railLength;
    let lo = 0, hi = divisions;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arc[mid] > s) hi = mid;
        else lo = mid;
    }
    const t = (lo + (s - arc[lo]) / (arc[hi] - arc[lo])) / divisions;
    return { point: spline(t), tangent: unit(delta(spline(t + .0001), spline(t - .0001))) };
});

export function projectRail(s, across, width, height) {
    const f = clamp(s / railLength, 0, 1) * samples;
    const i = Math.min(samples - 1, Math.floor(f));
    const { point, tangent } = rail[i], next = rail[i + 1];
    const p = lerp(point, next.point, f - i);
    const [tx, ty, tz] = unit(lerp(tangent, next.tangent, f - i));
    const up = unit([-tx * ty, 1 - ty * ty, -tz * ty]);
    const w = -(p[2] + up[2] * across);
    const focal = width / height < 16 / 9 ? width / 1.122 : height / (2 * Math.tan(35 * Math.PI / 360));
    return { x: width / 2 + focal * (p[0] + up[0] * across) / w,
        y: height / 2 - focal * (p[1] + up[1] * across) / w, w };
}

const near = { left: 51.51, right: 42.52, first: 50.704 - pitch / 2 };
export const visibleFilmFrames = Math.ceil((near.left - near.right) / pitch) + 1;
const reference = { width: 1512, height: 660 };
const tilt = 7.77 * Math.PI / 180;
const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);

function projectCover(s, v) {
    return projectRail(s, cardHeight * (.5 - v), reference.width, reference.height);
}

function rotateCover({ x, y, w }) {
    return { x: x * cosTilt + y * sinTilt, y: y * cosTilt - x * sinTilt, w };
}

const coverRims = [0, 1].map(v => Array.from({ length: 257 }, (_, i) => {
    const s = mix(near.left, near.right, i / 256);
    return projectCover(s, v);
}));
const rotatedRims = coverRims.map(rim => rim.map(rotateCover));
const rimXs = rotatedRims.map(rim => rim.map(({ x }) => x));
const leftEdge = Math.max(...rimXs.map(xs => Math.min(...xs))) + 2;
const rightEdge = Math.min(...rimXs.map(xs => Math.max(...xs))) - 2;
const coverWidth = rightEdge - leftEdge;
const coverCenter = (leftEdge + rightEdge) / 2;
const rimYs = rotatedRims.flat().map(({ y }) => y);
const coverTop = Math.min(...rimYs);
export const filmHeightPerWidth = (Math.max(...rimYs) - coverTop) / coverWidth;

export function projectFilm(s, v, width) {
    const { x, y, w } = rotateCover(projectCover(s, v));
    const scale = width / coverWidth;
    return {
        x: width / 2 + (x - coverCenter) * scale,
        y: (y - coverTop) * scale,
        w,
    };
}

const modulo = (n, count) => ((n % count) + count) % count;

let centerLeft = near.right, centerRight = near.left;
for (let i = 0; i < 24; i++) {
    const s = (centerLeft + centerRight) / 2;
    if (projectFilm(s, .5, 1).x > .5) centerLeft = s;
    else centerRight = s;
}
const firstCardCenter = near.first + (pitch - cardWidth) / 2;
const centerOffset = (firstCardCenter - (centerLeft + centerRight) / 2) / pitch;

export function centeredFilmSlot(position) {
    const left = Math.floor(position + centerOffset);
    const distance = slot => Math.abs(projectFilm(firstCardCenter - (slot - position) * pitch, .5, 1).x - .5);
    return distance(left) <= distance(left + 1) ? left : left + 1;
}

export function centeredFilmPosition(slot) {
    return slot - centerOffset;
}

export function filmWindow(position, count) {
    const from = Math.floor(position + (near.first - near.left) / pitch + .5);
    const to = Math.ceil(position + (near.first - near.right) / pitch + .5);
    return Array.from({ length: to - from }, (_, i) => {
        const index = from + i;
        const left = near.first - (index - position - .5) * pitch;
        return { index: modulo(index, count), left,
            from: Math.min(near.left, left), to: Math.max(near.right, left - cardWidth) };
    }).filter(({ from, to }) => from > to);
}

const centeredCard = filmWindow(centeredFilmPosition(0), visibleFilmFrames).find(({ index }) => index === 0);
const showcaseLeft = projectFilm(centeredCard.left, 0, 1).x;
const showcaseRight = projectFilm(centeredCard.to, 1, 1).x;
const showcaseSpan = showcaseRight - showcaseLeft;

export function projectFilmShowcase(s, v, width, height) {
    const { x, y, w } = projectFilm(s, v, 1);
    return { x: (x - showcaseLeft) / showcaseSpan * width, y: y / filmHeightPerWidth * height, w };
}

const vertex = `
    attribute vec3 point;
    attribute vec3 uvShade;
    varying vec2 uv;
    varying float fade;
    void main() {
        gl_Position = vec4(point.x, point.y, 0., point.z);
        uv = uvShade.xy;
        fade = uvShade.z;
    }
`;

const fragment = `
    #extension GL_OES_standard_derivatives : enable
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D cover;
    uniform vec2 crop;
    uniform float lit;
    uniform vec3 glowStroke;
    uniform vec3 glowBlur;
    uniform vec3 glowWidths;
    uniform float pixelRatio;
    varying vec2 uv;
    varying float fade;
    float roundedBox(vec2 point, vec2 halfSize, float radius) {
        vec2 q = abs(point) - halfSize + radius;
        return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
    }
    float inside(float distance, float filterWidth) {
        float halfWidth = max(filterWidth * .5, .00001);
        return 1. - smoothstep(-halfWidth, halfWidth, distance);
    }
    void main() {
        float frameEdge = roundedBox(uv - .5, vec2(.5), .027);
        float alpha = inside(frameEdge, fwidth(frameEdge));
        vec2 low = vec2(${coverInset.side}, ${coverInset.top});
        vec2 high = vec2(${1 - coverInset.side}, ${coverInset.bottom});
        float photoEdge = roundedBox(uv - (low + high) * .5, (high - low) * .5, .024);
        float photo = 1. - smoothstep(-.002, .002, photoEdge);
        vec2 imageUV = (uv - low) / (high - low);
        vec3 image = texture2D(cover, .5 + (imageUV - .5) * crop).rgb;
        vec2 perforation = vec2((fract(uv.x * 8.) - .5) / 8., uv.y - (uv.y < .5 ? .065 : .916));
        float cutout = roundedBox(perforation, vec2(.022, .031), .009);
        float cutoutWidth = fwidth(cutout);
        float lip = inside(cutout + .0005 - cutoutWidth * pixelRatio, cutoutWidth);
        float bandEdge = min(uv.y, 1. - uv.y);
        float bandWidth = fwidth(bandEdge);
        float edge = inside(bandEdge - bandWidth * pixelRatio, bandWidth);
        vec3 stock = vec3(.075, .067, .073) + lip * .07 + edge * .045;
        float shade = 1. - .32 * smoothstep(.25, 1., fade);
        vec2 gradient = vec2(dFdx(photoEdge), dFdy(photoEdge));
        float inward = -photoEdge / (max(length(gradient), .00001) * pixelRatio);
        float stroke = 1. - smoothstep(glowWidths.x - .5, glowWidths.x + .5, inward);
        float blurSigma = max(0., inward) / (glowWidths.y * .5);
        float blur = .5 * exp(-blurSigma * (.8 + .42 * blurSigma));
        float focus = (1. - smoothstep(.5, 1., abs(inward - glowWidths.z + .5))) * max(0., lit - 1.);
        vec3 exposed = mix(image * shade, glowBlur, blur * min(1., lit));
        exposed = mix(exposed, glowStroke, min(1., lit) * stroke + (1. - stroke) * focus);
        gl_FragColor = vec4(mix(stock * shade, exposed, photo), alpha * (1. - inside(cutout + .0005, cutoutWidth)));
    }
`;

function program(gl) {
    const shader = (kind, source) => {
        const compiled = gl.createShader(kind);
        gl.shaderSource(compiled, source);
        gl.compileShader(compiled);
        if (!gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(compiled));
        }
        return compiled;
    };
    const linked = gl.createProgram();
    for (const part of [shader(gl.VERTEX_SHADER, vertex), shader(gl.FRAGMENT_SHADER, fragment)]) {
        gl.attachShader(linked, part);
        gl.deleteShader(part);
    }
    gl.linkProgram(linked);
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(linked));
    return linked;
}

function filmTexture(gl) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
}

function hitArea(cover, top, bottom, offset, width) {
    const points = [...top, ...bottom];
    const left = Math.max(0, Math.min(...points.map(point => point.x)));
    const right = Math.min(width, Math.max(...points.map(point => point.x)));
    const ceiling = Math.min(...top.map(point => point.y));
    const floor = Math.max(...bottom.map(point => point.y));
    const polygon = [...top, ...bottom.slice().reverse()].map(({ x, y }) =>
        `${(x - left).toFixed(2)}px ${(y - ceiling).toFixed(2)}px`).join(',');
    cover.style.setProperty('--film-hit-x', `${offset + left}px`);
    cover.style.setProperty('--film-hit-y', `${ceiling}px`);
    cover.style.setProperty('--film-hit-w', `${Math.max(0, right - left)}px`);
    cover.style.setProperty('--film-hit-h', `${floor - ceiling}px`);
    cover.style.setProperty('--film-hit-path', `polygon(${polygon})`);
}

export function filmPixelRatio(width, height, displayRatio, [maxWidth, maxHeight]) {
    return Math.min(displayRatio, 3, maxWidth / width, maxHeight / height);
}

export function createFilmScene(canvas, gl, frames, invalidate, showcase) {
    const project = showcase ? projectFilmShowcase : projectFilm;
    const surface = program(gl);
    gl.useProgram(surface);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = 6 * Float32Array.BYTES_PER_ELEMENT;
    for (const [name, offset] of [['point', 0], ['uvShade', stride / 2]]) {
        const attribute = gl.getAttribLocation(surface, name);
        gl.enableVertexAttribArray(attribute);
        gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, stride, offset);
    }
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const crop = gl.getUniformLocation(surface, 'crop');
    const lit = gl.getUniformLocation(surface, 'lit');
    const glowStroke = gl.getUniformLocation(surface, 'glowStroke');
    const glowBlur = gl.getUniformLocation(surface, 'glowBlur');
    const glowWidths = gl.getUniformLocation(surface, 'glowWidths');
    const pixelRatio = gl.getUniformLocation(surface, 'pixelRatio');
    const renderbufferLimit = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
    const bufferLimits = Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS), limit => Math.min(limit, renderbufferLimit));
    const sampler = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const setColor = (uniform, value) => {
        sampler.clearRect(0, 0, 1, 1);
        sampler.fillStyle = value;
        sampler.fillRect(0, 0, 1, 1);
        const [r, g, b] = sampler.getImageData(0, 0, 1, 1).data;
        gl.uniform3f(uniform, r / 255, g / 255, b / 255);
    };
    const vertexCount = (slices + 1) * (rows + 1);
    const mesh = new Float32Array(vertexCount * 6);
    const indices = new Uint16Array(slices * rows * 6);
    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < slices; j++) {
            const a = i * (slices + 1) + j, b = a + slices + 1;
            indices.set([a, b, a + 1, a + 1, b, b + 1], (i * slices + j) * 6);
        }
    }
    const elements = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    const textures = new Map();
    function cardFor(frame) {
        const cover = frame.firstElementChild;
        const img = cover.querySelector('img');
        const src = img?.src;
        if (textures.has(src)) return { frame, cover, image: textures.get(src), highlight: 0 };
        const texture = filmTexture(gl);
        const image = { texture, aspect: 0 };
        textures.set(src, image);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([35, 29, 41, 255]));
        if (img) {
            const upload = () => {
                if (!img.naturalWidth || gl.isContextLost()) return;
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
                image.aspect = img.naturalWidth / img.naturalHeight;
                invalidate();
            };
            if (img.complete) upload();
            else img.addEventListener('load', upload, { once: true });
        }
        return { frame, cover, image, highlight: 0 };
    }
    let cards = frames.map(cardFor);
    let visible = new Set();
    let lastTime;
    function render(position, width, height, selected, now, keyboardFocus) {
        if (gl.isContextLost()) return;
        const ratio = filmPixelRatio(width, height, devicePixelRatio, bufferLimits);
        const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
        }
        gl.viewport(0, 0, pixelWidth, pixelHeight);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const theme = getComputedStyle(canvas);
        setColor(glowStroke, theme.getPropertyValue('--landscape-glow'));
        setColor(glowBlur, theme.getPropertyValue('--color-purple'));
        gl.uniform3f(glowWidths, ...['stroke', 'blur', 'focus-inset'].map(key =>
            parseFloat(theme.getPropertyValue(`--film-glow-${key}`))));
        gl.uniform1f(pixelRatio, ratio);
        if (document.documentElement.getAnimations().some(({ transitionProperty }) =>
            transitionProperty === '--landscape-glow' || transitionProperty === '--color-purple')) invalidate();
        const frameRatio = cardWidth * (1 - 2 * coverInset.side) / (cardHeight * (coverInset.bottom - coverInset.top)) *
            (showcase ? width * filmHeightPerWidth / (height * showcaseSpan) : 1);
        const shown = new Set();
        const elapsed = lastTime === undefined ? 16 : Math.max(0, now - lastTime);
        lastTime = now;
        const showcaseAtRest = showcase && Math.abs(position - centeredFilmPosition(centeredFilmSlot(position))) < .005;
        for (const { index, left, from, to } of filmWindow(position, cards.length)) {
            if (showcaseAtRest && index !== selected) continue;
            const card = cards[index];
            const { frame, cover, image: { texture, aspect } } = card;
            shown.add(cover);
            for (let j = 0; j <= slices; j++) {
                const s = mix(from, to, j / slices);
                const u = (left - s) / cardWidth;
                const fade = Math.abs(2 * (s - near.right) / (near.left - near.right) - 1);
                for (let i = 0; i <= rows; i++) {
                    const v = i / rows;
                    const point = project(s, v, width, height);
                    mesh.set([(2 * point.x / width - 1) * point.w, (1 - 2 * point.y / height) * point.w, point.w, u, v, fade], (i * (slices + 1) + j) * 6);
                }
            }
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.uniform2f(crop, aspect ? Math.min(1, frameRatio / aspect) : 1, aspect ? Math.min(1, aspect / frameRatio) : 1);
            const target = index === selected ? (keyboardFocus ? 2 : 1) : cover.matches('a:focus-visible') ? 1 : 0;
            card.highlight += (target - card.highlight) * (1 - Math.exp(-elapsed / 65));
            if (Math.abs(target - card.highlight) > .01) invalidate();
            else card.highlight = target;
            gl.uniform1f(lit, card.highlight);
            gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
            gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
            const border = v => Array.from({ length: 13 }, (_, j) =>
                project(mix(from, to, j / 12), v, width, height));
            hitArea(cover, border(0), border(1), -frame.offsetLeft, width);
        }
        for (const cover of visible) {
            if (shown.has(cover)) continue;
            cover.style.setProperty('--film-hit-w', '0px');
            cover.style.setProperty('--film-hit-h', '0px');
        }
        for (const card of cards) if (!shown.has(card.cover)) card.highlight = 0;
        visible = shown;
    }
    render.setFrames = next => { cards = next.map(cardFor); };
    return render;
}
