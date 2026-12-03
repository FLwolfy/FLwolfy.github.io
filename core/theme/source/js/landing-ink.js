(() => {
  const vertexSource = `attribute vec2 point;
    void main() { gl_Position = vec4(point, 0., 1.); }`;
  const fragmentSource = `precision mediump float;
    uniform vec2 size, origin;
    uniform vec3 ink;
    uniform float age;

    float grain(vec2 p) {
      return fract(sin(dot(p, vec2(37.17, 17.71))) * 138.41);
    }

    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(mix(grain(i), grain(i + vec2(1., 0.)), f.x),
        mix(grain(i + vec2(0., 1.)), grain(i + vec2(1.)), f.x), f.y);
    }

    float wash(vec2 p) {
      return .57 * noise(p) + .28 * noise(p * 2.1) + .15 * noise(p * 4.4);
    }

    float plume(vec2 p, float phase, float direction) {
      float radius = .018 + .36 * phase;
      p.x = p.x * direction - .42 * radius;
      p.y += radius * .27;
      p /= vec2(radius * 1.6, radius);
      vec2 swirl = vec2(wash(p * 2.5 + vec2(phase * .7, direction)),
        wash(p.yx * 2. + vec2(direction * 3., -phase)));
      p += (swirl - .5) * 1.6;
      float veil = 1. - smoothstep(.12, 1.25, length(p));
      float folds = wash(p * 4.6 + swirl * 3.);
      return veil * (.22 + .78 * smoothstep(.28, .71, folds));
    }

    void main() {
      vec2 p = (gl_FragCoord.xy - origin * size) / min(size.x, size.y);
      float drift = 1. - pow(1. - age, 2.);
      float density = max(plume(p, drift, 1.), plume(p, drift * .83, -1.));
      float fade = smoothstep(0., .12, age) * (1. - smoothstep(.42, 1., age));
      gl_FragColor = vec4(ink, density * fade * .66);
    }`;

  window.playLandingInk = (scene, title) => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches || !scene) return;
    const canvas = document.createElement('canvas');
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = Math.min(1, 540 / Math.max(bounds.width, bounds.height));
    canvas.width = Math.max(1, Math.round(bounds.width * scale));
    canvas.height = Math.max(1, Math.round(bounds.height * scale));
    const gl = canvas.getContext('webgl', {
      alpha: true, premultipliedAlpha: false, antialias: false,
      depth: false, stencil: false, powerPreference: 'low-power'
    });
    if (!gl) return;

    const shaders = [];
    const program = gl.createProgram();
    const vertices = gl.createBuffer();
    let frame;
    const release = gl.getExtension('WEBGL_lose_context');

    function stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener('pagehide', stop);
      motion.removeEventListener('change', stop);
      canvas.removeEventListener('webglcontextlost', stop);
      canvas.remove();
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
      shaders.forEach(shader => gl.deleteShader(shader));
      if (!gl.isContextLost()) release?.loseContext();
    }

    function compile(type, source) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return false;
      gl.attachShader(program, shader);
      return true;
    }

    if (!program || !vertices || !compile(gl.VERTEX_SHADER, vertexSource)
        || !compile(gl.FRAGMENT_SHADER, fragmentSource)) return stop();
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return stop();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);

    const label = title.getBoundingClientRect();
    const tint = getComputedStyle(scene).getPropertyValue('--landscape-glow').trim();
    const hex = tint.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    const rgb = tint.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (!hex && !rgb) return stop();
    const color = (hex || rgb).slice(1).map(channel => parseInt(channel, hex ? 16 : 10) / 255);
    gl.uniform3f(gl.getUniformLocation(program, 'ink'), ...color);
    gl.uniform2f(gl.getUniformLocation(program, 'size'), canvas.width, canvas.height);
    gl.uniform2f(gl.getUniformLocation(program, 'origin'), .5,
      1 - (label.top + label.height * .5 - bounds.top) / bounds.height);
    const age = gl.getUniformLocation(program, 'age');
    canvas.className = 'hero-ink';
    canvas.setAttribute('aria-hidden', 'true');
    scene.appendChild(canvas);
    canvas.addEventListener('webglcontextlost', stop);
    window.addEventListener('pagehide', stop);
    motion.addEventListener('change', stop);

    let start;
    let previous = -Infinity;
    function draw(now) {
      start ??= now;
      const progress = (now - start) / 3400;
      if (progress >= 1) return stop();
      if (now - previous >= 32) {
        gl.uniform1f(age, progress);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        previous = now;
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  };
})();
