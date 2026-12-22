// The atom from the hero, redrawn live as if on an old CRT television.
// The cells stand still. Rings run up their surface above the scan plane,
// and the stars twinkle. The scene is drawn small, then put through a tube:
// curved glass, scan lines, phosphor stripes, colour bleed, glow and bad sync.
// Lengths are in units of 420 px of the original 2000 x 1250 picture.
(() => {
  const canvas = document.getElementById('atom');
  const still = document.getElementById('atom-still');
  const PLANE = 0.33; // height where solid cells turn into rings
  const FPS = 60;
  const TILT = 0.29; // how far we look down on the cells, in radians
  const COUNT = 15;

  // Cells as seen in the original picture: x, y, radius in pixels, then depth.
  const CELLS = [
    [1520, 632, 165, 0.62], [1310, 848, 190, 0.45], [1115, 730, 155, 0.35],
    [1118, 552, 152, 0.28], [1648, 560, 138, 0.15], [1568, 792, 148, 0.20],
    [1410, 450, 155, 0.36], [1350, 325, 145, -0.15], [1545, 385, 145, -0.05],
    [1190, 395, 130, -0.12], [1298, 606, 130, 0.58], [1480, 700, 170, -0.50],
    [1230, 560, 170, -0.55], [1350, 820, 165, -0.35], [1555, 510, 150, -0.48],
  ];
  const sin = Math.sin(TILT), cos = Math.cos(TILT);
  const cells = CELLS.map(([px, py, r, depth], i) => {
    const x = (px - 1375) / 420, y = (610 - py) / 420;
    return { x, y, z: depth, r: (r * 1.09) / 420, phase: i * 2.4 };
  });

  const FRAME = `
    uniform vec2 size;
    uniform float time;
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }`;

  const fragment = `#version 300 es
    precision highp float;
    ${FRAME}
    uniform vec4 cell[${COUNT}];    // x, y, depth, radius, as seen by the viewer
    uniform vec4 nucleus[${COUNT}]; // two nuclei, as offsets from the cell
    uniform float plane;            // height of the scan plane
    out vec4 color;
    const float S = ${sin.toFixed(5)}, C = ${cos.toFixed(5)};

    // One orbit: a flat circle seen from a low angle, broken into turning arcs.
    float ring(vec2 p, vec2 centre, float radius, float width, float turn, float gaps) {
      vec2 q = (p - centre) * vec2(1., 1. / .128);
      float r = length(q);
      float d = abs(r - radius) / length(vec2(q.x, q.y / .128) / r);
      float a = atan(q.y, q.x) + turn;
      float arc = smoothstep(gaps, gaps + .03, .5 + .5 * sin(a) * cos(a * 2. + 1.));
      float near = mix(.42, 1., smoothstep(.6, -.6, q.y / r));
      float px = 2000. / size.x;
      return smoothstep(width + px, width - px * .4, d) * arc * near;
    }

    void main() {
      vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) * 2000. / size.x;
      vec2 p = vec2(px.x - 1375., 610. - px.y) / 420.;

      float front = -9., second = -9., glow = 9.;
      vec3 n = vec3(0.);
      int hit = -1;
      for (int i = 0; i < ${COUNT}; i++) {
        vec2 q = p - cell[i].xy;
        float r = cell[i].w, h = r * r - dot(q, q);
        glow = min(glow, length(q) - r);
        if (h <= 0.) continue;
        h = sqrt(h);
        float d = cell[i].z + h;
        if (d > front) {
          second = front; front = d; hit = i; n = vec3(q, h) / r;
        } else second = max(second, d);
      }

      vec3 back = vec3(.034 * smoothstep(100., 1300., px.x)) + vec3(.037, .12, .022) * exp(-max(glow, 0.) * 7.) * .3;
      vec3 c = back;
      if (hit >= 0) {
        float y = p.y * C + front * S;
        float gap = front - second;
        float crease = exp(-gap * 42.) + .35 * exp(-gap * 13.);
        vec3 green = vec3(.2, .56, .11), deep = vec3(.045, .16, .03), pale = vec3(.8, .97, .7);

        // Below the plane: a translucent cell with its nuclei showing through.
// Light falls from the upper right. Each cell has a dark side, and shades its neighbours.
        vec3 sun = normalize(vec3(.86, .3, .34)), at = vec3(p, front);
        float shade = 1.;
        for (int i = 0; i < ${COUNT}; i++) {
          if (i == hit) continue;
          vec3 to = cell[i].xyz - at;
          float along = dot(to, sun), miss = length(to - sun * along), r = cell[i].w;
          shade *= 1. - .5 * smoothstep(r * 1.05, r * .6, miss) * smoothstep(.12, .55, along);
        }
        float light = smoothstep(-.15, .95, dot(n, sun)) * shade;
        light *= mix(.45, 1., smoothstep(-1.1, .1, p.x));
        vec3 solid = mix(deep, green * .92, light);
        vec2 q = p - cell[hit].xy;
        float r = cell[hit].w, e = 1.2 * 2000. / size.x / 420.;
        for (int k = 0; k < 2; k++) { // the nuclei have a lit and a dark side too
          vec2 to = q - (k == 0 ? nucleus[hit].xy : nucleus[hit].zw);
          float size = r * (k == 0 ? .46 : .4);
          float side = smoothstep(-.5, .7, dot(to / size, vec2(.94, .34)));
          solid += green * smoothstep(e, -e, length(to) - size) * mix(.2, .46, side) * mix(.75, 1., light);
        }
        // Light passing through collects in a crescent at the lower right rim.
        float bow = smoothstep(.965, .985, length(q / r - vec2(-.13, .17)));
        solid += green * bow * .5 * smoothstep(-.1, .5, n.x) * smoothstep(.15, -.35, n.y);
        solid += pale * pow(1. - n.z, 7.) * smoothstep(-.1, .8, n.x) * .3;
        solid = mix(solid, pale, clamp(crease * smoothstep(-1.1, .3, p.x), 0., 1.) * mix(.35, .95, smoothstep(0., .45, max(light, n.x + .2))));

        // Above it: thin horizontal slices, wider where the surface is flat.
        float steps = 14.5, z = max(n.z, .04);
        float slope = length(vec2(n.x / z * S, C - n.y / z * S)) * steps * 2000. / size.x / 420.;
        float f = fract(y * steps - time * 2.6), w = .27; // the rings run upwards
        float line = clamp((w * .5 - abs(f - .5)) / slope + .5, 0., 1.) * min(1., w / slope + .35);
        vec3 sliced = vec3(.022, .062, .016) + vec3(.37, .65, .28) * line * mix(.6, 1., smoothstep(-.7, .5, p.x));
        sliced += vec3(.25, .45, .18) * crease * .6;

        float above = smoothstep(-.006, .006, y - plane);
        c = mix(solid, sliced, above);
        c += vec3(.42, .72, .3) * exp(-abs(y - plane) * 95.) * .45;
        c = mix(back, c, clamp(-glow * 420. * size.x / 2000. + .3, 0., 1.));
      }

      // The heavy orbit travels with the scan plane.
      float level = 610. - plane * C * 420.;
      float o = ring(px, vec2(1350., level), 960., 2.6, time * .5, .05);
      o += ring(px, vec2(1362., 280.), 500., 1., -time * .4 + 1., .2) * .5;
      o += ring(px, vec2(1380., 548.), 560., 1.2, time * .7 + 2.2, .22) * .7;
      o += ring(px, vec2(1350., 600.), 1130., 1., -time * .3 + 4., .25) * .42;
      c += vec3(.95, .97, .95) * o * smoothstep(150., 1000., px.x);

      // Short signal dashes near the plane.
      for (float i = 0.; i < 6.; i++) {
        float slot = floor(time * 1.6 + i * .37), k = slot * 7.3 + i * 31.;
        vec2 at = vec2(mix(560., 1950., hash(k)), level + 60. * (hash(k + 2.) - .5));
        float w = mix(18., 60., hash(k + 4.)), on = step(.35, fract(time * 1.6 + i * .37));
        float dash = step(abs(px.x - at.x), w) * step(abs(px.y - at.y), 1.6) * on;
        c = mix(c, hash(k + 6.) > .7 ? vec3(.65, .45, .1) : vec3(.8), dash * .75);
      }

      color = vec4(max(c, 0.), 1.);
    }`;

  const starVertex = `#version 300 es
    layout(location=0) in vec4 star; // position, then a random number
    ${FRAME}
    out float shine;
    void main() {
      vec3 s = star.xyz;
      vec2 p = vec2(s.x, s.y * ${cos.toFixed(5)} - s.z * ${sin.toFixed(5)});
      vec2 at = vec2(1375. + p.x * 420., 610. - p.y * 420.);
      gl_Position = vec4(at.x / 1000. - 1., 1. - at.y / 625., 0., 1.);
      gl_PointSize = mix(12., 23., star.w * star.w) * size.x / 2000.;
      // Each star fades between random levels, one to two and a half times a second.
      float beat = time * mix(1., 2.5, fract(star.w * 7.3)) + star.w * 50.;
      float from = hash(floor(beat) + star.w * 913.), to = hash(floor(beat) + 1. + star.w * 913.);
      float level = mix(from, to, smoothstep(0., 1., fract(beat)));
      shine = mix(.5, 1., star.w) * mix(.45, 1.1, level);
      shine *= smoothstep(-1.4, .6, s.z + .6) * smoothstep(420., 1050., at.x);
    }`;

  const starFragment = `#version 300 es
    precision highp float;
    in float shine;
    out vec4 color;
    void main() {
      vec2 q = abs(gl_PointCoord - .5) * 2.;
      // Wide diamonds with a little colour fringing, like an old monitor.
      vec3 d = vec3(q.x - (gl_PointCoord.x - .5) * .22, q.x, q.x + (gl_PointCoord.x - .5) * .22);
      vec3 v = pow(clamp(1. - sqrt(d) * .62 - sqrt(q.y) * 1.25, 0., 1.), vec3(.75)) * 1.7;
      color = vec4(v * shine, 1.);
    }`;

  // The television. It reads the scene one scan line at a time.
  const crt = `#version 300 es
    precision highp float;
    ${FRAME}
    uniform sampler2D scene;
    out vec4 color;
    void main() {
      vec2 uv = gl_FragCoord.xy / size;
      vec2 v = uv * 2. - 1.;
      v *= 1. + .035 * dot(v.yx, v.yx) * vec2(.8, 1.) - .02; // curved glass
      uv = v * .5 + .5;

      float thick = max(3., floor(size.y / 290.)); // scan line height in pixels
      float lines = size.y / thick;
      float line = floor(uv.y * lines), within = fract(uv.y * lines) - .5;

      // Bad sync: a constant tremble, and a short tear a few times a minute at most.
      float beat = floor(time * 24.);
      float shift = (hash(line * 1.3 + beat) - .5) * .0011 + sin(line * .07 + time * 5.) * .0005;
      float spell = floor(time / 14.), into = time - spell * 14.;
      float burst = step(into, .28) * step(.5, spell) * step(.3, hash(spell + 4.));
      float torn = step(.62, hash(floor(line / 9.) + beat * 3.1));
      shift += burst * torn * (hash(floor(line / 9.) * 5.7 + beat) - .5) * .07;
      vec2 at = vec2(uv.x + shift, (line + .5) / lines);

      // The three beams miss each other a little, more so towards the edges.
      float miss = .0011 + .0016 * abs(v.x) + burst * .004;
      vec3 c = vec3(0.);
      for (float i = -2.; i <= 3.; i++) { // colour smears to the right
        float w = i < 1. ? exp(-i * i * .55) : exp(-i * .75);
        vec2 q = at - vec2(i * .0009, 0.);
        c += w * vec3(texture(scene, q + vec2(miss, 0.)).r, texture(scene, q).g, texture(scene, q - vec2(miss, 0.)).b);
      }
      c /= 2.45;
      vec3 bloom = textureLod(scene, uv, 3.).rgb * .5 + textureLod(scene, uv, 4.5).rgb * .55;

      // A bright beam is wider than a dim one, so highlights fill the gaps.
      float bright = clamp(max(c.r, max(c.g, c.b)), 0., 1.);
      float beam = exp(-within * within * mix(20., 7., bright));
      // Phosphor stripes, staggered like a slot mask.
      float third = max(1., floor(size.x / 1500.));
      float stripe = mod(floor(gl_FragCoord.x / third) + mod(line, 2.) * 1.5, 3.);
      vec3 mask = stripe < 1. ? vec3(1.5, .62, .62) : stripe < 2. ? vec3(.62, 1.5, .62) : vec3(.62, .62, 1.5);
      c = c * beam * mask * 1.5 + bloom * .42;

      c *= 1. + .16 * smoothstep(.25, 0., abs(fract(uv.y + time * .14) - .5)); // rolling bar
      c *= .95 + .05 * hash(beat);
      float grain = hash(dot(floor(vec2(gl_FragCoord.x / 2., line)), vec2(.71, 1.37)) + beat * .13);
      c += (grain - .4) * .055 * beam * smoothstep(-.9, .3, v.x);
      color = vec4(max(c, 0.), 1.);
    }`;

  function program(gl, vertex, frag) {
    const result = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, frag]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result, shader);
    }
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result));
    const at = (name) => gl.getUniformLocation(result, name);
    return { result, size: at('size'), time: at('time'), cell: at('cell'), nucleus: at('nucleus'), plane: at('plane'), scene: at('scene') };
  }

  function stars() {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const data = [];
    for (let i = 0; i < 1000; i++) {
      const up = random() * 2 - 1, a = random() * 2 * Math.PI, flat = Math.sqrt(1 - up * up);
      const r = i < 800 ? 1.15 + random() * 0.5 : 1.7 + random() * 1.6;
      data.push(r * flat * Math.cos(a), r * up, r * flat * Math.sin(a), random());
    }
    return new Float32Array(data);
  }

  function renderer(gl) {
    const full = `#version 300 es
      void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
    const body = program(gl, full, fragment);
    const tube = program(gl, full, crt);
    const sky = program(gl, starVertex, starFragment);
    const none = gl.createVertexArray(), points = gl.createVertexArray();
    const data = stars();
    gl.bindVertexArray(points);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE);

    const cellData = new Float32Array(COUNT * 4), nucleusData = new Float32Array(COUNT * 4);
    cells.forEach((cell, i) => {
      const split = cell.r * (0.3 + 0.1 * Math.sin(cell.phase));
      const x = Math.cos(cell.phase) * split, y = Math.sin(cell.phase) * split;
      cellData.set([cell.x, cell.y, cell.z, cell.r], i * 4);
      nucleusData.set([x, y, -x, -y], i * 4);
    });

    // The scene goes into a texture first. Its mipmaps double as the glow.
    const scene = [1280, 800];
    const texture = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, ...scene);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

    return (time) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, ...scene);
      gl.disable(gl.BLEND);
      gl.useProgram(body.result);
      gl.bindVertexArray(none);
      gl.uniform2fv(body.size, scene);
      gl.uniform1f(body.time, time);
      gl.uniform4fv(body.cell, cellData);
      gl.uniform4fv(body.nucleus, nucleusData);
      gl.uniform1f(body.plane, PLANE + 0.012 * Math.sin(time * 0.8));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(tube.result);
      gl.bindVertexArray(none);
      gl.uniform2f(tube.size, canvas.width, canvas.height);
      gl.uniform1f(tube.time, time);
      gl.uniform1i(tube.scene, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // The stars go on top of the tube at full sharpness, so they keep their four points.
      gl.enable(gl.BLEND);
      gl.useProgram(sky.result);
      gl.bindVertexArray(points);
      gl.uniform2f(sky.size, canvas.width, canvas.height);
      gl.uniform1f(sky.time, time);
      gl.drawArrays(gl.POINTS, 0, data.length / 4);
    };
  }

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return; // the still picture stays
  let draw;
  try {
    draw = renderer(gl);
  } catch (error) {
    console.warn('Unable to animate the atom', error);
    return;
  }
  function show(on) { canvas.hidden = !on; still.hidden = on; }
  show(true);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, lost = false, frame = null, last = null, time = 0;

  function tick(now) {
    frame = null;
    if (!visible || lost || document.hidden || canvas.hidden) return;
    if (!motion.matches) frame = requestAnimationFrame(tick);
    if (last !== null) {
      const elapsed = now - last;
      if (elapsed < 1000 / FPS - 2) return;
      if (!motion.matches) time += Math.min(elapsed, 100) / 1000;
    }
    last = now;
    draw(time);
  }
  function start() {
    last = null;
    if (frame === null) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const width = Math.min(2880, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
    canvas.width = Math.max(320, width);
    canvas.height = Math.round(canvas.width * 0.625);
    start();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  motion.addEventListener('change', start);
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); lost = true; show(false); });
  canvas.addEventListener('webglcontextrestored', () => { draw = renderer(gl); lost = false; show(true); start(); });

  window.atom = { draw, show(on) { show(on); start(); }, seek(to) { time = to; draw(to); } };
})();
