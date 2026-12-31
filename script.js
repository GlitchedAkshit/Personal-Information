(() => {
  'use strict';

  // Same order as the project list in the hero.
  const PROJECTS = [
    { id: 'parzival', ground: '#04303d', alt: 'A glossy cyan sphere with sound ripples spreading across it' },
    { id: 'identity-screening', ground: '#3d2200', alt: 'A head and shoulders in profile, cut into thin amber slices' },
    { id: 'tracemind', ground: '#160705', alt: 'A ring of twisted coral strands with one strand picked out in white' },
    { id: 'securedocs', ground: '#081d57', alt: 'A fanned stack of blue pages with lines blacked out' },
    { id: 'vision-assistant', ground: '#00331a', alt: 'An open green hand with its joints mapped in white' },
    { id: 'aether', ground: '#10161b', alt: 'A white sphere pulled apart into nested shells around an amber core' }
  ];
  const COUNT = PROJECTS.length;
  const HOME = 2; // TraceMind is shown first

  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.liquid');
  const shots = [...hero.querySelectorAll('.shot')];
  const rows = [...hero.querySelectorAll('.picker a')];
  const bar = hero.querySelector('.bar');
  const mark = hero.querySelector('.mark');
  const guides = hero.querySelector('.guides');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const src = (i) => `assets/${PROJECTS[i].id}.webp`;
  const around = (i) => [(i + COUNT - 1) % COUNT, i, (i + 1) % COUNT];

  let active = HOME;
  let liquid = null;

  /* ---------- entrance order ---------- */
  [...mark.children].forEach((el, i) => el.style.setProperty('--i', i));
  hero.querySelectorAll('.menu li, .tagline, .links li, .picker, .cta a, .cta p, .place, .sign')
    .forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--i', i); });

  /* ---------- project picker: bar, colour and artwork ---------- */
  function moveBar() {
    const row = rows[active].parentElement;
    bar.style.transform = `translate(${row.offsetLeft}px, ${row.offsetTop}px)`;
  }

  function show(i) {
    if (i === active) return;
    active = i;
    hero.dataset.project = PROJECTS[i].id;
    themeColor.content = PROJECTS[i].ground;
    moveBar();
    around(i).forEach((p, k) => { shots[k].src = src(p); shots[k].alt = PROJECTS[p].alt; });
    if (liquid) liquid.change(around(i));
  }

  const picker = hero.querySelector('.picker');
  let byKeyboard = false;
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(i); });
    row.addEventListener('focus', () => { byKeyboard = row.matches(':focus-visible'); if (byKeyboard) show(i); });
    row.addEventListener('click', () => show(i));
  });
  picker.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') show(HOME); });
  picker.addEventListener('focusout', (e) => { if (byKeyboard && !picker.contains(e.relatedTarget)) show(HOME); });

  /* ---------- guide lines sit on the wordmark's baseline and x-height ---------- */
  const probe = document.createElement('i');
  probe.style.cssText = 'display:inline-block;width:0;height:0';
  const pen = document.createElement('canvas').getContext('2d');

  function placeGuides() {
    const upright = mark.querySelector('.up');
    upright.append(probe);
    // the letters may still be rising into place, so take their offset back out
    const rise = new DOMMatrixReadOnly(getComputedStyle(upright).transform).m42;
    const baseline = probe.getBoundingClientRect().bottom - rise;
    probe.remove();
    const size = parseFloat(getComputedStyle(mark).fontSize);
    pen.font = `400 ${size}px "Inter Tight", Helvetica, Arial, sans-serif`;
    const xHeight = pen.measureText('x').actualBoundingBoxAscent;
    const box = guides.getBoundingClientRect();
    const toUnits = (y) => (y - box.top) * 1440 / box.width;
    [['.h-base', baseline], ['.h-x', baseline - xHeight]].forEach(([name, y]) => {
      const line = guides.querySelector(name);
      line.setAttribute('y1', toUnits(y));
      line.setAttribute('y2', toUnits(y));
    });
  }

  /* ---------- the liquid ---------- */
  const FIELD_VS = `#version 300 es
    in vec2 corner; in vec4 disc; in float turn; uniform vec2 size; out vec2 q; flat out float power;
    void main() {
      q = corner * 1.16;
      float s = sin(turn), c = cos(turn);
      vec2 at = disc.xy + mat2(c, s, -s, c) * q * disc.z * .5;
      gl_Position = vec4(at.x / size.x * 2. - 1., 1. - at.y / size.y * 2., 0., 1.);
      power = disc.w;
    }`;
  const FIELD_FS = `#version 300 es
    precision highp float;
    in vec2 q; flat in float power; out vec4 o;
    void main() {
      float a = atan(q.y, q.x);
      float r = length(q) * (1. + .07 * sin(3. * a) + .05 * sin(5. * a + 1.7));
      float v = (1. - smoothstep(.5, 1., r)) * mix(.45, 1., smoothstep(0., .55, r));
      o = vec4(v * power, 0., 0., 1.);
    }`;
  const SCENE_VS = `#version 300 es
    in vec2 corner; void main() { gl_Position = vec4(corner, 0., 1.); }`;
  const SCENE_FS = `#version 300 es
    precision highp float; precision highp sampler2DArray;
    uniform sampler2D field; uniform sampler2DArray art;
    uniform vec2 res; uniform float dpr, reach; uniform vec4 rect[3]; uniform float weight[${3 * COUNT}];
    out vec4 o;
    void main() {
      float v = texture(field, gl_FragCoord.xy / res).r;
      vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr;
      p += vec2(sin(6.2831853 * v), cos(6.2831853 * v)) * v * reach;
      vec2 dx = dFdx(p), dy = dFdy(p), w = max(sqrt(dx * dx + dy * dy), 1e-4);
      vec4 sum = vec4(0.);
      for (int k = 0; k < 3; k++) {
        vec4 b = rect[k];
        vec2 near = clamp((p - b.xy) / w + .5, 0., 1.), far = clamp((b.xy + b.zw - p) / w + .5, 0., 1.);
        float inside = near.x * near.y * far.x * far.y;
        if (inside <= 0.) continue;
        vec2 fit = vec2(1050., 1406.) * max(b.z / 1050., b.w / 1406.);
        vec2 uv = clamp((p - b.xy - .5 * b.zw) / fit + .5, 0., 1.);
        vec3 c = vec3(0.);
        for (int j = 0; j < ${COUNT}; j++) {
          float m = weight[k * ${COUNT} + j];
          if (m > .001) c += m * textureGrad(art, vec3(uv, float(j)), dx / fit, dy / fit).rgb;
        }
        sum += vec4(c, 1.) * inside;
      }
      o = min(sum, 1.);
    }`;

  function createLiquid(images) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;

    const program = (vs, fs, attributes) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, code]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        gl.attachShader(p, s);
      });
      attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return { p, at: (name) => gl.getUniformLocation(p, name) };
    };
    const field = program(FIELD_VS, FIELD_FS, ['corner', 'disc', 'turn']);
    const scene = program(SCENE_VS, SCENE_FS, ['corner']);
    const uSize = field.at('size');
    const u = Object.fromEntries(['field', 'art', 'res', 'dpr', 'reach', 'rect', 'weight'].map((n) => [n, scene.at(n)]));

    // artwork: one layer per project, with mipmaps
    const art = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, art);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, 1050, 1406, COUNT);
    images.forEach((img, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 1050, 1406, 1, gl.RGBA, gl.UNSIGNED_BYTE, img));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // ripple field: half-float, half the CSS size
    const map = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, map);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
    const target = gl.createFramebuffer();

    const MAX = 160;
    const quad = gl.createBuffer();
    const discs = gl.createBuffer();
    const data = new Float32Array(MAX * 5);
    const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const fieldVao = gl.createVertexArray();
    gl.bindVertexArray(fieldVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, discs);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(2, 1);
    const sceneVao = gl.createVertexArray();
    gl.bindVertexArray(sceneVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let W = 1, H = 1, dpr = 1, fw = 1, fh = 1, scale = 1;
    let rects = [];
    let ripples = [];
    let sweeps = [];
    let turns = 0;
    let last = 0;
    let request = 0;
    let alive = true;
    const weight = new Float32Array(3 * COUNT);
    const goal = new Float32Array(3 * COUNT);
    around(active).forEach((p, k) => { weight[k * COUNT + p] = goal[k * COUNT + p] = 1; });

    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    function measure() {
      const h = hero.getBoundingClientRect();
      W = h.width;
      H = h.height;
      rects = shots.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
      });
      scale = Math.min(1.8, Math.max(.45, rects[0].h / 500));
      dpr = Math.min(devicePixelRatio || 1, 2, 3000 / W);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      fw = Math.max(1, Math.round(W / 2));
      fh = Math.max(1, Math.round(H / 2));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, fw, fh, 0, gl.RED, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      draw(performance.now());
    }

    function draw(now) {
      ripples.forEach((d, i) => {
        const t = Math.max(0, (now - d.born) / 1000);
        const size = (600 - 410 * Math.exp(-t / .9)) * scale;
        const power = .5 * Math.exp(-t / .33) * (1 - smooth(2, 2.6, t));
        data.set([d.x, d.y, size, power, d.turn + .5 * t], i * 5);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, fw, fh);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (ripples.length) {
        gl.useProgram(field.p);
        gl.uniform2f(uSize, W, H);
        gl.bindVertexArray(fieldVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, discs);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, ripples.length * 5);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ripples.length);
        gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(scene.p);
      gl.uniform1i(u.field, 0);
      gl.uniform1i(u.art, 1);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.reach, 150 * scale);
      gl.uniform4fv(u.rect, rects.flatMap((r) => [r.x, r.y, r.w, r.h]));
      gl.uniform1fv(u.weight, weight);
      gl.bindVertexArray(sceneVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function wake() {
      if (alive && !request) { last = performance.now(); request = requestAnimationFrame(frame); }
    }

    function drop(x, y) {
      ripples.push({ x, y, born: performance.now(), turn: turns });
      turns += 2.4;
      if (ripples.length > MAX) ripples.shift();
      wake();
    }

    function frame() {
      request = 0;
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ripples = ripples.filter((d) => now - d.born < 2600);
      sweeps = sweeps.filter((s) => {
        const t = (now - s.start) / s.length;
        if (t < 0) return true;
        if (now - s.last >= 15) { s.last = now; drop(...s.path(Math.min(1, t))); }
        return t < 1;
      });
      // artwork cross-fades towards the chosen project
      let changing = false;
      const ease = 1 - Math.exp(-dt / .15);
      for (let i = 0; i < weight.length; i++) {
        const gap = goal[i] - weight[i];
        if (Math.abs(gap) < .002) weight[i] = goal[i];
        else { weight[i] += gap * ease; changing = true; }
      }
      draw(now);
      if ((ripples.length || sweeps.length || changing) && !request) request = requestAnimationFrame(frame);
    }

    // a smooth curve through the three artwork centres, starting and ending just outside
    function sweep(length, delay = 0) {
      const path = (t) => {
        const c = rects.map((r) => [r.x + r.w / 2, r.y + r.h / 2]);
        const s = -.16 + 1.32 * t;
        const l = [2 * (s - .5) * (s - 1), -4 * s * (s - 1), 2 * s * (s - .5)];
        const inRow = Math.abs(c[0][1] - c[1][1]) < 2;
        const x = c.reduce((n, p, i) => n + p[0] * l[i], 0);
        const y = c.reduce((n, p, i) => n + p[1] * l[i], 0);
        return [x, y + (inRow ? Math.sin(6.8 * t) * .22 * rects[0].h : 0)];
      };
      sweeps.push({ start: performance.now() + delay, length, last: 0, path });
      wake();
    }

    let px = NaN, py = NaN, moved = 0;
    function pointer(clientX, clientY) {
      const now = performance.now();
      const h = hero.getBoundingClientRect();
      const x = clientX - h.left, y = clientY - h.top;
      if (y > H + 300 * scale || now - moved < 15 || Math.hypot(x - px, y - py) <= 1) return;
      px = x; py = y; moved = now;
      drop(x, y);
    }
    const stop = new AbortController();
    const listen = { passive: true, signal: stop.signal };
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') pointer(e.clientX, e.clientY); }, listen);
    const touch = (e) => pointer(e.touches[0].clientX, e.touches[0].clientY);
    addEventListener('touchstart', touch, listen);
    addEventListener('touchmove', touch, listen);

    function end() {
      alive = false;
      cancelAnimationFrame(request);
      stop.abort();
      hero.classList.remove('gl');
      liquid = null;
    }
    canvas.addEventListener('webglcontextlost', end, listen);

    measure();
    return {
      measure, sweep, end,
      change(next) {
        goal.fill(0);
        next.forEach((p, k) => { goal[k * COUNT + p] = 1; });
        sweep(620);
      }
    };
  }

  /* ---------- load ---------- */
  const decode = (i) => { const img = new Image(); img.src = src(i); return img.decode().then(() => img); };
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const begin = () => { placeGuides(); moveBar(); hero.classList.add('go'); };

  // Font files load without blocking the page. Nothing waits for them longer than 4 s.
  const sheets = [...document.querySelectorAll('link[data-font]')].map((link) =>
    link.media === 'all' ? null : new Promise((done) => { link.addEventListener('load', done); link.addEventListener('error', done); }));
  const fonts = Promise.race([
    Promise.all(sheets).then(() => Promise.all(['400 20px "Inter Tight"', 'italic 400 20px "Inter Tight"', '400 20px "Playfair Display"', '400 20px Archivo']
      .map((f) => document.fonts.load(f, 'akshit')))).catch(() => {}),
    wait(4000)
  ]);
  document.fonts.addEventListener('loadingdone', placeGuides);
  const images = Promise.all(PROJECTS.map((_, i) => decode(i)));

  Promise.race([Promise.all([fonts, images.catch(() => {})]), wait(4000)]).then(begin);
  fonts.then(placeGuides);

  Promise.all([images, fonts]).then(([pictures]) => {
    if (reduced.matches) return;
    try { liquid = createLiquid(pictures); } catch (error) { console.warn('Liquid effect is off:', error.message); }
    if (!liquid) return;
    hero.classList.add('gl');
    liquid.sweep(1300, 900);
  }).catch(() => {});

  reduced.addEventListener('change', () => { if (reduced.matches && liquid) liquid.end(); });

  new ResizeObserver(() => {
    placeGuides();
    moveBar();
    if (liquid) liquid.measure();
  }).observe(hero);

  /* ---------- contact form: opens the visitor's own email app ---------- */
  const form = document.getElementById('contactForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { name, email, message } = Object.fromEntries(new FormData(form));
    const subject = encodeURIComponent(`Portfolio message from ${name}`);
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
    location.href = `mailto:akshitgautam062@gmail.com?subject=${subject}&body=${body}`;
    document.getElementById('formStatus').textContent =
      'Your email app should open with this message ready to send. If it does not, write to akshitgautam062@gmail.com.';
  });
})();
