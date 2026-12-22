// Presentation mode for the vision page: each section becomes one slide.
// Start it with the Present button or the P key. A click, Space or the right
// arrow goes on, the left arrow goes back, Escape leaves.
//
// The story is spread over several pages, but opening another page would end the
// full screen. So the presentation fetches the slides of the other pages and
// runs through all of them here. Leaving it on such a slide opens its own page.
(() => {
  const root = document.documentElement;
  const main = document.querySelector('main');
  const marker = document.querySelector('.where');
  const here = main.dataset.page;
  const pages = ['pitch.html', ...Array.from(marker.children, (link) => link.getAttribute('href')), 'pitch-annex.html'];
  const annex = pages.at(-1); // comes after the talk and is not counted as part of it
  let slides = Array.from(document.querySelectorAll('.screen'));
  for (const slide of slides) slide.dataset.page = here;
  const start = document.getElementById('present');
  const bar = document.querySelector('.present-bar');
  const count = bar.querySelector('span');
  const [back, on, leave] = bar.querySelectorAll('button');
  const treeSteps = [.12, .355, .579, .779, 1]; // how far js/tree.js draws at each step
  let current = 0;
  let origin = null; // the slide from which a link led into the annex
  let step = 0; // only the tech tree has more than one
  let presenting = false;
  let idle;
  let gathering; // the other pages, once somebody presents
  let complete = false;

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
    label();
  }
  const talkLength = () => slides.filter((slide) => slide.dataset.page !== annex).length;
  function label() {
    const talk = talkLength();
    const extra = current - talk;
    count.textContent = !complete ? '' : extra < 0 ? `${current + 1} / ${talk}` : `Annex ${extra + 1} / ${slides.length - talk}`;
    back.disabled = complete && current === 0;
    on.disabled = complete && current === slides.length - 1 && step === steps() - 1;
    mark(slides[current].dataset.page);
  }
  // The marker at the edge says which chapter this is
  function mark(page) {
    marker.hidden = page === pages[0]; // the opening comes before the first chapter
    for (const link of marker.children) {
      if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }

  // Puts the slides of the other pages before and after the ones of this page
  async function gather() {
    const found = await Promise.all(pages.map(async (page) => {
      if (page === here) return null;
      const answer = await fetch(page);
      if (!answer.ok) throw new Error(`${page}: ${answer.status}`);
      return new DOMParser().parseFromString(await answer.text(), 'text/html');
    }));
    const own = slides[0];
    const scripts = [];
    found.forEach((other, i) => {
      if (!other) return;
      for (const slide of other.querySelectorAll('.screen')) {
        slide.dataset.page = pages[i];
        slide.classList.add('guest');
        slide.querySelectorAll('img[loading=lazy]').forEach((image) => { image.loading = 'eager'; });
        if (i < pages.indexOf(here)) own.before(slide);
        else main.append(slide);
      }
      for (const script of other.querySelectorAll('body script[src]')) scripts.push(script.getAttribute('src'));
    });
    const loaded = Array.from(document.scripts, (script) => script.getAttribute('src'));
    await Promise.all(scripts.filter((src) => !loaded.includes(src) && !src.includes('present.js')).map((src) => new Promise((done) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = script.onerror = done;
      document.body.append(script);
    })));
    const slide = slides[current];
    slides = Array.from(document.querySelectorAll('.screen'));
    current = slides.indexOf(slide);
    complete = true;
    if (presenting) label();
  }
  function next() {
    if (step < steps() - 1) show(current, step + 1);
    else if (current < slides.length - 1) show(current + 1);
    else if (!complete) gathering.then(next, () => turnPage(1));
  }
  function previous() {
    if (origin && slides[current].dataset.page === annex) { show(slides.indexOf(origin)); origin = null; }
    else if (step > 0) show(current, step - 1);
    else if (current > 0) show(current - 1, slides[current - 1].id === 'tree' && window.techTree ? treeSteps.length - 1 : 0);
    else if (!complete) gathering.then(previous, () => turnPage(-1));
  }
  // Only if the other pages could not be fetched: go there as a reader would
  function turnPage(by) {
    const page = pages[pages.indexOf(here) + by];
    if (page) location.href = page;
  }
  // Opens the first slide of a page, or with "#name" the slide of that name
  function open(address) {
    const [page, id] = address.split('#');
    const index = slides.findIndex((slide) => (id ? slide.id === id || slide.querySelector(`[id="${id}"]`) : slide.dataset.page === page));
    if (index >= 0) show(index);
    else gathering.then(() => open(address), () => { location.href = address; });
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
    const seen = slides.findIndex((slide) => slide.getBoundingClientRect().bottom > middle);
    const last = slides.findLastIndex((slide) => slide.dataset.page === here);
    presenting = true;
    root.classList.add('presenting');
    bar.hidden = false;
    // Hidden pictures would otherwise only load when their slide opens
    document.querySelectorAll('img[loading=lazy]').forEach((image) => { image.loading = 'eager'; });
    show(seen < 0 ? last : seen); // below the last slide there are only links
    if (!complete) {
      gathering = gather();
      gathering.catch((error) => console.warn('Presenting this page only.', error));
    }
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
    if (document.fullscreenElement) document.exitFullscreen();
    mark(here);
    const slide = slides[current];
    if (slide.dataset.page === here) slide.scrollIntoView();
    else location.href = `${slide.dataset.page}#${slide.id}`;
  }

  // While presenting, the marker, the outline and the links to and from the annex open slides instead of pages
  document.addEventListener('click', (event) => {
    const link = event.target.closest('.where a, .outline a, .to-annex');
    if (!link || !presenting) return;
    event.preventDefault();
    link.blur();
    const address = link.getAttribute('href');
    origin = address.startsWith(annex) ? slides[current] : null;
    open(address);
  });

  start.addEventListener('click', enter);
  back.addEventListener('click', previous);
  on.addEventListener('click', next);
  leave.addEventListener('click', exit);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) exit(); });
  window.addEventListener('resize', () => { if (presenting) fit(); });
  window.addEventListener('pointermove', () => { if (presenting) wake(); });
  main.addEventListener('click', (event) => {
    // Links, the train, the tangle and the models you can turn keep their own clicks
    if (presenting && !event.target.closest('a, button, canvas[tabindex], .dial, .ball')) next();
  });

  const KEYS = {
    ArrowRight: next, ArrowDown: next, PageDown: next,
    ArrowLeft: previous, ArrowUp: previous, PageUp: previous,
    Home: () => show(0), End: () => show((complete ? talkLength() : slides.length) - 1), Escape: exit,
  };
  // Listens before the 3D models do, which also use the arrow keys
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!presenting) {
      if (event.key === 'p' && start.offsetParent && !event.target.closest('input')) enter();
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
