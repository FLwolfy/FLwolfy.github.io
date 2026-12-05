const cardWidth = 2.1;
const cardHeight = 1.32;
const pitch = cardWidth + .03;
const slices = 28;
const rows = 3;
const coverInset = { left: .015 / pitch, right: 1 - .015 / pitch, top: .134, bottom: .862 };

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

const near = { left: 51.51, right: 42.52, first: 50.704 + .015 - pitch / 2 };
export const visibleFilmFrames = Math.ceil((near.left - near.right) / pitch) + 1;
const reference = { width: 1512, height: 660, zoom: 1.3306, y: 343.78 };

function projectStock(s, v) {
    const across = cardHeight * (.5 - (v - coverInset.top) / (coverInset.bottom - coverInset.top));
    return projectRail(s, across, reference.width, reference.height);
}

const stockXs = Array.from({ length: 257 }, (_, i) => {
    const s = mix(near.left, near.right, i / 256);
    return [projectStock(s, 0).x, projectStock(s, 1).x];
}).flat();
const stockCenter = (Math.min(...stockXs) + Math.max(...stockXs)) / 2;

export function projectFilm(s, v, width, height) {
    const { x, y, w } = projectStock(s, v);
    const scale = Math.min(width / reference.width, height / 548);
    return {
        x: width / 2 + (x - stockCenter) * reference.zoom * scale,
        y: height / 2 + ((y - reference.height / 2) * reference.zoom + reference.y - reference.height / 2) * scale,
        w,
    };
}

export function filmTitleEdge(width, height) {
    return projectFilm(width < 620 ? 48.5 : 47.8, 0, width, height).y;
}

const modulo = (n, count) => ((n % count) + count) % count;

export function filmWindow(position, count) {
    const from = Math.floor(position + (near.first - near.left) / pitch + .5);
    const to = Math.ceil(position + (near.first - near.right) / pitch + .5);
    return Array.from({ length: to - from }, (_, i) => {
        const index = from + i;
        const left = near.first - (index - position - .5) * pitch;
        return { index: modulo(index, count), left,
            from: Math.min(near.left, left), to: Math.max(near.right, left - pitch) };
    }).filter(({ from, to }) => from > to);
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
    precision mediump float;
    uniform sampler2D cover;
    uniform vec2 crop;
    uniform float lit;
    varying vec2 uv;
    varying float fade;
    float roundedBox(vec2 point, vec2 halfSize, float radius) {
        vec2 q = abs(point) - halfSize + radius;
        return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - radius;
    }
    void main() {
        vec2 low = vec2(${coverInset.left}, ${coverInset.top});
        vec2 high = vec2(${coverInset.right}, ${coverInset.bottom});
        float photo = 1. - smoothstep(-.002, .002, roundedBox(uv - (low + high) * .5, (high - low) * .5, .024));
        vec2 imageUV = (uv - low) / (high - low);
        vec3 image = texture2D(cover, .5 + (imageUV - .5) * crop).rgb;
        vec2 perforation = vec2((fract(uv.x * 8.) - .5) / 8., uv.y - (uv.y < .5 ? .065 : .916));
        float cutout = roundedBox(perforation, vec2(.022, .031), .009);
        float alpha = smoothstep(-.002, .001, cutout);
        float rim = 1. - smoothstep(.002, .008, cutout);
        float edge = 1. - smoothstep(.002, .012, min(uv.y, 1. - uv.y));
        vec3 stock = vec3(.075, .067, .073) + rim * .07 + edge * .045;
        float shade = 1. - .32 * smoothstep(.25, 1., fade);
        gl_FragColor = vec4(mix(stock, image * (1. + lit * .075), photo) * shade, alpha);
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

export function createFilmScene(canvas, gl, frames, invalidate) {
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
    const cards = frames.map(frame => {
        const cover = frame.firstElementChild;
        const img = cover.querySelector('img');
        const texture = filmTexture(gl);
        const card = { frame, cover, texture, aspect: 0 };
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([35, 29, 41, 255]));
        if (img) {
            const upload = () => {
                if (!img.naturalWidth || gl.isContextLost()) return;
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
                card.aspect = img.naturalWidth / img.naturalHeight;
                invalidate();
            };
            if (img.complete) upload();
            else img.addEventListener('load', upload, { once: true });
        }
        return card;
    });
    let visible = new Set();
    return function render(position, width, height) {
        if (gl.isContextLost()) return;
        const ratio = Math.min(devicePixelRatio, 2);
        const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
        if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth;
            canvas.height = pixelHeight;
        }
        gl.viewport(0, 0, pixelWidth, pixelHeight);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const frameRatio = cardWidth / cardHeight;
        const shown = new Set();
        for (const { index, left, from, to } of filmWindow(position, cards.length)) {
            const { frame, cover, texture, aspect } = cards[index];
            shown.add(cover);
            for (let j = 0; j <= slices; j++) {
                const s = mix(from, to, j / slices);
                const u = (left - s) / pitch;
                const fade = Math.abs(2 * (s - near.right) / (near.left - near.right) - 1);
                for (let i = 0; i <= rows; i++) {
                    const v = i / rows;
                    const point = projectFilm(s, v, width, height);
                    mesh.set([(2 * point.x / width - 1) * point.w, (1 - 2 * point.y / height) * point.w, point.w, u, v, fade], (i * (slices + 1) + j) * 6);
                }
            }
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.uniform2f(crop, aspect ? Math.min(1, frameRatio / aspect) : 1, aspect ? Math.min(1, aspect / frameRatio) : 1);
            gl.uniform1f(lit, cover.matches('a:is(:hover, :focus-visible)') ? 1 : 0);
            gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW);
            gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
            const hitFrom = Math.min(from, left - pitch * coverInset.left);
            const hitTo = Math.max(to, left - pitch * coverInset.right);
            if (hitFrom > hitTo) {
                const border = v => Array.from({ length: 13 }, (_, j) =>
                    projectFilm(mix(hitFrom, hitTo, j / 12), v, width, height));
                hitArea(cover, border(coverInset.top), border(coverInset.bottom), -frame.offsetLeft, width);
            } else {
                cover.style.setProperty('--film-hit-w', '0px');
                cover.style.setProperty('--film-hit-h', '0px');
            }
        }
        for (const cover of visible) {
            if (shown.has(cover)) continue;
            cover.style.setProperty('--film-hit-w', '0px');
            cover.style.setProperty('--film-hit-h', '0px');
        }
        visible = shown;
    };
}
