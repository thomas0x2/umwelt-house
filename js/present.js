// Presentation mode for the vision page: each section becomes one slide.
// Start it with the Present button or the P key. A click, Space or the right
// arrow goes on, the left arrow goes back, Escape leaves.
(() => {
  const root = document.documentElement;
  const slides = Array.from(document.querySelectorAll('.screen'));
  const start = document.getElementById('present');
  const bar = document.querySelector('.present-bar');
  const count = bar.querySelector('span');
  const [back, on, leave] = bar.querySelectorAll('button');
  const treeSteps = [.12, .355, .579, .779, 1]; // how far js/tree.js draws at each step
  let current = 0;
  let step = 0; // only the tech tree has more than one
  let presenting = false;
  let idle;

  const steps = () => (slides[current].id === 'tree' && window.techTree ? treeSteps.length : 1);

  // Everything in a slide is sized in --u, so a tall slide shrinks until it fits
  function fit() {
    const slide = slides[current];
    const full = Math.min(innerWidth / 100, innerHeight * .0178);
    slide.style.minHeight = '0';
    for (let share = 1; share > .5; share -= .025) {
      slide.style.setProperty('--u', `${(full * share).toFixed(3)}px`);
      if (slide.offsetHeight <= innerHeight) break;
    }
    slide.style.minHeight = '';
  }
  function show(index, atStep = 0) {
    const changed = index !== current || !slides[index].classList.contains('shown');
    current = index;
    step = atStep;
    if (changed) {
      slides.forEach((slide, i) => slide.classList.toggle('shown', i === index));
      window.scrollTo(0, 0);
      fit();
      if (steps() > 1) window.techTree.set(atStep ? 1 : 0);
    }
    if (steps() > 1) window.techTree.play(treeSteps[step]);
    count.textContent = `${index + 1} / ${slides.length}`;
    back.disabled = index === 0;
    on.disabled = index === slides.length - 1 && step === steps() - 1;
    if (changed) document.dispatchEvent(new Event('slidechange'));
  }
  function next() {
    if (step < steps() - 1) show(current, step + 1);
    else if (current < slides.length - 1) show(current + 1);
  }
  function previous() {
    if (step > 0) show(current, step - 1);
    else if (current > 0) show(current - 1, slides[current - 1].id === 'tree' && window.techTree ? treeSteps.length - 1 : 0);
  }

  // The bar and the pointer disappear while nobody moves the mouse
  function wake() {
    root.classList.remove('idle');
    clearTimeout(idle);
    if (presenting) idle = setTimeout(() => root.classList.add('idle'), 2500);
  }
  function enter() {
    if (presenting) return;
    const middle = innerHeight / 2;
    const seen = Math.max(0, slides.findIndex((slide) => slide.getBoundingClientRect().bottom > middle));
    presenting = true;
    root.classList.add('presenting');
    bar.hidden = false;
    // Hidden pictures would otherwise only load when their slide opens
    document.querySelectorAll('img[loading=lazy]').forEach((image) => { image.loading = 'eager'; });
    show(seen);
    wake();
    root.requestFullscreen?.().catch(() => {}); // without full screen it still works in the window
  }
  function exit() {
    if (!presenting) return;
    presenting = false;
    root.classList.remove('presenting');
    bar.hidden = true;
    wake();
    slides.forEach((slide) => { slide.classList.remove('shown'); slide.style.removeProperty('--u'); });
    window.techTree?.release();
    slides[current].scrollIntoView();
    document.dispatchEvent(new Event('slidechange'));
    if (document.fullscreenElement) document.exitFullscreen();
  }

  // For js/chapters.js
  window.presentation = {
    slide: () => (presenting ? slides[current] : null),
    open: (slide) => show(slides.indexOf(slide)),
  };

  start.addEventListener('click', enter);
  back.addEventListener('click', previous);
  on.addEventListener('click', next);
  leave.addEventListener('click', exit);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) exit(); });
  window.addEventListener('resize', () => { if (presenting) fit(); });
  window.addEventListener('pointermove', () => { if (presenting) wake(); });
  document.querySelector('main').addEventListener('click', (event) => {
    // Links, the tram and the models you can turn keep their own clicks
    if (presenting && !event.target.closest('a, button, canvas[tabindex], .dial')) next();
  });

  const KEYS = {
    ArrowRight: next, ArrowDown: next, PageDown: next,
    ArrowLeft: previous, ArrowUp: previous, PageUp: previous,
    Home: () => show(0), End: () => show(slides.length - 1), Escape: exit,
  };
  // Listens before the 3D models do, which also use the arrow keys
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!presenting) {
      if (event.key === 'p' && start.offsetParent) enter();
      return;
    }
    let move = KEYS[event.key];
    if ((event.key === ' ' || event.key === 'Enter') && !event.target.closest('a, button')) move = event.shiftKey ? previous : next;
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    move();
  }, true);
})();
