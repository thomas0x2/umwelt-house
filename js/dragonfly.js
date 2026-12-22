// The dragonfly at the end of the page. It rests, and every few seconds beats
// its wings. Pointing at it gives a short buzz, a click or tap a longer one. The drawing is split into legs, wings, body and a mask of
// the body, drawn in that order: the legs lie under the wings.
// Each wing is a mesh that swings around its hinge at the thorax, with the
// motion measured on free-flying dragonflies:
// - stroke angles, a stroke plane 48 to 50 degrees from the body axis, and hind
//   wings a quarter beat ahead: Wakeling & Ellington 1997, J Exp Biol 200:557
// - 17 to 19 beats a second at first, both pairs starting together:
//   Li et al. 2018, Sci Rep 8:1011
// - the wing lies flat on the way down and turns steeply on the way up, more so
//   towards the tip: from the angles in Bode-Oke et al. 2018 (PMC6030641)
// Lengths are in pixels of the drawing (1224 x 1204).
(() => {
  const holder = document.getElementById('dragonfly');
  const canvas = holder.querySelector('canvas');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const BEATS = 18; // wing beats a second
  const EXPOSURE = 1 / 60; // seconds of motion blur
  const BLUR_STEPS = 32;
  const START = 0.07, SETTLE = 0.25; // seconds to get going and to come to rest
  const FLICK = 0.12, BEAT = 0.9, BUZZ = 2.2; // seconds in full motion: hover, by itself, click
  // the canvas reaches past the drawing, because the wings swing far forward
  const PLACE = 'vec4 place(vec2 p) { vec2 q = (p + vec2(40., 140.)) / vec2(1304., 1344.); return vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }';
  const COLUMNS = 40, ROWS = 4;

  const vertex = `#version 300 es
    layout(location=0) in vec2 grid; // along the wing, across the wing
    uniform float side;    // -1 left, 1 right
    uniform float hind;    // 0 front pair, 1 hind pair
    uniform float beat;    // phase of the wing beat, in radians
    uniform float power;   // 0 at rest, 1 in full flight
    uniform float lift;
    uniform float lead;    // how far the hind wings are ahead, in radians
    out vec2 at;
    ${PLACE}
    void main() {
      vec2 hinge = hind > .5 ? vec2(26., 298.) : vec2(50., 224.);
      float span = hind > .5 ? 562. : 556.;
      float edge = hind > .5 ? 54. : -44.;         // how far the front edge runs down towards the tip
      vec2 rows = hind > .5 ? vec2(293., 463.) : vec2(173., 292.);
      float s = grid.x;
      vec2 flat_ = vec2(hinge.x + s * span, mix(rows.x, rows.y, grid.y));
      at = vec2(612. + side * flat_.x, flat_.y);

      // x runs out along the wing, y back towards the tail, z up towards the viewer
      float phase = beat + hind * lead;
      float middle = hind > .5 ? -.1 : 0., swing = hind > .5 ? .89 : .79;  // stroke angles, radians
      float plane = hind > .5 ? .873 : .838;       // stroke plane against the body axis
      vec3 spine = vec3(0.), dir = vec3(1., 0., 0.);
      for (float i = 0.; i < 8.; i++) {            // follow the slightly bent wing outwards
        float u = s * (i + .5) / 8.;
        float angle = power * (middle + swing * sin(phase - u * .3));
        dir = vec3(cos(angle), sin(angle) * cos(plane), sin(angle) * sin(plane));
        spine += dir * s * span / 8.;
      }
      float free = smoothstep(0., .35, s);         // the root is held by the body
      vec3 back = vec3(0., 1., 0.);
      back = normalize(mix(back, normalize(back - dir * dot(back, dir)), free));
      vec3 normal = normalize(cross(dir, back));
      float rising = .5 + .5 * tanh(2.5 * cos(phase - s * .3)); // 0 on the way down, 1 on the way up
      float pitch = power * rising * (.95 * free + .45 * s);
      float across = flat_.y - hinge.y - edge * s;
      vec3 arm = spine + vec3(0., edge * s, 0.) + across * (back * cos(pitch) - normal * sin(pitch));

      vec2 p = vec2(side * (hinge.x + arm.x), hinge.y + arm.y - 300.);
      p *= 1. / (1. - arm.z / 2600.);              // closer to the viewer looks larger
      gl_Position = place(p + vec2(612., 300. - lift));
    }`;
  const VEIL = 0.8; // how much of the legs a wing hides
  const wingVeil = `#version 300 es
    precision highp float;
    in vec2 at;
    uniform sampler2D ink;
    uniform float share;
    out vec4 color;
    void main() { color = vec4(0., 0., 0., share * texture(ink, vec2(at.x / 1224., (at.y - 170.) / 296.)).a); }`;
  const wingInk = `#version 300 es
    precision highp float;
    in vec2 at;
    uniform sampler2D ink;
    uniform float share;
    out vec4 color;
    void main() {
      vec3 c = texture(ink, vec2(at.x / 1224., (at.y - 170.) / 296.)).rgb;
      float white = max(c.r, max(c.g, c.b)); // black and white only
      color = vec4(vec3(.933, .941, .941), 1.) * white * share;
    }`;
  const plain = `#version 300 es
    uniform float lift;
    out vec2 at;
    ${PLACE}
    void main() {
      vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      at = q * vec2(1224., 1204.);
      gl_Position = place(at - vec2(0., lift));
    }`;
  const maskInk = `#version 300 es
    precision highp float;
    in vec2 at;
    uniform sampler2D ink;
    out vec4 color;
    void main() {
      color = vec4(0., 0., 0., texture(ink, at / vec2(1224., 1204.)).r);
    }`;
  const bodyInk = `#version 300 es
    precision highp float;
    in vec2 at;
    uniform sampler2D ink;
    uniform float height;  // of the picture; the legs' one stops above the tail
    out vec4 color;
    void main() {
      if (at.y > height) discard;
      color = vec4(vec3(.933, .941, .941), 1.) * texture(ink, at / vec2(1224., height)).r;
    }`;

  function program(gl, ...sources) {
    const result = gl.createProgram();
    [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, sources[i]);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result, shader);
    });
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result));
    return { result, at: (name) => gl.getUniformLocation(result, name) };
  }

  function renderer(gl, pictures) {
    const veil = program(gl, vertex, wingVeil), wing = program(gl, vertex, wingInk), hide = program(gl, plain, maskInk), body = program(gl, plain, bodyInk);
    const finer = gl.getExtension('EXT_texture_filter_anisotropic');
    const [wings, solid, mask, legs] = pictures.map((picture) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (finer) gl.texParameterf(gl.TEXTURE_2D, finer.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return texture;
    });
    const points = [];
    for (let i = 0; i < COLUMNS; i++) for (let j = 0; j < ROWS; j++) {
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) points.push((i + a) / COLUMNS, (j + b) / ROWS);
    }
    const mesh = gl.createVertexArray(), none = gl.createVertexArray();
    gl.bindVertexArray(mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);

    return (time, power) => {
      const lift = 7 * power;
      const lead = 1.64 * smooth(time / 0.35); // both pairs start together, then the hind pair pulls ahead
      const steps = power > 0 ? BLUR_STEPS : 1;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const ink = (picture, height) => {
        gl.bindVertexArray(none);
        gl.useProgram(body.result);
        gl.uniform1f(body.at('lift'), lift);
        gl.uniform1f(body.at('height'), height);
        gl.bindTexture(gl.TEXTURE_2D, picture);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const beatWings = (look, count, share) => {
        gl.useProgram(look.result);
        gl.bindVertexArray(mesh);
        gl.bindTexture(gl.TEXTURE_2D, wings);
        gl.uniform1f(look.at('share'), share);
        gl.uniform1f(look.at('power'), power);
        gl.uniform1f(look.at('lift'), lift);
        gl.uniform1f(look.at('lead'), lead);
        for (let i = 0; i < count; i++) {
          gl.uniform1f(look.at('beat'), (time - (EXPOSURE * speed * i) / count) * BEATS * 2 * Math.PI);
          for (const hind of [0, 1]) for (const side of [-1, 1]) {
            gl.uniform1f(look.at('hind'), hind);
            gl.uniform1f(look.at('side'), side);
            gl.drawArrays(gl.TRIANGLES, 0, points.length / 2);
          }
        }
      };
      ink(legs, 345);
      const veils = Math.ceil(steps / 4);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      beatWings(veil, veils, 1 - (1 - VEIL) ** (1 / veils));
      gl.blendFunc(gl.ONE, gl.ONE);
      beatWings(wing, steps, (1 + (speed === 1 ? 1.2 : 0.6) * power) / steps); // brighter, so the blurred lines stay readable
      gl.bindVertexArray(none);
      gl.useProgram(hide.result); // the wings pass behind the body
      gl.uniform1f(hide.at('lift'), lift);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ink(solid, 1204);
    };
  }

  const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  let speed = 0.25; // 1 is as fast as in nature
  let draw = null, seen = false, frame = 0, wait = 0, flights = 0;
  let until = 0, clock = 0; // the current flight: when it starts to settle, and its time so far
  function rest() {
    cancelAnimationFrame(frame);
    clearTimeout(wait);
    frame = wait = 0;
    if (draw) draw(0, 0);
  }
  function plan(delay) {
    clearTimeout(wait);
    wait = setTimeout(() => fly(flights++ % 3 === 2 ? FLICK : BEAT), delay); // now and then only a flick
  }
  function fly(hold) {
    hold *= Math.sqrt(speed); // slow motion lasts longer, but not as much longer as it is slower
    if (frame) { // already flying: carry on for longer
      until = Math.max(until, clock + hold);
      return;
    }
    clearTimeout(wait);
    clock = 0;
    until = START * Math.sqrt(speed) + hold;
    let last = null, ramp = 0;
    frame = requestAnimationFrame(function tick(now) {
      const step = Math.min(0.05, (now - (last ?? now)) / 1000) * speed;
      last = now;
      clock += step;
      ramp = clock < until ? Math.min(1, ramp + step / (START * Math.sqrt(speed))) : ramp - step / (SETTLE * Math.sqrt(speed));
      if (ramp <= 0 && clock >= until) {
        rest();
        plan(3000 + Math.random() * 2500);
        return;
      }
      draw(clock, smooth(ramp));
      frame = requestAnimationFrame(tick);
    });
  }
  function update() {
    rest();
    const live = Boolean(draw) && !motion.matches;
    holder.classList.toggle('live', live);
    canvas.hidden = !live;
    if (live && seen && !document.hidden) plan(1200);
  }

  async function load() {
    const names = ['wings', 'body', 'mask', 'legs'];
    try {
      const pictures = await Promise.all(names.map(async (name) => {
        const picture = new Image();
        picture.src = `assets/dragonfly-${name}.webp?v=2`;
        await picture.decode();
        return picture;
      }));
      const gl = canvas.getContext('webgl2');
      if (!gl) return; // the still picture stays
      draw = renderer(gl, pictures);
      canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); draw = null; update(); });
      canvas.addEventListener('webglcontextrestored', () => { draw = renderer(gl, pictures); update(); });
      window.dragonflyArt = {
        get flying() { return Boolean(frame); },
        draw: (...now) => draw(...now),
        beat: () => { rest(); fly(BEAT); },
        speed: (value) => { speed = value; },
      };
    } catch (error) {
      console.warn('Unable to animate the dragonfly', error);
    }
    update();
  }

  // Only the dragonfly itself reacts, not the empty space beside its tail.
  function touches(event) {
    const box = holder.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 1224, y = ((event.clientY - box.top) / box.height) * 1204;
    return (x > 0 && x < 1224 && y > 165 && y < 470) || (Math.abs(x - 612) < 50 && y > 0 && y < 1204) || (Math.abs(x - 612) < 175 && y > 0 && y < 470);
  }
  const buzz = (hold) => { if (draw && !motion.matches) fly(hold); };
  let over = false;
  holder.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const now = touches(event);
    if (now && !over) buzz(FLICK);
    over = now;
    holder.style.cursor = now && draw && !motion.matches ? 'pointer' : '';
  });
  holder.addEventListener('pointerleave', () => { over = false; });
  holder.addEventListener('click', (event) => { if (touches(event)) buzz(BUZZ); });
  holder.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) buzz(BUZZ);
  });

  let loading = null;
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && !loading && !motion.matches) loading = load();
    else update();
  }, { rootMargin: '100px' }).observe(holder);
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', () => {
    if (seen && !loading && !motion.matches) loading = load();
    else update();
  });
})();
