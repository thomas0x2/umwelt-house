// The spark on the vision page grows out of its centre while the reader scrolls
// down to it. In a presentation, where nobody scrolls, it grows once when its
// slide opens. assets/spark-growth.webp says when each point of the picture
// appears, from black (first) to white (last).
(() => {
  const picture = document.querySelector('.spark');
  if (!picture || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const slide = picture.closest('.screen');
  const root = document.documentElement;
  const SECONDS = 2.6; // in a presentation
  const SOFT = 6; // how gently a tip fades in, in steps of the growth map
  const LAST = 255 + SOFT;

  const canvas = document.createElement('canvas');
  canvas.className = picture.className;
  canvas.width = picture.getAttribute('width');
  canvas.height = picture.getAttribute('height');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', picture.alt);
  const context = canvas.getContext('2d');
  picture.replaceWith(canvas);

  let shown; // the pixels on the canvas
  let full; // how visible each pixel is in the finished picture
  let order; // the visible pixels, first to appear first
  let starts; // where each step of the growth map begins in "order"
  let grown = 0; // 0 to 1
  let drawn = 0; // the same in steps of the map
  let opened = 0; // when the slide opened in a presentation
  let running = false;
  let before = 0;

  const presenting = () => root.classList.contains('presenting') && slide.classList.contains('shown');

  async function load() {
    const [spark, growth] = await Promise.all([picture.getAttribute('src'), 'assets/spark-growth.webp'].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      context.clearRect(0, 0, canvas.width, canvas.height);
      return pixels;
    }));
    const count = canvas.width * canvas.height;
    full = new Uint8Array(count);
    starts = new Uint32Array(257);
    for (let i = 0; i < count; i++) {
      full[i] = spark.data[i * 4 + 3];
      if (full[i]) starts[growth.data[i * 4] + 1]++;
      spark.data[i * 4 + 3] = 0;
    }
    for (let step = 0; step < 256; step++) starts[step + 1] += starts[step];
    order = new Uint32Array(starts[256]);
    const next = starts.slice();
    for (let i = 0; i < count; i++) if (full[i]) order[next[growth.data[i * 4]]++] = i;
    shown = spark;
  }

  // Only touches the points that appear or disappear between two moments
  function draw(to) {
    const first = Math.max(0, Math.floor(Math.min(drawn, to)) - SOFT);
    const last = Math.min(255, Math.ceil(Math.max(drawn, to)));
    for (let step = first; step <= last; step++) {
      const visible = Math.min(1, Math.max(0, (to - step) / SOFT));
      for (let k = starts[step]; k < starts[step + 1]; k++) shown.data[order[k] * 4 + 3] = full[order[k]] * visible;
    }
    drawn = to;
    context.putImageData(shown, 0, 0);
  }

  // Begins as the spark comes in from below and is done just before the middle
  function goal() {
    const box = canvas.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    return Math.min(1, Math.max(0, (innerHeight * 1.05 - middle) / (innerHeight * .45)));
  }

  function frame(now) {
    const passed = Math.min(.05, (now - before) / 1000);
    before = now;
    let done;
    if (presenting()) {
      const part = Math.min(1, (now - opened) / 1000 / SECONDS);
      grown = 1 - (1 - part) ** 2;
      done = part === 1;
    } else {
      const to = goal();
      grown += (to - grown) * (1 - Math.exp(-passed * 9));
      done = Math.abs(to - grown) < .002;
      if (done) grown = to;
    }
    if (grown * LAST !== drawn) draw(grown * LAST);
    if (done) running = false;
    else requestAnimationFrame(frame);
  }
  function run() {
    if (running || !shown || !canvas.offsetParent) return;
    running = true;
    before = performance.now();
    requestAnimationFrame(frame);
  }
  function open() {
    if (presenting()) opened = performance.now();
    run();
  }

  load().then(() => {
    let was = presenting();
    new MutationObserver(() => {
      if (presenting() !== was) { was = !was; open(); }
    }).observe(slide, { attributeFilter: ['class'] });
    window.addEventListener('scroll', run, { passive: true });
    window.addEventListener('resize', run);
    open();
  }).catch(() => canvas.replaceWith(picture)); // the finished picture, as without this script
})();
