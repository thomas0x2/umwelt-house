// What each of the twelve notices about the tram. Music is also written into
// index.html, house.html and pitch.html, so change it there too. The names also
// label the numerals of the clock on these pages.
const MAJORS = [
[
"Mathematics",
"A queue. A few seconds lost at each door add up, until two trams that left apart arrive together."
],
[
"Fine art",
"Forty faces lit from below by forty screens. Nobody posed, and the composition is already there."
],
[
"Biology",
"A crowded ant trail. Except that the ants keep moving, and nobody is directing them."
],
[
"Architecture",
"A room that moves. Watch where people choose to stand and you learn where the plan is wrong."
],
[
"Computer science",
"A shared resource with no lock. It works until two people reach for the same pole."
],
[
"Music",
"A score. Rails, doors, the chime, half of a phone call. The rests fall at the stops."
],
[
"Economics",
"A price problem. The ride costs the same at noon and at six, so at six people pay in elbows."
],
[
"Film",
"One long take. Everybody gets on in the middle of their own story."
],
[
"Physics",
"A gas turning into a liquid. Past a certain density you move only when the crowd moves."
],
[
"Philosophy",
"A small society with an unwritten law about seats. Who wrote it, and why does it hold?"
],
[
"Mechanical engineering",
"A mass that changes at every stop. The brakes should feel the same, empty or full."
],
[
"Environmental science",
"The cars that are not there. The biggest effect of the tram is the part you cannot photograph."
]
];

const all = (selector) => Array.from(document.querySelectorAll(selector));
const byId = (id) => document.getElementById(id);

// Twelve people look at the same tram
const points = MAJORS.map((_, i) => {
  const angle = (Math.PI * (i + 1)) / 6; // as on a clock, with the twelfth on top
  return [400 + 270 * Math.sin(angle), 400 - 270 * Math.cos(angle)];
});
const nodes = all('.node');

function pickMajor(picked) {
  nodes.forEach((node, i) => {
    node.classList.toggle('selected', i === picked);
    node.setAttribute('aria-pressed', i === picked);
  });
  const [x, y] = points[picked];
  byId('rays').setAttribute('d', points
    .filter((_, i) => i !== picked)
    .map(([a, b]) => `M${x.toFixed(1)} ${y.toFixed(1)}L${a.toFixed(1)} ${b.toFixed(1)}`)
    .join(' '));
  byId('major-name').textContent = MAJORS[picked][0];
  byId('major-sees').textContent = MAJORS[picked][1];
}
nodes.forEach((node, i) => node.addEventListener('click', () => pickMajor(i)));

// The logo shrinks gradually over the first stretch of scrolling. Only
// index.html and house.html have it; pitch.html uses this file for the tram alone.
const SHRINK_OVER = 700; // pixels
const brand = document.querySelector('.brand');
function shrinkLogo() {
  const done = Math.min(1, Math.max(0, window.scrollY / SHRINK_OVER));
  brand.style.setProperty('--shrink', done.toFixed(4));
}
if (brand) {
  window.addEventListener('scroll', shrinkLogo, { passive: true });
  shrinkLogo();
}
