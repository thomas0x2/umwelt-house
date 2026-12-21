// Content for the three interactive sections. Edit the texts here.
// The first item of FORMS and WEEKS, and Music in MAJORS, are also written
// into index.html, so change them in both places.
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
"One shared volume of warm air. Whatever one person brought on board, everyone is now breathing."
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
const WEEKS = [
{
"note": "Four problems are open. People pick the one they cannot leave alone.",
"teams": [
{
"problem": "Why is the number 11 always full at six?",
"who": "Mathematics\nEconomics\nFilm",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "How do you hear a lake getting warmer?",
"who": "Biology\nMusic\nEnvironmental science",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Where does a room keep its heat at night?",
"who": "Architecture\nPhysics\nMechanical engineering",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Who decides what gets repaired?",
"who": "Fine art\nComputer science\nPhilosophy",
"img": "url(assets/cells-3.png)",
"size": "138px"
}
]
},
{
"note": "After demo night, two problems turn out to be one. Their teams merge.",
"teams": [
{
"problem": "Why is the number 11 always full at six?",
"who": "Mathematics\nEconomics\nFilm",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Where does all the heat go?",
"who": "Biology\nMusic\nEnvironmental science\nArchitecture\nPhysics\nMechanical engineering",
"img": "url(assets/cells-6.png)",
"size": "186px"
},
{
"problem": "Who decides what gets repaired?",
"who": "Fine art\nComputer science\nPhilosophy",
"img": "url(assets/cells-3.png)",
"size": "138px"
}
]
},
{
"note": "A week later they split again, but not along the old lines.",
"teams": [
{
"problem": "Why is the number 11 always full at six?",
"who": "Mathematics\nEconomics\nFilm\nArchitecture",
"img": "url(assets/cells-4.png)",
"size": "152px"
},
{
"problem": "How do you hear a lake getting warmer?",
"who": "Biology\nMusic\nEnvironmental science\nPhysics",
"img": "url(assets/cells-4.png)",
"size": "152px"
},
{
"problem": "Who decides what gets repaired?",
"who": "Fine art\nComputer science\nPhilosophy\nMechanical engineering",
"img": "url(assets/cells-4.png)",
"size": "152px"
}
]
},
{
"note": "Somebody proposes a new problem. Two people leave their teams to take it.",
"teams": [
{
"problem": "Why is the number 11 always full at six?",
"who": "Mathematics\nEconomics\nFilm\nArchitecture",
"img": "url(assets/cells-4.png)",
"size": "152px"
},
{
"problem": "How do you hear a lake getting warmer?",
"who": "Biology\nEnvironmental science\nPhysics",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Who decides what gets repaired?",
"who": "Fine art\nComputer science\nMechanical engineering",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Where does a city keep its quiet?",
"who": "Music\nPhilosophy",
"img": "url(assets/cells-2.png)",
"size": "138px"
}
]
},
{
"note": "A new month starts. Film and Physics move out, Law and Chemistry move in.",
"teams": [
{
"problem": "Why is the number 11 always full at six?",
"who": "Mathematics\nEconomics\nArchitecture",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "How do you hear a lake getting warmer?",
"who": "Biology\nEnvironmental science\nChemistry",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Who decides what gets repaired?",
"who": "Fine art\nComputer science\nMechanical engineering",
"img": "url(assets/cells-3.png)",
"size": "138px"
},
{
"problem": "Where does a city keep its quiet?",
"who": "Music\nPhilosophy\nLaw",
"img": "url(assets/cells-3.png)",
"size": "138px"
}
]
}
];
const FORMS = [
[
"A film",
"Follow one door for an hour. Forty people get on, and each of them could have left ten minutes later."
],
[
"Code",
"A script that reads the live departures and finds the tram behind this one that is half empty."
],
[
"An algorithm",
"A rule for holding one tram for twenty seconds, so that the next three stay evenly spaced."
],
[
"A physical artifact",
"A handrail that gives people a reason to move away from the doors."
],
[
"A device",
"A small light above each door that shows which end of the tram still has room."
],
[
"An app",
"It tells you one thing: wait four minutes and you will get a seat."
],
[
"A hypothesis",
"The tram is full because the offices close together. Move one closing time and see what happens."
],
[
"A proof",
"Show that evenly spaced trams drift into bunches unless somebody steps in."
],
[
"A research paper",
"A month of door counts, a method that others can repeat, and one clear finding about what makes the tram late."
],
[
"A design",
"Floor markings that turn the crowd at the door into two lines."
],
[
"A painting",
"The tram at six, painted life-size, so you can stand in the crowd without being pushed."
],
[
"A digital artifact",
"A live map on which every tram swells as it fills up."
],
[
"Literature",
"A short story told by the seat that everyone wants."
],
[
"Something else",
"Whatever the problem asks for. If it has no name yet, bring it to demo night anyway."
]
];

const GREEN = '#4fd46a';
const WHITE = '#eef0f0';
const GREY = '#8b8f8e';

const all = (selector) => Array.from(document.querySelectorAll(selector));
const byId = (id) => document.getElementById(id);

// Twelve majors look at the same tram
const points = MAJORS.map((_, i) => {
  const angle = (Math.PI * i) / 6;
  return [400 + 270 * Math.sin(angle), 400 - 270 * Math.cos(angle)];
});
const nodes = all('.node');
const majorButtons = all('.major');

function pickMajor(picked) {
  nodes.forEach((node, i) => {
    node.classList.toggle('selected', i === picked);
  });
  majorButtons.forEach((button, i) => {
    button.setAttribute('aria-pressed', i === picked);
    button.style.color = i === picked ? GREEN : WHITE;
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
majorButtons.forEach((button, i) => button.addEventListener('click', () => pickMajor(i)));

// One problem, many kinds of solution
const formButtons = all('.form');

function pickForm(picked) {
  formButtons.forEach((button, i) => {
    button.setAttribute('aria-pressed', i === picked);
    button.style.color = i === picked ? GREEN : GREY;
  });
  byId('made').textContent = FORMS[picked][1];
}
formButtons.forEach((button, i) => button.addEventListener('click', () => pickForm(i)));

// Teams merge, split and start again
const weekButtons = all('.week');
const teamCard = (team) => `<div class="team" style="display: flex; gap: 20px"><div class="ball" style="flex: none; height: 190px; display: flex; align-items: flex-end"><div style="width: ${team.size}; aspect-ratio: 1; background: ${team.img} center / contain no-repeat"></div></div><div style="min-width: 0"><h3 style="margin: 0 0 10px; font-weight: 500; font-size: 20px; line-height: 1.3; text-wrap: balance">${team.problem}</h3><p style="margin: 0; font-size: 18px; line-height: 1.45; white-space: pre-line; color: #c3c7c6">${team.who}</p></div></div>`;

function pickWeek(picked) {
  weekButtons.forEach((button, i) => {
    button.setAttribute('aria-pressed', i === picked);
  });
  byId('note').textContent = WEEKS[picked].note;
  byId('team-list').innerHTML = WEEKS[picked].teams.map(teamCard).join('');
}
weekButtons.forEach((button, i) => button.addEventListener('click', () => pickWeek(i)));

// The floating logo gets its background once the page has moved
function markScrolled() {
  document.documentElement.classList.toggle('scrolled', window.scrollY > 24);
}
window.addEventListener('scroll', markScrolled, { passive: true });
markScrolled();
