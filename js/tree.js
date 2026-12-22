// The tech tree on the vision page, drawn as the page scrolls.
// One T-shaped person comes first: the bar is their reach, the stem their own
// field. Twelve of them close their bars into a circle, the stems grow outwards
// into the arms of the tree, scale pushes the arms further, and then the hidden
// technologies light up in green, in the gaps between the arms.
// Angles are in degrees, clockwise from the top. Lengths are in drawing units,
// with the middle of the circle at 0, 0.
(() => {
  const section = document.getElementById('tree');
  const canvas = section.querySelector('canvas');
  const captions = Array.from(section.querySelectorAll('.tree-steps li'));
  const context = canvas.getContext('2d');
  if (!context) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const FIELDS = ['Mathematics', 'Fine art', 'Biology', 'Architecture', 'Computing', 'Music',
    'Economics', 'Film', 'Physics', 'Philosophy', 'Engineering', 'Ecology'];
  const WHITE = '#eef0f0';
  const GREEN = '#4fd46a';
  const BLACK = '#0c0c0c';
  const RING = 104; // radius of the circle that the bars form
  const LEVELS = [172, 230, 284, 334, 382, 426]; // distance of each row of nodes
  const SPREAD = [[0], [-6.5, 6.5], [-10, -3.4, 3.4, 10], [-11.6, -7, -1.8, 3.4, 8.8],
    [-12.2, -9.2, -6, -1.8, 1.6, 4.8, 8.2, 11.4], [-12.4, -9.6, -5.8, -2.2, .8, 4.6, 8.4, 11.8]];
  const PARENT = [[], [0, 0], [0, 0, 1, 1], [0, 1, 1, 2, 3], [0, 0, 1, 2, 3, 3, 4, 4], [0, 1, 2, 3, 4, 5, 6, 7]];
  const EDGE = 470; // where the names of the fields stand
  // When each part of the story starts, as a share of the way through the section
  const STARTS = [0, .17, .36, .58, .78];

  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
  const part = (x, from, to) => ease((x - from) / (to - from));
  const mix = (a, b, t) => a + (b - a) * t;
  const at = (angle, radius) => [radius * Math.sin(angle * Math.PI / 180), -radius * Math.cos(angle * Math.PI / 180)];
  // The same "random" number for the same place each time
  const noise = (a, b, c) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); };

  // The tree: twelve arms, each with rows of nodes
  const arms = FIELDS.map((name, i) => {
    const angle = i * 30;
    const rows = SPREAD.map((offsets, row) => offsets.map((offset, n) => ({
      angle: angle + offset + (row > 1 ? (noise(i, row, n) - .5) * (row > 3 ? .8 : 2) : 0),
      radius: LEVELS[row] + (row ? (noise(n, i, row) - .5) * 20 : 0),
    })));
    return { name, angle, rows, turn: ((i - 6 + 12) % 12) };
  });
  // The first T hangs at the bottom. The others join on both sides in turn.
  for (const arm of arms) arm.order = arm.turn === 0 ? 0 : arm.turn <= 6 ? arm.turn * 2 - 1 : (12 - arm.turn) * 2;

  // Hidden technologies lie in the gaps between two arms, some of them near the
  // middle and long passed by. Each one is reached from the nearest branch on
  // either side, and the outer ones open branches of their own.
  const hidden = [300, 388, 262, 352, 396, 278, 372, 318, 258, 392].map((radius, n) => {
    const i = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10][n];
    const [left, right] = [arms[i], arms[(i + 1) % 12]];
    const row = Math.max(1, LEVELS.findLastIndex((level) => level < radius - 22));
    const place = { angle: i * 30 + 15, radius };
    // The last arm's right-hand neighbour starts again at 0 degrees
    const near = right.rows[row][0];
    return {
      place,
      links: [left.rows[row].at(-1), { angle: near.angle + (i === 11 ? 360 : 0), radius: near.radius }],
      twigs: radius > 340 ? [-1.5, 1.5].map((side) => ({ angle: place.angle + side, radius: radius + 44 })) : [],
    };
  });
  // Links between distant fields, through the middle
  const crossings = [[0, 5], [2, 9], [4, 10], [7, 1], [11, 6]].map(([a, b], i) => ({ from: arms[a].rows[0][0], to: arms[b].rows[0][0], bend: i % 2 ? 26 : -26 }));

  let unit = 1; // screen pixels in one drawing unit
  let dot = 1; // one CSS pixel in drawing units

  // Everything is printed: a line is a strip whose two edges wander a little, as
  // ink does on paper. The unevenness belongs to the place on the line, so it
  // stays put while the line grows.
  const grain = Array.from({ length: 1024 }, (_, i) => noise(i, 3, 7) - .5);
  const uneven = (i) => grain[i & 1023] * .7 + grain[(i >> 2) + 511 & 1023] * .7; // fine and slow together
  function strip(points, width, seed, closed) {
    const ink = new Path2D();
    const back = [];
    const last = points.length - 1;
    const rough = Math.min(width * .4, dot);
    points.forEach(([x, y], i) => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(last, i + 1)]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(a[1] - b[1]) / long, (b[0] - a[0]) / long];
      const k = closed && i === last ? 0 : i; // a ring ends where it began
      const left = width / 2 + rough * uneven(seed + k);
      const right = width / 2 + rough * uneven(seed + k + 300);
      ink.lineTo(x + nx * left, y + ny * left);
      back.push([x - nx * right, y - ny * right]);
    });
    if (closed) ink.closePath();
    back.reverse().forEach(([x, y], i) => (closed && !i ? ink.moveTo(x, y) : ink.lineTo(x, y)));
    ink.closePath();
    return ink;
  }
  // What is fully grown keeps its shape, so it is worked out only once
  let printed = new Map();
  let printedAt = 0;
  function keep(key, make) {
    if (!printed.has(key)) printed.set(key, make());
    return printed.get(key);
  }
  function print(ink, color, alpha = 1) {
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.fill(ink);
    context.globalAlpha = 1;
  }

  // Draws the first share of a line through points
  function trace(points, share, width, color, alpha = 1, key) {
    if (share <= 0 || alpha <= 0) return;
    const seed = Math.floor(noise(points.length, points.at(-1)[0], points.at(-1)[1]) * 1024);
    const shape = () => {
      const end = share * (points.length - 1);
      const last = Math.floor(end);
      const grown = points.slice(0, last + 1);
      if (last < points.length - 1) {
        const [a, b] = [points[last], points[last + 1]];
        grown.push([mix(a[0], b[0], end - last), mix(a[1], b[1], end - last)]);
      }
      return strip(grown, width / unit, seed);
    };
    print(key && share === 1 ? keep(key, shape) : shape(), color, alpha);
  }
  const sample = (count, point) => Array.from({ length: count + 1 }, (_, i) => point(i / count));
  // A branch leaves its node straight outwards and then swings to its own angle
  const branch = (a, b) => keep(`${a.angle} ${a.radius} ${b.angle} ${b.radius}`, () => sample(Math.ceil((b.radius - a.radius) / 1.6) || 1, (t) => at(mix(a.angle, b.angle, ease(t)), mix(a.radius, b.radius, t))));

  function node({ angle, radius }, size, grown, color) {
    if (grown <= 0) return;
    const seed = Math.floor(noise(angle, radius, 5) * 1024);
    const ring = () => {
      const [x, y] = at(angle, radius);
      const count = Math.ceil(size * 4);
      return strip(sample(count, (t) => [x + size * grown * Math.cos(t * Math.PI * 2), y + size * grown * Math.sin(t * Math.PI * 2)]), 1.4 * dot, seed, true);
    };
    context.beginPath();
    context.arc(...at(angle, radius), size * grown, 0, Math.PI * 2);
    context.fillStyle = color === GREEN ? GREEN : BLACK;
    context.fill();
    print(grown === 1 ? keep(`node ${angle} ${radius}`, ring) : ring(), color);
  }

  // The specks where the ink did not take. They lie still under the drawing and
  // move with it when the view moves back.
  const specks = (() => {
    const side = 256;
    const tile = document.createElement('canvas');
    tile.width = tile.height = side;
    const paint = tile.getContext('2d');
    const image = paint.createImageData(side, side);
    // Soft noise that repeats at the edges of the tile
    const soft = (x, y, cell, seed) => {
      const count = side / cell;
      const [u, v] = [x / cell, y / cell];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const corner = (a, b) => noise((i + a) % count, (j + b) % count, seed);
      return mix(mix(corner(0, 0), corner(1, 0), ease(u - i)), mix(corner(0, 1), corner(1, 1), ease(u - i)), ease(v - j));
    };
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const value = soft(x, y, 2, 1) * .62 + soft(x, y, 8, 2) * .38;
        image.data[(y * side + x) * 4 + 3] = 235 * clamp((value - .57) / .16);
      }
    }
    paint.putImageData(image, 0, 0);
    return context.createPattern(tile, 'repeat');
  })();

  function name(arm, shown, size) {
    if (shown <= 0) return;
    const below = arm.angle > 90 && arm.angle < 270;
    context.save();
    context.rotate(arm.angle * Math.PI / 180);
    context.translate(0, -EDGE);
    if (below) context.rotate(Math.PI);
    context.globalAlpha = shown;
    context.fillStyle = '#c3c7c6';
    context.font = `300 ${size}px 'IBM Plex Mono', 'Courier New', monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(arm.name, 0, 0);
    context.restore();
  }

  function draw(p) {
    const { width, height } = canvas;
    const fit = Math.min(width, height) / (2 * (EDGE + 16));
    const out = part(p, .12, .34); // the view moves back from one T to the whole circle
    unit = fit * mix(3.3, 1, out);
    const pixel = width / canvas.clientWidth; // device pixels in a CSS pixel
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.setTransform(unit, 0, 0, unit, width / 2, height / 2 - mix(RING + 38, 0, out) * unit);
    const line = (w) => w * pixel;
    dot = pixel / unit;
    if (printedAt !== dot) { printed = new Map(); printedAt = dot; }
    const bold = line(mix(5, 3, out));

    // Links through the middle lie under everything else
    crossings.forEach(({ from, to, bend }, i) => {
      const [a, b] = [at(from.angle, from.radius), at(to.angle, to.radius)];
      const [x, y] = at(from.angle + 90, bend);
      const points = sample(180, (t) => [
        (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0],
        (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * y + t * t * b[1],
      ]);
      trace(points, part(p, .87 + i * .015, .94 + i * .015), line(1.5), GREEN, .9);
    });

    for (const arm of arms) {
      const start = arm.order ? .15 + arm.order * .0125 : -.02;
      const joined = part(p, start, start + (arm.order ? .06 : .08));
      if (joined <= 0) continue;
      const slide = arm.order ? (1 - joined) * 46 : 0;
      // The first bar is straight, as in the letter T, and bends into the circle
      const bent = arm.order ? 1 : part(p, .13, .28);
      const half = mix(12.6, 15, part(p, .29, .35));
      const middle = at(arm.angle, RING + slide);
      for (const side of [-1, 1]) {
        const bar = sample(48, (t) => {
          const round = at(arm.angle + side * half * t, RING + slide);
          const flat = at(arm.angle + side * 90, RING * Math.sin(half * Math.PI / 180) * t);
          return [mix(middle[0] + flat[0], round[0], bent), mix(middle[1] + flat[1], round[1], bent)];
        });
        trace(bar, arm.order ? joined : part(p, .04, .11), bold, WHITE, joined);
      }
      const trunk = sample(110, (t) => at(arm.angle, mix(RING, arm.rows[0][0].radius, t) + slide));
      trace(trunk, joined, bold, WHITE, joined);
    }

    // The arms grow row by row
    const lag = (i, n) => noise(i, n, 9) * .02;
    const begins = (row) => (row > 3 ? .59 + (row - 4) * .07 : .36 + (row - 1) * .055);
    arms.forEach((arm, i) => {
      for (let row = 1; row < arm.rows.length; row++) {
        const from = begins(row);
        arm.rows[row].forEach((to, n) => {
          const parent = arm.rows[row - 1][PARENT[row][n]];
          trace(branch(parent, to), part(p, from + lag(i, n), from + .07 + lag(i, n)), line(row > 3 ? 1.25 : 1.6), WHITE, row > 3 ? .85 : 1, `${i} ${row} ${n}`);
        });
      }
    });

    // Scale sends waves outwards, and the arms move with them
    for (let i = 0; i < 3; i++) {
      const t = clamp((p - .58 - i * .045) / .11);
      if (t <= 0 || t >= 1) continue;
      const radius = mix(RING, EDGE - 22, t);
      const wave = sample(720, (turn) => at(turn * 360, radius));
      print(strip(wave, line(1.3) / unit, i * 90, true), WHITE, .6 * Math.sin(t * Math.PI));
    }

    // The hidden technologies light up in the gaps, reached from both sides
    hidden.forEach(({ place, links, twigs }, i) => {
      const from = .79 + i * .011;
      links.forEach((link) => trace(branch(link, place), part(p, from, from + .05), line(1.9), GREEN));
      twigs.forEach((twig) => {
        trace(branch(place, twig), part(p, from + .06, from + .1), line(1.5), GREEN);
        node(twig, 3.6, part(p, from + .085, from + .105), GREEN);
      });
      node(place, 9, part(p, from + .035, from + .065), GREEN);
    });

    arms.forEach((arm, i) => {
      arm.rows.forEach((nodes, row) => nodes.forEach((place, n) => {
        const from = row ? begins(row) + .05 + lag(i, n) : .355;
        node(place, [7, 5.4, 4.6, 3.8, 3, 2.6][row], part(p, from, from + .03), WHITE);
      }));
    });

    // Take out the specks
    context.save();
    context.globalCompositeOperation = 'destination-out';
    // The close view of the first T has finer specks, which fade into the others
    for (const [zoom, share] of [[3.3, 1 - out], [1, out]]) {
      if (!share) continue;
      const size = .42 * pixel / (fit * zoom);
      specks.setTransform(new DOMMatrix([size, 0, 0, size, 0, 0]));
      context.globalAlpha = share;
      context.fillStyle = specks;
      context.imageSmoothingEnabled = false;
      context.fillRect(-2 * EDGE, -2 * EDGE, 4 * EDGE, 4 * EDGE);
    }
    context.restore();

    // Names keep a readable size on phones by taking more room there
    arms.forEach((arm) => {
      name(arm, part(p, .5, .57), Math.max(14, 10.5 * pixel / unit, Math.min(17, 13 * pixel / unit)));
    });
  }

  // The drawing follows the scroll with a little delay, which smooths a mouse wheel
  let wanted = 0;
  let shown = 0;
  let running = false;
  let held = false; // in presentation mode js/present.js decides how far to draw
  let playing = 0;
  function caption(p) {
    const active = STARTS.filter((start) => p >= start).length - 1;
    captions.forEach((item, i) => item.classList.toggle('now', i === active));
  }
  function step() {
    if (held) { running = false; return; }
    shown += (wanted - shown) * .16;
    if (Math.abs(wanted - shown) < .0006) shown = wanted;
    draw(shown);
    running = shown !== wanted;
    if (running) requestAnimationFrame(step);
  }
  function follow() {
    if (calm.matches || held) return;
    const box = section.getBoundingClientRect();
    wanted = clamp(-box.top / (box.height - window.innerHeight));
    caption(wanted);
    if (!running) { running = true; requestAnimationFrame(step); }
  }
  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw(shown);
  }
  function setMotion() {
    section.classList.toggle('live', !calm.matches);
    if (held) return;
    if (calm.matches) { wanted = shown = 1; draw(1); } else follow();
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  calm.addEventListener('change', setMotion);
  document.fonts?.ready.then(() => draw(shown));
  setMotion();

  window.techTree = {
    set(p) { held = true; cancelAnimationFrame(playing); section.classList.add('live'); shown = p; draw(p); },
    // Draws on to p at the pace of someone talking, and faster on the way back
    play(p) {
      held = true;
      cancelAnimationFrame(playing);
      caption(p);
      if (calm.matches) { shown = p; draw(p); return; }
      const from = shown;
      const length = p > from ? 700 + (p - from) * 8000 : 600;
      let began;
      const frame = (now) => {
        began ??= now;
        const t = Math.min(1, (now - began) / length);
        shown = from + (p - from) * t;
        draw(shown);
        if (t < 1) playing = requestAnimationFrame(frame);
      };
      playing = requestAnimationFrame(frame);
    },
    release() { held = false; cancelAnimationFrame(playing); setMotion(); },
  };
})();
