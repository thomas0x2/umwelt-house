// The tech tree on the vision page, drawn as the page scrolls.
// One T-shaped person comes first: the bar is their reach, the stem their own
// field. Twelve of them close their bars into a circle, the stems grow outwards
// into the arms of the tree, and then people connect the arms in green.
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
  const LEVELS = [178, 246, 312, 374]; // distance of each row of nodes
  const SPREAD = [[0], [-6.5, 6.5], [-10, -3.4, 3.4, 10], [-11.6, -7, -1.8, 3.4, 8.8]];
  const PARENT = [[], [0, 0], [0, 0, 1, 1], [0, 1, 1, 2, 3]];
  const REACH = 424; // nodes that open only where two arms meet
  const EDGE = 470; // where the names of the fields stand
  // When each part of the story starts, as a share of the way through the section
  const STARTS = [0, .2, .44, .68];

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
      angle: angle + offset + (row > 1 ? (noise(i, row, n) - .5) * 2 : 0),
      radius: LEVELS[row] + (row ? (noise(n, i, row) - .5) * 20 : 0),
    })));
    return { name, angle, rows, turn: ((i - 6 + 12) % 12) };
  });
  // The first T hangs at the bottom. The others join on both sides in turn.
  for (const arm of arms) arm.order = arm.turn === 0 ? 0 : arm.turn <= 6 ? arm.turn * 2 - 1 : (12 - arm.turn) * 2;

  // Places that open where two neighbouring arms meet, and links through the middle
  const meetings = [0, 1, 3, 4, 6, 7, 9, 10].map((i) => ({ left: arms[i], right: arms[(i + 1) % 12], angle: i * 30 + 15 }));
  const crossings = [[0, 5], [2, 9], [4, 10], [7, 1], [11, 6]].map(([a, b], i) => ({ from: arms[a].rows[0][0], to: arms[b].rows[0][0], bend: i % 2 ? 26 : -26 }));

  let unit = 1; // screen pixels in one drawing unit

  // Draws the first share of a line through points
  function trace(points, share, width, color, alpha = 1) {
    if (share <= 0 || alpha <= 0) return;
    const end = share * (points.length - 1);
    context.beginPath();
    context.moveTo(...points[0]);
    for (let i = 1; i <= Math.floor(end); i++) context.lineTo(...points[i]);
    const last = Math.floor(end);
    if (last < points.length - 1) {
      const [a, b] = [points[last], points[last + 1]];
      context.lineTo(mix(a[0], b[0], end - last), mix(a[1], b[1], end - last));
    }
    context.lineWidth = width / unit;
    context.strokeStyle = color;
    context.globalAlpha = alpha;
    context.stroke();
    context.globalAlpha = 1;
  }
  const sample = (count, point) => Array.from({ length: count + 1 }, (_, i) => point(i / count));
  // A branch leaves its node straight outwards and then swings to its own angle
  const branch = (a, b) => sample(14, (t) => at(mix(a.angle, b.angle, ease(t)), mix(a.radius, b.radius, t)));

  function node({ angle, radius }, size, grown, color) {
    if (grown <= 0) return;
    context.beginPath();
    context.arc(...at(angle, radius), size * grown, 0, Math.PI * 2);
    context.fillStyle = color === GREEN ? GREEN : BLACK;
    context.fill();
    context.lineWidth = 1.3 / unit;
    context.strokeStyle = color;
    context.stroke();
  }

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
    const out = part(p, .14, .42); // the view moves back from one T to the whole circle
    unit = fit * mix(3.3, 1, out);
    const pixel = width / canvas.clientWidth; // device pixels in a CSS pixel
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    context.setTransform(unit, 0, 0, unit, width / 2, height / 2 - mix(RING + 38, 0, out) * unit);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    const line = (w) => w * pixel;
    const bold = line(mix(5, 3, out));

    // Links through the middle lie under everything else
    crossings.forEach(({ from, to, bend }, i) => {
      const [a, b] = [at(from.angle, from.radius), at(to.angle, to.radius)];
      const [x, y] = at(from.angle + 90, bend);
      const points = sample(40, (t) => [
        (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0],
        (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * y + t * t * b[1],
      ]);
      trace(points, part(p, .8 + i * .018, .89 + i * .018), line(1.5), GREEN, .9);
    });

    for (const arm of arms) {
      const start = arm.order ? .18 + arm.order * .015 : -.02;
      const joined = part(p, start, start + (arm.order ? .07 : .1));
      if (joined <= 0) continue;
      const slide = arm.order ? (1 - joined) * 46 : 0;
      // The first bar is straight, as in the letter T, and bends into the circle
      const bent = arm.order ? 1 : part(p, .16, .34);
      const half = mix(12.6, 15, part(p, .34, .42));
      const middle = at(arm.angle, RING + slide);
      for (const side of [-1, 1]) {
        const bar = sample(10, (t) => {
          const round = at(arm.angle + side * half * t, RING + slide);
          const flat = at(arm.angle + side * 90, RING * Math.sin(half * Math.PI / 180) * t);
          return [mix(middle[0] + flat[0], round[0], bent), mix(middle[1] + flat[1], round[1], bent)];
        });
        trace(bar, arm.order ? joined : part(p, .05, .13), bold, WHITE, joined);
      }
      const trunk = sample(6, (t) => at(arm.angle, mix(RING, arm.rows[0][0].radius, t) + slide));
      trace(trunk, joined, bold, WHITE, joined);
    }

    // The arms grow row by row
    const lag = (i, n) => noise(i, n, 9) * .03;
    arms.forEach((arm, i) => {
      for (let row = 1; row < arm.rows.length; row++) {
        const from = .42 + (row - 1) * .07;
        arm.rows[row].forEach((to, n) => {
          const parent = arm.rows[row - 1][PARENT[row][n]];
          trace(branch(parent, to), part(p, from + lag(i, n), from + .08 + lag(i, n)), line(1.4), WHITE, .85);
        });
      }
    });

    // Where two arms meet, a new place opens
    meetings.forEach(({ left, right, angle }, i) => {
      const from = .68 + i * .016;
      const place = { angle, radius: REACH };
      const [a, b] = [left.rows[3][4], right.rows[3][0]];
      trace(branch(a, place), part(p, from, from + .06), line(1.8), GREEN);
      trace(branch(b, place), part(p, from, from + .06), line(1.8), GREEN);
      const [c, d] = [left.rows[2][3], right.rows[2][0]];
      if (i % 2) trace(sample(12, (t) => at(mix(c.angle, d.angle + (d.angle < c.angle ? 360 : 0), t), mix(c.radius, d.radius, t))), part(p, from + .05, from + .1), line(1.8), GREEN);
      node(place, 9, part(p, from + .05, from + .09), GREEN);
    });

    arms.forEach((arm, i) => {
      arm.rows.forEach((nodes, row) => nodes.forEach((place, n) => {
        const from = row ? .42 + (row - 1) * .07 + .06 + lag(i, n) : .43;
        node(place, [7, 5.4, 4.6, 3.8][row], part(p, from, from + .04), WHITE);
      }));
      // Names keep a readable size on phones by taking more room there
      name(arm, part(p, .6, .68), Math.max(14, 10.5 * pixel / unit, Math.min(17, 13 * pixel / unit)));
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
