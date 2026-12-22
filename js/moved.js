// The slides of the vision page have moved between pages. A link to a slide that
// is no longer on this page, such as pitch.html#board, goes to the page that has it.
const SLIDES = {
  'pitch-silo.html': 'silos world',
  'pitch-integrator.html': 'tram divide integrators',
  'pitch-need.html': 'claim tangled border orchestrate reasons objection therefore',
  'pitch-bet.html': 'commodity running labs tree ask',
  'pitch-platform.html': 'call board better evening test',
  'pitch-community.html': 'community ancestor question teach invite twelve hubs path',
  'pitch-house.html': 'house week place join',
  'pitch-annex.html': 'numbers more-numbers living quiet limits',
};
function followSlide() {
  const id = location.hash.slice(1);
  const page = Object.keys(SLIDES).find((name) => SLIDES[name].split(' ').includes(id));
  if (page && !location.pathname.endsWith(page)) location.replace(page + location.hash);
}
addEventListener('hashchange', followSlide);
followSlide();
