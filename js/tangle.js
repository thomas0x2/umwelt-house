// The five tangled problems on the vision page. Each ball can be pulled with the
// mouse or a finger. The threads go taut and hold it back, the other balls are
// dragged along a little, and everything springs back when it is let go.
(() => {
  const drawing = document.querySelector('.tangle');
  const threadPath = drawing.querySelector('.line-art');
  const atRest = threadPath.getAttribute('d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const REACH = 120; // the threads never let a ball get further than this
  const ALONG = .2; // how much of a pull the other balls feel

  const balls = Array.from(drawing.querySelectorAll('circle'), (circle) => {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const parts = [circle, circle.nextElementSibling, circle.nextElementSibling.nextElementSibling];
    circle.before(group);
    group.append(...parts);
    group.classList.add('ball');
    return { group, x: +circle.getAttribute('cx'), y: +circle.getAttribute('cy'), dx: 0, dy: 0, vx: 0, vy: 0 };
  });
  const nearest = (x, y) => balls.reduce((best, ball) => (
    Math.hypot(ball.x - x, ball.y - y) < Math.hypot(best.x - x, best.y - y) ? ball : best));
  // Every thread is one curve from the middle of a ball to the middle of another.
  // "bow" is how curved it is: 1 as drawn, 0 straight.
  const threads = atRest.match(/M[^M]+/g).map((piece) => {
    const [ax, ay, bx, by, cx, cy, ex, ey] = piece.match(/-?[\d.]+/g).map(Number);
    const [from, to] = [nearest(ax, ay), nearest(ex, ey)];
    return { from, to, near: [bx, by], far: [cx, cy], length: Math.hypot(ex - ax, ey - ay), bow: 1, speed: 0 };
  });

  let held = null;
  let running = false;
  let before = 0;

  function draw() {
    for (const { group, dx, dy } of balls) group.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    threadPath.setAttribute('d', threads.map(({ from, to, near, far, bow }) => {
      const [ax, ay, ex, ey] = [from.x + from.dx, from.y + from.dy, to.x + to.dx, to.y + to.dy];
      const handle = ([x, y], share) => {
        // Where the handle is on the straight line, and how far off it was drawn
        const offX = x - (from.x + (to.x - from.x) * share);
        const offY = y - (from.y + (to.y - from.y) * share);
        return `${(ax + (ex - ax) * share + offX * bow).toFixed(1)} ${(ay + (ey - ay) * share + offY * bow).toFixed(1)}`;
      };
      return `M${ax.toFixed(1)} ${ay.toFixed(1)}C${handle(near, 1 / 3)} ${handle(far, 2 / 3)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }).join(''));
  }

  function move(seconds) {
    let motion = 0;
    for (const ball of balls) {
      const [goalX, goalY] = ball === held?.ball ? [held.x, held.y] : held ? [held.x * ALONG, held.y * ALONG] : [0, 0];
      const [pull, drag] = ball === held?.ball ? [900, 48] : [240, 7];
      ball.vx += ((goalX - ball.dx) * pull - ball.vx * drag) * seconds;
      ball.vy += ((goalY - ball.dy) * pull - ball.vy * drag) * seconds;
      ball.dx += ball.vx * seconds;
      ball.dy += ball.vy * seconds;
      motion = Math.max(motion, Math.hypot(ball.vx, ball.vy) / 12, Math.hypot(ball.dx, ball.dy));
    }
    for (const thread of threads) {
      const { from, to } = thread;
      const longer = Math.hypot(to.x + to.dx - from.x - from.dx, to.y + to.dy - from.y - from.dy) - thread.length;
      const goal = Math.min(1.15, Math.max(.08, 1 - longer / 60));
      thread.speed += ((goal - thread.bow) * 700 - thread.speed * 9) * seconds;
      thread.bow += thread.speed * seconds;
      motion = Math.max(motion, Math.abs(1 - thread.bow) * 40, Math.abs(thread.speed));
    }
    return motion;
  }

  function rest() {
    running = false;
    for (const ball of balls) { ball.dx = ball.dy = ball.vx = ball.vy = 0; ball.group.removeAttribute('transform'); }
    for (const thread of threads) { thread.bow = 1; thread.speed = 0; }
    threadPath.setAttribute('d', atRest);
    drawing.classList.remove('moving');
  }
  function frame(now) {
    if (!running) return;
    // Small, even steps keep the springs steady on a slow screen
    const steps = Math.max(1, Math.round(Math.min(50, now - before) / 4));
    before = now;
    let motion = 0;
    for (let i = 0; i < steps; i++) motion = move(.004);
    if (!held && (motion < .25 || calm.matches)) { rest(); return; }
    draw();
    requestAnimationFrame(frame);
  }

  function pull(event) {
    const box = drawing.getScreenCTM();
    const [x, y] = [(event.clientX - held.startX) / box.a, (event.clientY - held.startY) / box.d];
    const far = Math.hypot(x, y) || 1;
    // Easy at first, then the threads hold it
    const allowed = REACH * (1 - Math.exp(-far / REACH));
    held.x = x / far * allowed;
    held.y = y / far * allowed;
  }
  function letGo(event) {
    if (held?.pointer === event.pointerId) held = null;
  }
  for (const ball of balls) {
    ball.group.addEventListener('pointerdown', (event) => {
      if (event.button || held) return;
      event.preventDefault();
      ball.group.setPointerCapture(event.pointerId);
      held = { ball, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, x: 0, y: 0 };
      drawing.classList.add('moving');
      if (!running) {
        running = true;
        before = performance.now();
        requestAnimationFrame(frame);
      }
    });
    // A finger on a ball pulls it, anywhere else it scrolls the page
    ball.group.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
    ball.group.addEventListener('pointermove', (event) => { if (held?.pointer === event.pointerId) pull(event); });
    ball.group.addEventListener('pointerup', letGo);
    ball.group.addEventListener('pointercancel', letGo);
    ball.group.addEventListener('lostpointercapture', letGo);
  }
})();
