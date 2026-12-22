// Central Zürich. Local coordinates in metres east, north and above lake level.
(() => {
  const city = document.getElementById('zurich');
  const canvas = city.querySelector('canvas');
  const hint = city.querySelector('#city-help');
  const poster = city.querySelector('img');
  const toolbar = city.querySelector('.city-tools');
  const stage = city.querySelector('.city-stage');
  const radius = 1180;
  const grid = 257;
  const elevationScale = 1.95;
  const dwell = 6500;

  // Roof anchors in local metres. Each [first index, count] selects a complete
  // structure in assets/zurich.js, including separate station platform canopies.
  const landmarks = [
    {name: 'ETH Zürich', point: [464.25, 789.25, 91.5], parts: [[1846866, 12351]]},
    {name: 'UZH', point: [481.75, 604.5, 101], parts: [[1865826, 14205]]},
    {name: 'Zürich HB', point: [-144.75, 967.75, 27.5], parts: [[1914096, 9579], [1892646, 4944]]},
    {name: 'Bellevue', point: [255.25, -252, 8.75], parts: [[490863, 840]]},
    {name: 'Bahnhof Stadelhofen', detail: 'Santiago Calatrava', point: [507.5, -305.75, 19.5],
      parts: [[1438866, 654], [714522, 1461]]},
    {name: 'Fraumünster', point: [-26.5, 46.5, 78.75], parts: [[1176333, 1719]]},
    {name: 'Paradeplatz', point: [-207.75, 35.25, 7.25], parts: [[632310, 1308]]},
    {name: 'Kunsthaus Zürich', point: [469.75, 87.5, 41.5], parts: [[1570050, 2238]]},
    {name: 'Opernhaus Zürich', point: [388.75, -499.75, 33.75], parts: [[1753662, 3546]]},
    {name: 'Schauspielhaus Zürich', point: [601.25, 75.75, 39.5], parts: [[117063, 1095]]}
  ];

  function landmarkOverlay() {
    const hud = stage.querySelector('.landmark');
    const label = hud.querySelector('button');
    const leader = hud.querySelector('.leader');
    let active;
    return (view, cosYaw, sinYaw, cosTilt, sinTilt, scale) => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const top = canvas.offsetTop;
      const px = scale * width / 2;
      // Use exactly the same camera as the mesh. Skip cropped landmarks on zoom.
      for (let i = 0; i < landmarks.length; i++) {
        const index = (view.index+i) % landmarks.length;
        const place = landmarks[index];
        const [east,north,z] = place.point;
        const x = width/2 + px*(east*cosYaw - north*sinYaw);
        const y = top + height/2 - px*((east*sinYaw + north*cosYaw)*sinTilt + z*elevationScale*cosTilt);
        if (x < 9 || x > width-9 || y < top+5 || y > top+height-9) continue;

        if (active !== place) {
          active = place;
          view.index = index;
          label.querySelector('span').textContent = place.name;
          label.querySelector('small').textContent = place.detail || '';
          label.setAttribute('aria-label', [place.name,place.detail,'Show next landmark'].filter(Boolean).join('. '));
        }
        if (hud.hidden) hud.hidden = false;
        // Keep the label fixed and bend the leader 45° towards the roof.
        const baseline = label.offsetHeight;
        const end = label.offsetLeft + label.offsetWidth;
        const limit = Math.min(60, y-baseline-5);
        const elbow = Math.max(x-limit, Math.min(x+limit, end));
        const knee = baseline + Math.abs(x-elbow);
        leader.setAttribute('d',`M3 ${baseline}H${Math.max(end,elbow)}M${elbow} ${baseline}L${x} ${knee}V${y}`);
        hud.style.opacity = view.fade;
        return place;
      }
      hud.hidden = true;
    };
  }

  // The data script also works when index.html is opened from the filesystem.
  async function loadModel() {
    const script = document.createElement('script');
    script.src = 'assets/zurich.js';
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    script.remove();
    const raw = atob(script.mesh);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    const [count, length] = new Uint32Array(buffer, 0, 2);
    const data = new Int16Array(buffer, 8);
    let offset = 0;
    function unpack(array, start = 0, step = 1) {
      let sum = 0;
      for (let i = start; i < array.length; i += step) array[i] = (sum += data[offset++]);
    }
    const positions = new Int16Array(count * 3);
    for (let i = 0; i < 3; i++) unpack(positions, i, 3);
    const indices = new Uint32Array(length);
    unpack(indices);
    const heights = new Int16Array(grid * grid);
    for (let y = 0; y < grid; y++) unpack(heights.subarray(y * grid, (y + 1) * grid));
    return { positions, indices, heights, cover: new Uint8Array(buffer, 8 + offset * 2) };
  }

  // Clip the terrain to a disc and close its cut edge with a vertical skirt.
  function terrain(heights) {
    const positions = [], indices = [];
    const last = grid - 1;
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const i = y * grid + x;
        positions.push((2*x/last-1)*radius*4, (2*y/last-1)*radius*4, heights[i]);
        if (x && y) indices.push(i-grid-1, i-grid, i, i-grid-1, i, i-1);
      }
    }
    const topCount = indices.length;
    for (let i = 0; i <= 512; i++) {
      const angle = i * Math.PI / 256;
      const x = Math.cos(angle), y = Math.sin(angle);
      const h = heights[Math.round((y+1)*last/2)*grid + Math.round((x+1)*last/2)];
      const n = positions.length / 3;
      positions.push(x*radius*4, y*radius*4, h+3, x*radius*4, y*radius*4, -248);
      if (i) indices.push(n-2, n-1, n, n, n-1, n+1);
    }
    return { positions: new Int16Array(positions), indices: new Uint32Array(indices), topCount };
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    uniform vec4 rotation;
    uniform vec2 scale;
    uniform highp int layer;
    uniform vec2 pixel;
    out vec3 point;
    void main() {
      point = position * 0.25;
      vec2 p = mat2(rotation.x, rotation.y, -rotation.y, rotation.x) * point.xy;
      float z = point.z * ${elevationScale};
      gl_Position = vec4(vec2(p.x, p.y*rotation.w + z*rotation.z)*scale,
                         (p.y*rotation.z - z*rotation.w)/2000., 1.);
      if (layer == 4) {
        // Offset copies of the silhouette behind the building for a soft edge.
        float angle = float(gl_InstanceID) * 1.04719755;
        float spread = gl_InstanceID < 6 ? 1. : 2.25;
        gl_Position.xy += vec2(cos(angle), sin(angle)) * pixel * spread;
        gl_Position.z = .96 + .01 * spread;
      }
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec3 point;
    uniform highp int layer;
    uniform sampler2D land;
    out vec4 color;
    void main() {
      if (layer == 4) {
        color = vec4(.04, 1., .01, 1.);
        return;
      }
      vec3 normal = normalize(cross(dFdx(point),dFdy(point)));
      vec2 uv = point.xy / 2360. + 0.5;
      float surface = texture(land, uv).r;
      float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))) - .5;
      if (layer != 1 && length(point.xy) > 1180.) discard;
      float ink;
      if (layer == 0) {
        ink = surface;
      } else if (layer == 1) {
        float stripe = smoothstep(.88,1.,cos((point.z+62.)*.32 + grain*.45));
        ink = .20 + stripe*.32;
      } else {
        float light = dot(normal, normalize(vec3(-.65,-.32,.85)));
        float roof = smoothstep(.12,.75,normal.z);
        ink = mix(.32,.64,roof) + max(0.,light)*.43;
      }
      color = vec4(vec3(ink + grain*.07),1.);
      if (layer == 3) {
        // Bright phosphor on lit roofs, deeper green on the facades.
        float scan = cos(gl_FragCoord.y * 1.5707963);
        vec3 green = mix(vec3(.015,.68,.07), vec3(.44,1.14,.16), smoothstep(.3,1.05,ink));
        color.rgb = green * (1. + scan*.16 + grain*.14);
      }
    }`;

  function renderer(gl, model) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const rotation = gl.getUniformLocation(program, 'rotation');
    const scale = gl.getUniformLocation(program, 'scale');
    const pixel = gl.getUniformLocation(program, 'pixel');
    const layer = gl.getUniformLocation(program, 'layer');

    // Decode the survey's land-cover classes before mipmapping the streets and water.
    const pixels = model.cover.map(v => v > 230 ? 225 : v > 190 ? 47 : v*1.26 + 6);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 2048, 2048, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
    gl.generateMipmap(gl.TEXTURE_2D);

    function mesh({positions, indices}) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      return (id, start = 0, count = indices.length - start) => {
        gl.uniform1i(layer, id);
        gl.bindVertexArray(vao);
        if (id === 4) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4, 12);
        else gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4);
      };
    }
    const ground = terrain(model.heights);
    const drawGround = mesh(ground);
    const drawBuildings = mesh(model);
    const overlay = landmarkOverlay();
    return view => {
      const {yaw, tilt, zoom} = view;
      const c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(rotation, c, s, ct, st);
      // Keep the far edge in view as the camera tilts overhead.
      const fit = Math.min(.955, canvas.height / canvas.width / (st + .15 * ct));
      const size = fit * zoom / radius;
      gl.uniform2f(scale, size, size * canvas.width / canvas.height);
      drawGround(0, 0, ground.topCount);
      drawGround(1, ground.topCount);
      drawBuildings(2);
      const place = overlay(view, c, s, ct, st, size);
      if (!place || !view.fade) return;
      // Draw the selected structure as a HUD layer, even behind taller neighbours.
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      gl.blendColor(0, 0, 0, view.fade);
      for (const [first, count] of place.parts) drawBuildings(3, first, count);
      gl.uniform2f(pixel, 2/canvas.clientWidth, 2/canvas.clientHeight);
      gl.blendColor(0, 0, 0, .28 * view.fade);
      for (const [first, count] of place.parts) drawBuildings(4, first, count);
      gl.disable(gl.BLEND);
    };
  }

  function controls(draw) {
    const start = {yaw: .42, tilt: .53, zoom: 1, index: 0, elapsed: 500, fade: 1};
    const view = {...start};
    const minus = city.querySelector('[data-action=out]');
    const plus = city.querySelector('[data-action=in]');
    const toggle = city.querySelector('[data-action=rotate]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const speed = 2 * Math.PI / 120000; // One turn in two minutes.
    let drag, frame, resumeTimer;
    let visible = false, rotating = !motion.matches, lastTime = null;

    function schedule() {
      if (frame == null && visible && !document.hidden && !stage.hidden) {
        frame = requestAnimationFrame(render);
      }
    }
    function render(time) {
      frame = null;
      if (!visible || document.hidden || stage.hidden) return;
      view.fade = 1;
      if (rotating && !drag && !resumeTimer) {
        schedule();
        // Cap automatic redraws at about 30 fps. Dragging stays at display speed.
        if (lastTime !== null) {
          const elapsed = time - lastTime;
          if (elapsed < 32) return;
          view.yaw += speed * Math.min(elapsed, 100);
          view.elapsed += elapsed;
          if (view.elapsed >= dwell) {
            view.index = (view.index+1) % landmarks.length;
            view.elapsed %= dwell;
          }
          if (!motion.matches) view.fade = Math.min(1, view.elapsed/500, (dwell-view.elapsed)/500);
        }
        lastTime = time;
      }
      draw(view);
    }
    function restartClock() {
      lastTime = null;
      schedule();
    }
    function setRotation(on) {
      rotating = on;
      view.elapsed = 500;
      clearTimeout(resumeTimer);
      resumeTimer = null;
      toggle.title = on ? 'Pause rotation' : 'Start rotation';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.querySelector('path').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M7 5l12 7-12 7z');
      restartClock();
    }
    function pauseAfterInput() {
      if (!rotating) return;
      view.elapsed = 500;
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        restartClock();
      }, 3000);
    }
    setRotation(rotating);
    motion.addEventListener('change', () => setRotation(!motion.matches));
    document.addEventListener('visibilitychange', restartClock);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restartClock();
    }).observe(canvas);

    function update() {
      view.tilt = Math.min(1.48, Math.max(.13, view.tilt));
      view.zoom = Math.min(5, Math.max(.8, view.zoom));
      minus.disabled = view.zoom <= .8;
      plus.disabled = view.zoom >= 5;
      if (!drag) pauseAfterInput();
      schedule();
    }
    function action(name) {
      if (name === 'rotate') return setRotation(!rotating);
      if (name === 'left') view.yaw -= .16;
      if (name === 'right') view.yaw += .16;
      if (name === 'up') view.tilt += .09;
      if (name === 'down') view.tilt -= .09;
      if (name === 'reset') Object.assign(view, start);
      if (name === 'in') view.zoom *= 1.35;
      if (name === 'out') view.zoom /= 1.35;
      update();
    }
    stage.querySelector('.landmark-name').addEventListener('click', () => {
      view.index = (view.index+1) % landmarks.length;
      view.elapsed = 500;
      restartClock();
    });
    toolbar.querySelectorAll('button').forEach(button =>
      button.addEventListener('click', () => action(button.dataset.action)));
    canvas.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = {x:e.clientX, y:e.clientY, yaw:view.yaw, tilt:view.tilt};
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      view.yaw = drag.yaw + (e.clientX-drag.x)*5/canvas.clientWidth;
      view.tilt = drag.tilt + (e.clientY-drag.y)*2/canvas.clientHeight;
      update();
    });
    canvas.addEventListener('lostpointercapture', () => {
      drag = null;
      pauseAfterInput();
    });
    const keys = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      '+': 'in', '=': 'in', '-': 'out', Home: 'reset', '0': 'reset'
    };
    canvas.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || !keys[e.key]) return;
      e.preventDefault();
      action(keys[e.key]);
    });
    canvas.addEventListener('focus', () => {
      if (canvas.matches(':focus-visible')) hint.textContent = 'Arrow keys to rotate';
    });
    canvas.addEventListener('blur', () => { hint.textContent = 'Drag to rotate' });
    new ResizeObserver(() => {
      const ratio = Math.max(2, Math.min(3, window.devicePixelRatio));
      canvas.width = Math.round(canvas.clientWidth*ratio);
      canvas.height = Math.round(canvas.clientHeight*ratio);
      restartClock();
    }).observe(canvas);
  }

  async function init() {
    const gl = canvas.getContext('webgl2', {antialias: true, alpha: true});
    if (!gl) throw Error('WebGL 2 is unavailable');
    const model = await loadModel();
    let draw = renderer(gl, model);
    function showInteractive(active) {
      poster.hidden = active;
      stage.hidden = toolbar.hidden = !active;
    }
    controls(view => draw(view));
    showInteractive(true);
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      showInteractive(false);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      draw = renderer(gl, model);
      showInteractive(true);
      city.querySelector('[data-action=reset]').click();
    });
  }

  if (!window.IntersectionObserver || !window.DecompressionStream) return;
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    init().catch(error => {
      poster.hidden = false;
      stage.hidden = toolbar.hidden = true;
      console.warn('Unable to show Zürich', error);
    });
  }, {rootMargin: '650px'});
  observer.observe(city);
})();
