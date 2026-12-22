// The floating figure, redrawn live in the same CRT television look as the atom.
// The figure stands still. Above the scan plane, contour rings run up its
// surface. Below it, the body stays solid. Orbits turn and stars twinkle.
//
// Two pictures hold the figure, both cut from the original artwork:
// - figure-surface.webp: red and green hold the cosine and sine of the contour
//   phase, one turn per ring, both zero where the body is solid. Blue is the distance
//   to the outline, 40 px for the full range either way.
// - figure-shade.webp: the light and shadow on the solid part.
// Black is transparent, so the figure can stand on the textured page.
// Lengths are in pixels of the original 1600 x 2260 picture.
(() => {
  const figure = document.getElementById('floating');
  const canvas = figure.querySelector('canvas');
  const still = figure.querySelector('img');
  const FPS = 60;
  const VIEW = [-60, -20, 1720, 2100]; // part of the picture shown: left, top, width, height
  const BOX = [365, 80, 1080, 1792]; // part covered by the two pictures

  // Every star of the original: x and y as 16-bit numbers, then its brightness.
  const STARS = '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';

  const FRAME = `
    uniform vec2 size;
    uniform float time;
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }`;

  const fragment = `#version 300 es
    precision highp float;
    ${FRAME}
    uniform sampler2D surface, shade;
    out vec4 color;

    // One orbit: a flat circle seen from a low angle, broken into turning arcs.
    // The far half passes behind the body.
    float ring(vec2 p, vec2 centre, vec2 radius, float width, float turn, float gaps, float body) {
      float flatness = radius.y / radius.x;
      vec2 q = (p - centre) * vec2(1., -1. / flatness);
      float r = length(q);
      float d = abs(r - radius.x) / length(vec2(q.x, q.y / flatness) / r);
      float a = atan(q.y, q.x) + turn;
      float arc = smoothstep(gaps, gaps + .03, .5 + .5 * sin(a) * cos(a * 2. + 1.));
      float near = mix(.42, 1., smoothstep(.6, -.6, q.y / r));
      float px = ${VIEW[2]}. / size.x;
      float hidden = q.y > 0. ? 1. - body : 1.;
      return smoothstep(width + px, width - px * .4, d) * arc * near * hidden;
    }

    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) * ${VIEW[2]}. / size.x + vec2(${VIEW[0]}., ${VIEW[1]}.);
      vec2 uv = (p - vec2(${BOX[0]}., ${BOX[1]}.)) / vec2(${BOX[2]}., ${BOX[3]}.);
      float px = ${VIEW[2]}. / size.x;
      vec3 s = texture(surface, uv).rgb * 255.;
      bool outside = any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)));
      float edge = outside ? -40. : (s.b - 128.) / 3.175; // distance inside the outline
      float body = clamp(edge / px + .5, 0., 1.);
      vec2 turn = (s.rg - 128.) / 127.;
      float sliced = smoothstep(.35, .65, length(turn));

      // Solid part: the light and shadow of the original.
      vec3 solid = texture(shade, uv).rgb;
      solid = pow(solid, vec3(1.08));

      // Sliced part: thin rings that run upwards along the surface.
      float phase = atan(turn.y, turn.x) / 6.2831853;
      vec2 dx = dFdx(turn), dy = dFdy(turn);
      vec2 slope = vec2(turn.x * dx.y - turn.y * dx.x, turn.x * dy.y - turn.y * dy.x) / max(dot(turn, turn), .05) / 6.2831853;
      float grade = max(length(slope), .004);
      float f = abs(fract(phase + time * 2.2 + .5) - .5);
      float w = .3;
      float line = clamp((w * .5 - f) / grade + .5, 0., 1.);
      float lit = mix(.36, 1., smoothstep(210., 430., p.y)) * mix(.8, 1., smoothstep(500., 760., p.x));
      vec3 rings = vec3(.035, .066, .03) + vec3(.50, .84, .46) * line * lit;

      vec3 c = mix(solid, rings, sliced);
      c *= body;

      // A soft green glow around the lit side of the body.
      float glow = outside ? 0. : textureLod(shade, uv, 5.5).g * pow(smoothstep(-40., 0., edge), 2.);
      c += vec3(.12, .27, .1) * glow * (1. - body);

      // The heavy orbit marks the scan plane.
      float o = ring(p, vec2(790., 582.), vec2(766., 94.5), 2.9, time * .5, .05, body);
      o += ring(p, vec2(790., 365.), vec2(392., 43.5), 1.1, -time * .4 + 1., .2, body) * .5;
      o += ring(p, vec2(793., 790.), vec2(569., 72.), 1.4, time * .7 + 2.2, .22, body) * .75;
      o += ring(p, vec2(795., 1120.), vec2(830., 105.), 1.2, -time * .3 + 4., .25, body) * .5;
      c += vec3(.95, .97, .95) * o;

      // Short signal dashes near the plane.
      for (float i = 0.; i < 6.; i++) {
        float slot = floor(time * 1.6 + i * .37), k = slot * 7.3 + i * 31.;
        vec2 at = vec2(mix(40., 1520., hash(k)), 690. + 46. * (hash(k + 2.) - .5));
        float wide = mix(16., 60., hash(k + 4.)), on = step(.35, fract(time * 1.6 + i * .37));
        float dash = step(abs(p.x - at.x), wide) * step(abs(p.y - at.y), 1.8) * on;
        c = mix(c, hash(k + 6.) > .7 ? vec3(.6, .44, .1) : vec3(.8), dash * .75);
      }

      color = vec4(max(c, 0.), 1.);
    }`;

  const starVertex = `#version 300 es
    layout(location=0) in vec4 star; // x, y, brightness, random number
    ${FRAME}
    out float shine;
    void main() {
      vec2 at = (star.xy - vec2(${VIEW[0]}., ${VIEW[1]}.)) / vec2(${VIEW[2]}., ${VIEW[3]}.);
      gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
      gl_PointSize = max(5., mix(14., 27., star.z) * size.x / ${VIEW[2]}.);
      // Each star fades between random levels, one to two and a half times a second.
      float beat = time * mix(1., 2.5, fract(star.w * 7.3)) + star.w * 50.;
      float from = hash(floor(beat) + star.w * 913.), to = hash(floor(beat) + 1. + star.w * 913.);
      float level = mix(from, to, smoothstep(0., 1., fract(beat)));
      shine = mix(.3, 1.05, star.z) * mix(.45, 1.1, level);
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
      v = min(v * shine, 1.);
      color = vec4(v, max(v.r, max(v.g, v.b)));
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

      float thick = max(3., floor(size.y / 460.)); // scan line height in pixels
      float lines = size.y / thick;
      float line = floor(uv.y * lines), within = fract(uv.y * lines) - .5;

      // Bad sync: a constant tremble, and a short tear a few times a minute at most.
      float beat = floor(time * 24.);
      float shift = (hash(line * 1.3 + beat) - .5) * .0011 + sin(line * .07 + time * 5.) * .0005;
      float spell = floor(time / 14.), into = time - spell * 14.;
      float burst = step(into, .28) * step(.5, spell) * step(.3, hash(spell + 4.));
      float torn = step(.62, hash(floor(line / 9.) + beat * 3.1));
      shift += burst * torn * (hash(floor(line / 9.) * 5.7 + beat) - .5) * .07;
      // Only partly snapped to the scan lines: the contour rings are nearly as fine.
      vec2 at = vec2(uv.x + shift, mix(uv.y, (line + .5) / lines, .3));

      // The three beams miss each other a little, more so towards the edges.
      float miss = .0008 + .0012 * abs(v.x) + burst * .004;
      vec3 c = vec3(0.);
      for (float i = -2.; i <= 3.; i++) { // colour smears to the right
        float w = i < 1. ? exp(-i * i * .55) : exp(-i * .75);
        vec2 q = at - vec2(i * .0006, 0.);
        c += w * vec3(texture(scene, q + vec2(miss, 0.)).r, texture(scene, q).g, texture(scene, q - vec2(miss, 0.)).b);
      }
      c /= 2.45;
      vec3 bloom = textureLod(scene, uv, 3.).rgb * .5 + textureLod(scene, uv, 4.5).rgb * .55;

      // A bright beam is wider than a dim one, so highlights fill the gaps.
      float bright = clamp(max(c.r, max(c.g, c.b)), 0., 1.);
      float beam = exp(-within * within * mix(8., 4.5, bright));
      // Phosphor stripes, staggered like a slot mask.
      float third = max(1., floor(size.x / 1500.));
      float stripe = mod(floor(gl_FragCoord.x / third) + mod(line, 2.) * 1.5, 3.);
      vec3 mask = stripe < 1. ? vec3(1.32, .74, .74) : stripe < 2. ? vec3(.74, 1.32, .74) : vec3(.74, .74, 1.32);
      c = c * beam * mask * 1.25 + bloom * .36;

      c *= 1. + .16 * smoothstep(.25, 0., abs(fract(uv.y + time * .14) - .5)); // rolling bar
      c *= .95 + .05 * hash(beat);
      float grain = hash(dot(floor(vec2(gl_FragCoord.x / 2., line)), vec2(.71, 1.37)) + beat * .13);
      c += (grain - .4) * .055 * beam * smoothstep(1., .55, length(v));
      c = clamp(c, 0., 1.);
      color = vec4(c, max(c.r, max(c.g, c.b)));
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
    return { result, size: at('size'), time: at('time'), scene: at('scene'), surface: at('surface'), shade: at('shade') };
  }

  function stars() {
    const bytes = Uint8Array.from(atob(STARS), (letter) => letter.charCodeAt(0));
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const data = [];
    for (let i = 0; i < bytes.length; i += 5) {
      data.push(bytes[i] + bytes[i + 1] * 256, bytes[i + 2] + bytes[i + 3] * 256, bytes[i + 4] / 255, random());
    }
    return new Float32Array(data);
  }

  function texture(gl, unit, picture) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 1 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function renderer(gl, pictures) {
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
    texture(gl, 1, pictures[0]);
    texture(gl, 2, pictures[1]);

    // The scene goes into a texture first. Its mipmaps double as the glow.
    const scene = [1204, 1470];
    const target = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, target);
    gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, ...scene);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);

    return (time) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, ...scene);
      gl.disable(gl.BLEND);
      gl.useProgram(body.result);
      gl.bindVertexArray(none);
      gl.uniform2fv(body.size, scene);
      gl.uniform1f(body.time, time);
      gl.uniform1i(body.surface, 1);
      gl.uniform1i(body.shade, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(tube.result);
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

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let gl, draw, pictures;
  let visible = false, wanted = true, lost = false, frame = null, last = null, time = 0;

  function show(on) {
    canvas.hidden = !on;
    still.style.visibility = on ? 'hidden' : '';
  }
  function tick(now) {
    frame = null;
    if (!draw || !visible || !wanted || lost || document.hidden) return;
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
  function resize() {
    const width = Math.min(1720, Math.round(figure.clientWidth * Math.min(2, devicePixelRatio)));
    canvas.width = Math.max(320, width);
    canvas.height = Math.round(canvas.width * VIEW[3] / VIEW[2]);
    start();
  }
  async function load() {
    try {
      pictures = await Promise.all(['surface', 'shade'].map(async (name) => {
        const picture = new Image();
        picture.src = `assets/figure-${name}.webp?v=2`;
        await picture.decode();
        return picture;
      }));
      gl = canvas.getContext('webgl2', { antialias: false });
      if (!gl) return; // the still picture stays
      draw = renderer(gl, pictures);
    } catch (error) {
      console.warn('Unable to animate the figure', error);
      return;
    }
    show(wanted);
    new ResizeObserver(resize).observe(figure);
    document.addEventListener('visibilitychange', start);
    motion.addEventListener('change', start);
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); lost = true; show(false); });
    canvas.addEventListener('webglcontextrestored', () => { draw = renderer(gl, pictures); lost = false; show(wanted); start(); });
  }
  let loading = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !loading) { loading = true; load(); }
    start();
  }, { rootMargin: '200px' }).observe(figure);

  window.floatingFigure = {
    show(on) { wanted = on; if (draw) show(on); start(); },
    seek(to) { time = to; if (draw) draw(to); },
    get ready() { return Boolean(draw); },
  };
})();
