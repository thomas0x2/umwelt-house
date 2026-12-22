// The marker at the edge of the vision page: it says which chapter you are in,
// and a click on a numeral goes there. The chapters come from the outline.
(() => {
  const marker = document.querySelector('.where');
  const chapters = Array.from(document.querySelectorAll('.outline a'), (link) => {
    const entry = document.createElement('a');
    const [roman, name] = ['span', 'span'].map((tag) => document.createElement(tag));
    entry.href = link.hash;
    roman.textContent = link.querySelector('.roman').textContent;
    name.className = 'name';
    name.textContent = link.querySelector('strong').textContent;
    entry.append(roman, name);
    entry.title = name.textContent;
    marker.append(entry);
    return { entry, section: document.querySelector(link.hash) };
  });

  let last;
  function mark(current) {
    if (current === last) return;
    last = current;
    marker.hidden = !current; // the opening and the outline come before the first chapter
    for (const chapter of chapters) {
      if (chapter === current) chapter.entry.setAttribute('aria-current', 'true');
      else chapter.entry.removeAttribute('aria-current');
    }
  }
  function follow() {
    const slide = window.presentation?.slide();
    mark(chapters.findLast(({ section }) => (slide
      ? section === slide || section.compareDocumentPosition(slide) & Node.DOCUMENT_POSITION_FOLLOWING
      : section.getBoundingClientRect().top <= innerHeight / 2)));
  }
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  document.addEventListener('slidechange', follow);
  follow();

  // In presentation mode the other sections are hidden, so a jump opens a slide
  document.addEventListener('click', (event) => {
    const link = event.target.closest('.where a, .outline a');
    if (link && window.presentation?.slide()) {
      event.preventDefault();
      link.blur();
      window.presentation.open(document.querySelector(link.hash));
    }
  });
})();
