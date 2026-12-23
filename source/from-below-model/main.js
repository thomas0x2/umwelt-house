import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { backdrop, batch, black, box, campus as campusShapes, clear, concrete, finish, glass, grass, ground as addGround, group, mesh, oak, rod, sphere, steel, white } from "./shapes.js";

// Positions are [right, away] on the first view. The camera looks along +z, so right is -x.
const GREEN = 0x4fd46a, PURPLE = 0xb45cff, BLUE = 0x6f9bff, YELLOW = 0xffe13d;
const glow = (color) => new T.MeshBasicMaterial({ color });
const lit = glow(0xffd99a), green = glow(GREEN), purple = glow(PURPLE), blue = glow(BLUE), yellow = glow(YELLOW), paper = glow(0xf4f5ef);
const facade = finish(0x7f9fb3, { metalness: 0.45, roughness: 0.22 });
const brick = finish(0xb9775a, { roughness: 0.85 });
const roof = finish(0x4a4f5b, { roughness: 0.7 });
const plaster = finish(0xf3efe4, { roughness: 0.8 });
const drum = new T.CylinderGeometry(1, 1, 1, 40);

function plinth(g, w, d, m) {
  box(g, w, 0.16, d, 0, 0, 0, finish(0x222836, { roughness: 1 }));
  if (m) for (const s of [-1, 1]) {
    box(g, w, 0.1, 0.22, 0, 0.12, (s * d) / 2, m);
    box(g, 0.22, 0.1, d, (s * w) / 2, 0.12, 0, m);
  }
}
function gable(g, w, h, d, rise, x, z, body, top) {
  box(g, w, h, d, x, 0.16, z, body);
  const s = new T.Shape([[-w / 2 - 0.4, 0], [w / 2 + 0.4, 0], [0, rise]].map((p) => new T.Vector2(...p)));
  mesh(g, new T.ExtrudeGeometry(s, { depth: d + 0.7, bevelEnabled: false }), top, x, h + 0.16, z - d / 2 - 0.35);
}
function windows(g, x, y, z, nx, ny, dx, dy, w, h, m = lit, skip = 0) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (skip && (i * 3 + j * 5) % skip === 0) continue;
    box(g, w, h, 0.08, x + (i - (nx - 1) / 2) * dx, y + j * dy, z, m);
  }
}
function tree(g, x, z, s = 1) {
  rod(g, [x, 0.1, z], [x, 1.6 * s, z], 0.14 * s, brick);
  sphere(g, 1.15 * s, x, 2.3 * s, z, grass);
}
function arch(g, x, z, w, d, h) {
  box(g, w, h, d, x, 0.16, z, steel);
  const shell = mesh(g, new T.CylinderGeometry(w / 2, w / 2, d, 24, 1, false, -Math.PI / 2, Math.PI), concrete, x, h + 0.16, z);
  shell.rotation.x = -Math.PI / 2;
  shell.scale.z = 0.55;
  for (let i = 0; i <= 6; i++) mesh(g, new T.TorusGeometry(w / 2 + 0.03, 0.12, 6, 24, Math.PI), white, x, h + 0.16, z - d / 2 + (d * i) / 6).scale.y = 0.55;
  box(g, w * 0.8, h * 0.95, 0.1, x, 0.16, z - d / 2 - 0.03, lit);
  for (let k = -2; k <= 2; k++) box(g, 0.12, h * 0.95, 0.12, x + k * w * 0.2, 0.16, z - d / 2 - 0.06, black);
}

const build = {
  oat(g) {
    plinth(g, 15, 12);
    box(g, 13, 3.2, 9.5, 0, 0.16, 0, facade);
    box(g, 7.4, 13, 6.4, 1.6, 3.3, 0.6, facade);
    for (let i = 0; i <= 8; i++) box(g, 7.8, 0.2, 6.8, 1.6, 3.3 + i * 1.6, 0.6, white);
    for (let k = -3; k <= 3; k++) box(g, 0.16, 13, 0.2, 1.6 + k * 1.2, 3.3, -2.65, white);
    windows(g, 1, 4, -2.66, 6, 8, 1.2, 1.6, 0.9, 1, lit, 4);
    box(g, 13.4, 0.22, 9.9, 0, 3.3, 0, white);
    for (let k = -5; k <= 5; k++) box(g, 0.16, 3.2, 0.2, k * 1.2, 0.16, -4.78, white);
    // Apertus: an open core on the roof
    for (const a of [0, 1.05, 2.1]) mesh(g, new T.TorusGeometry(2.1, 0.13, 8, 40), purple, 1.6, 19.4, 0.6).rotation.set(0.5, a, 0);
    sphere(g, 0.85, 1.6, 19.4, 0.6, paper);
    rod(g, [1.6, 16.3, 0.6], [1.6, 18.6, 0.6], 0.12, steel);
  },
  hangar(g) {
    plinth(g, 23, 15);
    arch(g, -5.4, 1.4, 9.6, 11, 2.4);
    arch(g, 5.4, 1.4, 9.6, 11, 2.4);
    // a rocket, a car and a robot arm from the student teams
    rod(g, [9.2, 0.2, -6.2], [9.2, 4, -6.2], 0.42, white);
    mesh(g, new T.ConeGeometry(0.42, 1.2, 16), yellow, 9.2, 4.6, -6.2);
    box(g, 1.3, 0.45, 2.6, 4.6, 0.3, -6, yellow);
    rod(g, [-5, 0.2, -6], [-5, 1.9, -6], 0.24, yellow);
    rod(g, [-5, 1.9, -6], [-3.3, 2.7, -6], 0.18, yellow);
    rod(g, [-3.3, 2.7, -6], [-2.7, 1.3, -6], 0.13, white);
  },
  eth(g) {
    // The main building: a long front, two wings and the dome
    plinth(g, 24, 15);
    box(g, 21, 5.6, 8, 0, 0.16, 1.4, plaster);
    for (const s of [-1, 1]) box(g, 5, 6.2, 11, s * 8.4, 0.16, 0.6, plaster);
    box(g, 6.6, 7.4, 10, 0, 0.16, 0.4, plaster);
    box(g, 21.6, 0.3, 8.6, 0, 5.76, 1.4, roof);
    for (const s of [-1, 1]) {
      box(g, 5.5, 0.3, 11.5, s * 8.4, 6.36, 0.6, roof);
      windows(g, s * 8.4, 1, -4.94, 3, 3, 1.45, 1.75, 0.75, 1.1);
      windows(g, s * 4.6, 1, -2.64, 2, 3, 1.3, 1.6, 0.7, 1);
    }
    for (let k = 0; k < 4; k++) rod(g, [-2.4 + k * 1.6, 0.3, -5.1], [-2.4 + k * 1.6, 6.8, -5.1], 0.28, white);
    windows(g, 0, 1, -4.64, 3, 3, 1.6, 2, 0.8, 1.3);
    box(g, 7.2, 0.6, 11, 0, 7.4, 0.2, white);
    mesh(g, drum, plaster, 0, 9.2, 1.4).scale.set(3.3, 2.6, 3.3);
    mesh(g, new T.SphereGeometry(3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), roof, 0, 10.4, 1.4);
    mesh(g, drum, white, 0, 14.3, 1.4).scale.set(0.7, 1, 0.7);
  },
  google(g) {
    // An office block with a coloured slide
    plinth(g, 16, 11);
    for (let i = 0; i < 4; i++) {
      box(g, 12, 1.7, 7, 0, 0.16 + i * 1.95, 0.8, facade);
      box(g, 12.4, 0.25, 7.4, 0, 1.86 + i * 1.95, 0.8, white);
      windows(g, 0, 0.5 + i * 1.95, -2.74, 8, 1, 1.45, 0, 1, 1.1, lit, i % 2 ? 3 : 4);
    }
    const slide = new T.CatmullRomCurve3([[4, 7.9, -3], [5.6, 6, -3.6], [2.6, 4.2, -4.2], [4.8, 2.2, -4.4], [2.4, 0.5, -4.6]].map((p) => new T.Vector3(...p)));
    mesh(g, new T.TubeGeometry(slide, 48, 0.42, 10), yellow, 0, 0, 0);
  },
  anthropic(g) {
    plinth(g, 13, 11);
    const clay = finish(0xd97757, { roughness: 0.75 });
    box(g, 8.6, 8.6, 6.8, 0, 0.16, 0.8, clay);
    box(g, 9, 0.3, 7.2, 0, 8.76, 0.8, white);
    windows(g, 0, 1, -2.64, 5, 4, 1.55, 2, 0.95, 1.35, lit, 5);
    tree(g, 5.2, -3.6, 0.8);
  },
  sph(g) {
    // The old boiler house with its glass top floor
    plinth(g, 17, 13);
    box(g, 13, 7.6, 9, 0, 0.16, 0.6, brick);
    windows(g, 0, 1.2, -3.95, 6, 1, 2, 0, 1.15, 5.4);
    box(g, 13.5, 0.25, 9.5, 0, 7.7, 0.6, white);
    box(g, 11.4, 2.2, 7.6, 0, 7.9, 0.6, facade);
    box(g, 12, 0.2, 8.2, 0, 10.1, 0.6, white);
    rod(g, [-5.2, 0.2, 5.6], [-5.2, 16, 5.6], 0.72, brick);
    rod(g, [-5.2, 15.4, 5.6], [-5.2, 16.2, 5.6], 0.86, white);
  },
  jfloor(g) {
    // One lit floor among others
    plinth(g, 12, 10);
    for (let i = 0; i < 4; i++) {
      for (let k = -4; k <= 4; k++) box(g, 0.12, 1.75, 0.12, k * 1.1, 0.2 + i * 2, -3.54, i === 2 ? black : white);
      box(g, 9, 1.75, 7, 0, 0.2 + i * 2, 0, i === 2 ? lit : facade);
      box(g, 9.5, 0.25, 7.5, 0, 1.95 + i * 2, 0, white);
    }
  },
  pluto(g) {
    plinth(g, 13, 11);
    gable(g, 7, 4.8, 6.4, 3.2, 0.6, 0.6, plaster, roof);
    windows(g, 0.6, 1, -2.66, 3, 2, 2, 2.1, 1, 1.25);
    windows(g, 0.6, 5.4, -2.98, 1, 1, 0, 0, 0.9, 0.9);
    tree(g, -4.6, -2.4);
    tree(g, -4.9, 2.4, 0.8);
  },
  club(g) {
    // The 24 x 17 m floor from the space plan, with the roof off
    plinth(g, 24, 17, purple);
    box(g, 23.4, 0.12, 16.4, 0, 0.16, 0, concrete);
    for (const [w, d, x, z] of [[24, 0.12, 0, 8.3], [0.12, 16.6, 11.9, 0], [0.12, 16.6, -11.9, 0], [0.1, 9, -2.4, 3.6]]) {
      box(g, w, 3.2, d, x, 0.2, z, clear);
      box(g, w, 0.16, d + 0.1, x, 3.4, z, white);
    }
    for (let i = 0; i <= 8; i++) box(g, 0.14, 3.2, 0.14, -11.9 + i * 2.975, 0.2, 8.3, white);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
      const x = 1 + k * 1.75, z = -5 + r * 3.8;
      box(g, 1.6, 0.12, 1.5, x, 1, z, oak);
      box(g, 0.8, 0.6, 0.06, x, 1.2, z + 0.2, purple);
      sphere(g, 0.32, x, 1.3, z - 1.2, black);
    }
    for (const [x, z] of [[-9, 5.6], [-5.4, 5.6], [-9, 1.6], [-5.4, 1.6]]) {
      box(g, 2.3, 0.7, 1.6, x, 0.2, z, black);
      rod(g, [x, 0.9, z], [x, 2.2, z], 0.17, paper);
      rod(g, [x, 2.2, z], [x + 1, 2.8, z], 0.13, purple);
      rod(g, [x + 1, 2.8, z], [x + 1.25, 1.7, z], 0.1, paper);
    }
    for (let k = 0; k < 4; k++) box(g, 1.6, 1.2, 1.1, -10 + k * 2.1, 0.2, -5.4, white);
  },
  umwelt(g) {
    // A town house with a lit hall, wings and a garden
    plinth(g, 24, 17, green);
    gable(g, 8.6, 9.6, 8, 5.2, 0, 2.4, plaster, roof);
    gable(g, 6, 5.8, 7, 3, -7.4, 2.8, plaster, roof);
    gable(g, 6, 5.8, 7, 3, 7.4, 2.8, plaster, roof);
    windows(g, 0, 3.7, -1.66, 4, 3, 1.9, 2, 1, 1.4, lit, 7);
    box(g, 6.6, 2.5, 0.1, 0, 0.3, -1.68, green);
    for (let k = -1; k <= 1; k++) box(g, 0.16, 2.5, 0.14, k * 1.65, 0.3, -1.72, black);
    for (const s of [-1, 1]) windows(g, s * 7.4, 1.2, -0.76, 2, 2, 2.3, 2.3, 1.1, 1.5);
    mesh(g, new T.TorusGeometry(1.25, 0.12, 8, 40), green, 0, 11.7, -2.05);
    box(g, 22, 0.08, 5.6, 0, 0.16, -5.2, grass);
    // one round table: a question, people from different fields
    mesh(g, drum, oak, 0, 1, -5).scale.set(1.5, 0.16, 1.5);
    [YELLOW, PURPLE, BLUE, 0xff7a59, GREEN, 0xf4f5ef].forEach((c, i) => {
      const a = (i * Math.PI) / 3;
      rod(g, [2.3 * Math.cos(a), 0.2, -5 + 2.3 * Math.sin(a)], [2.3 * Math.cos(a), 1.3, -5 + 2.3 * Math.sin(a)], 0.27, c);
      sphere(g, 0.32, 2.3 * Math.cos(a), 1.7, -5 + 2.3 * Math.sin(a), c);
    });
    for (const s of [-1, 1]) { tree(g, s * 9.6, -5.4, 1.1); tree(g, s * 6.4, -6.3, 0.8); }
  },
  euais: beacons(blue, [[-3, -13], [-7, -5], [-5, 3], [-9, 10], [-2, 15], [-11, -11]]),
  fields: beacons(yellow, [[3, -11], [7, -3], [4, 5], [9, 11], [10, -10]]),
  company(g) {
    plinth(g, 14, 11);
    [[-3.6, 9], [0.4, 14], [4, 6.5]].forEach(([x, h], i) => {
      box(g, 3.4, h, 4.6, x, 0.16, i - 1, facade);
      windows(g, x, 1, i - 3.32, 3, Math.floor(h / 1.5) - 1, 1.05, 1.5, 0.7, 0.9, lit, 4);
      box(g, 3.7, 0.2, 4.9, x, h + 0.1, i - 1, white);
    });
  },
  film(g) {
    plinth(g, 15, 11);
    box(g, 11, 5.4, 7, 0, 0.16, 1.2, concrete);
    box(g, 4.4, 3.8, 0.1, 2.4, 0.2, -2.36, black);
    // clapperboard on the roof
    const c = group(g, -1, 6.1, 0);
    box(c, 6, 3.4, 0.4, 0, 0, 0, black);
    const bar = group(c, -3, 3.5, 0);
    bar.rotation.z = 0.24;
    for (let k = 0; k < 6; k++) box(bar, 1, 0.8, 0.44, 0.5 + k, 0, 0, k % 2 ? black : white);
    for (let k = 0; k < 3; k++) box(c, 4.6, 0.14, 0.06, 0, 0.7 + k * 0.85, -0.22, white);
  },
  art(g) {
    plinth(g, 14, 11);
    for (let k = -1; k <= 1; k++) {
      box(g, 3.6, 3.6, 6.4, k * 3.7, 0.16, 1.8, brick);
      const s = new T.Shape([[-1.85, 0], [1.85, 0], [1.85, 2]].map((p) => new T.Vector2(...p)));
      mesh(g, new T.ExtrudeGeometry(s, { depth: 6.4, bevelEnabled: false }), glass, k * 3.7, 3.76, -1.4);
    }
    mesh(g, new T.TorusKnotGeometry(1.15, 0.36, 90, 10), 0xff7a59, -2.6, 2.2, -3.7);
    mesh(g, new T.IcosahedronGeometry(1.1), BLUE, 2.6, 1.4, -3.8);
  },
  stage(g) {
    // an open book as the roof of a small theatre
    plinth(g, 14, 11);
    box(g, 9.4, 3.8, 6, 0, 0.16, 1.4, plaster);
    box(g, 6, 3, 0.1, 0, 0.2, -1.66, lit);
    for (const s of [-1, 1]) {
      box(g, 1.3, 3, 0.2, s * 2.7, 0.2, -1.74, 0xb3323d);
      const page = group(g, 0, 5.6, 1);
      page.rotation.z = s * 0.3;
      box(page, 6, 0.4, 7.6, s * 3, -0.3, 0, 0xb3323d);
      box(page, 5.6, 0.34, 7, s * 2.8, 0.1, 0, paper);
      for (let k = 0; k < 5; k++) box(page, 4, 0.05, 0.18, s * 2.9, 0.44, -2.4 + k * 1.2, black);
    }
    rod(g, [0, 4, 1], [0, 5.5, 1], 0.4, white);
  },
  policy(g) {
    plinth(g, 16, 12);
    for (let k = 0; k < 3; k++) box(g, 13 - k * 0.8, 0.4, 9 - k * 0.8, 0, 0.16 + k * 0.4, 0.4, concrete);
    box(g, 9.6, 4.4, 5.4, 0, 1.3, 1.2, plaster);
    for (let k = -3; k <= 3; k++) rod(g, [k * 1.7, 1.4, -2.7], [k * 1.7, 5.6, -2.7], 0.34, white);
    box(g, 12, 0.8, 7.4, 0, 5.6, 0.5, white);
    mesh(g, new T.SphereGeometry(3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 6.4, 0.8);
    rod(g, [0, 9.2, 0.8], [0, 11, 0.8], 0.1, white);
  },
};
function beacons(m, at) {
  return (g) => at.forEach(([x, z], i) => {
    const h = 2.6 + ((i * 7) % 4);
    mesh(g, drum, black, -x, 0.1, z).scale.set(1.5, 0.2, 1.5);
    rod(g, [-x, 0.2, z], [-x, h, z], 0.12, m);
    sphere(g, 0.62, -x, h + 0.5, z, m);
  });
}

// id, stage, [right, away], label height. The names and texts are in the page.
const PLACES = [
  ["hangar", 0, [-20, -4], 7],
  ["eth", 0, [0, 24], 15.5],
  ["google", 0, [-15, -29], 9],
  ["anthropic", 0, [15, -29], 10],
  ["jfloor", 0, [2, -8], 9],
  ["pluto", 0, [23, -4], 9.5],
  ["oat", 0, [-36, 21], 22.5],
  ["sph", 0, [35, 20], 12],
  ["club", 1, [-19, 50], 5],
  ["umwelt", 1, [19, 50], 16],
  ["euais", 1, [-43, 56], 6],
  ["fields", 1, [43, 56], 6],
  ["campus", 2, [-36, 108], 10],
  ["company", 2, [16, 86], 16],
  ["film", 2, [41, 88], 11],
  ["art", 2, [22, 107], 7],
  ["stage", 2, [47, 114], 9],
  ["policy", 2, [28, 132], 12],
];
const at = Object.fromEntries(PLACES.map(([id, , p]) => [id, p]));
// from, to, stage, colour. People and results move along these.
const PATHS = [
  ["oat", "club", 1, 0xffffff], ["hangar", "club", 1, 0xffffff],
  ["eth", "club", 1, 0xffffff], ["eth", "umwelt", 1, 0xffffff], ["sph", "umwelt", 1, 0xffffff], ["jfloor", "umwelt", 1, 0xffffff], ["pluto", "umwelt", 1, 0xffffff],
  ["umwelt", "club", 1, GREEN], ["euais", "club", 1, BLUE], ["fields", "umwelt", 1, YELLOW],
  ["club", "campus", 2, PURPLE], ["umwelt", "campus", 2, GREEN], ["umwelt", "company", 2, GREEN], ["umwelt", "film", 2, GREEN],
  ["umwelt", "art", 2, GREEN], ["umwelt", "stage", 2, GREEN], ["umwelt", "policy", 2, GREEN],
];
// target [right, up, away], framing width and depth
const VIEWS = [
  { t: [0, 4, 1], w: 98, tall: 88 },
  { t: [0, 2, 28], w: 112, tall: 94 },
  { t: [-4, 1, 84], w: 134, tall: 112 },
];

const app = document.getElementById("model");
const canvas = app.querySelector("canvas"), frame = app.querySelector(".frame");
const tabs = [...app.querySelectorAll("[data-stage]")], texts = [...app.querySelectorAll("[data-text]")];
const info = app.querySelector(".place");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let stage = 0, world;

function tell(next) {
  stage = next;
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", i === next));
  texts.forEach((p, i) => (p.hidden = i !== next));
  info.textContent = world ? "Tap a name to read more." : "";
  world?.go();
}
tabs.forEach((b, i) => (b.onclick = () => tell(i)));
tell(0);

function start() {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
  } catch {
    return; // the still picture stays
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 1, 1500);
  scene.background = backdrop;
  const ground = addGround(scene);
  ground.position.set(0, 0, 55);
  const light = new T.PMREMGenerator(renderer);
  scene.environment = light.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const sun = new T.DirectionalLight(0xffebce, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 900 ? 4096 : 2048);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.05;
  sun.position.set(-105, 150, -30);
  sun.target.position.set(0, 0, 58);
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 1, far: 480 });
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xd7cbc1, 1));

  // Each stage is one batch that grows out of the ground.
  const floors = [0, 1, 2].map((s) => {
    const root = new T.Group();
    for (const [id, at, [x, z]] of PLACES)
      if (at === s && id !== "campus" && app.querySelector(`[data-place="${id}"]`)) build[id](group(root, -x, 0, z));
    batch(root);
    root.scale.y = 0.001;
    root.visible = false;
    scene.add(root);
    return root;
  });
  let campus;
  function buildCampus() {
    if (campus) return;
    const root = new T.Group();
    campusShapes(root);
    batch(root);
    campus = new T.Group();
    campus.add(root);
    campus.scale.setScalar(0.54);
    campus.position.set(-at.campus[0], 0, at.campus[1]);
    floors[2].add(campus);
  }

  const labels = PLACES.map(([id, s, [x, z], h]) => {
    const el = app.querySelector(`[data-place="${id}"]`);
    if (!el) return;
    const line = document.createElement("i");
    line.setAttribute("aria-hidden", "true");
    el.before(line);
    const label = { id, s, el, line, point: new T.Vector3(-x, h, z), lift: 14, p: new T.Vector3() };
    el.onclick = () => {
      labels.forEach((l) => l.el.classList.toggle("on", l === label));
      const name = document.createElement("b");
      name.textContent = el.dataset.name + ".";
      info.replaceChildren(name, " " + el.dataset.about);
    };
    return label;
  }).filter(Boolean);

  const dot = new T.SphereGeometry(1, 12, 8);
  const paths = PATHS.filter(([a, b]) => labels.some((l) => l.id === a) && labels.some((l) => l.id === b)).map(([a, b, s, color], n) => {
    const p = new T.Vector3(-at[a][0], 0.5, at[a][1]), q = new T.Vector3(-at[b][0], 0.5, at[b][1]);
    const mid = p.clone().lerp(q, 0.5);
    mid.y = Math.max(5, p.distanceTo(q) * 0.3);
    const curve = new T.QuadraticBezierCurve3(p, mid, q);
    const count = 48;
    const line = new T.Mesh(new T.TubeGeometry(curve, count, 0.17, 6), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.62 }));
    const dots = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color }), 3);
    dots.frustumCulled = false;
    line.visible = dots.visible = false;
    scene.add(line, dots);
    return { s, curve, line, dots, n, len: curve.getLength(), total: line.geometry.index.count };
  });

  const controls = new OrbitControls(camera, canvas);
  controls.enableZoom = controls.enablePan = false;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.44;
  canvas.style.touchAction = "pan-y"; // a vertical swipe still scrolls the page
  const flight = { from: new T.Vector3(), to: new T.Vector3(), eye: new T.Vector3(), aim: new T.Vector3(), t: 1 };
  const grow = [0, 0, 0];
  let width = 1, height = 1, zoom = 1, sway = !reduced.matches, seen = false, last = 0, clock = 0, queued = false, swayed = 0;

  function aim(jump) {
    const v = VIEWS[stage], aspect = width / height;
    const [x, y, z] = v.t;
    flight.to.set(-x, y, z);
    // Fit the width on wide screens and the depth on tall ones.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const tall = aspect < 1.1;
    const dist = Math.max((v.w * (tall ? 0.97 : 1)) / (2 * half * aspect), (v.tall * (tall ? 0.82 : 0.72)) / (2 * half)) * zoom;
    flight.eye.set(tall ? -0.16 : -0.3, tall ? 0.95 : 0.66, -1).normalize().multiplyScalar(dist);
    flight.from.copy(controls.target);
    flight.aim.copy(camera.position).sub(controls.target);
    flight.t = jump || reduced.matches ? 1 : 0;
    if (flight.t === 1) {
      controls.target.copy(flight.to);
      camera.position.copy(flight.to).add(flight.eye);
      controls.update();
    }
    swayed = 0;
  }
  const spot = new T.Vector3(), m = new T.Matrix4();
  function layout() {
    const placed = [];
    for (const l of labels) {
      // Earlier places step back when the next stage arrives.
      l.show = l.s === stage || (stage === 2 && l.s === 1 && (l.id === "club" || l.id === "umwelt"));
      spot.copy(l.point).project(camera);
      l.x = ((spot.x + 1) * width) / 2;
      l.y = ((1 - spot.y) * height) / 2;
    }
    const shown = labels.filter((l) => l.show && grow[l.s] > 0.5).sort((a, b) => b.y - a.y);
    for (const l of labels) if (!shown.includes(l)) l.el.hidden = l.line.hidden = true;
    for (const l of shown) {
      l.el.hidden = l.line.hidden = false;
      l.w ||= l.el.offsetWidth;
      l.h ||= l.el.offsetHeight;
      const x = Math.max(4, Math.min(width - l.w - 4, l.x - l.w / 2));
      let y = l.y - 14 - l.h;
      for (const o of [...placed].sort((a, b) => b.y - a.y)) if (x < o.x + o.w + 5 && x + l.w + 5 > o.x && y < o.y + o.h + 4 && y + l.h + 4 > o.y) y = o.y - l.h - 4;
      y = Math.max(4, y);
      placed.push({ x, y, w: l.w, h: l.h });
      l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      l.line.style.transform = `translate(${Math.max(x + 6, Math.min(x + l.w - 6, l.x)).toFixed(1)}px,${(y + l.h).toFixed(1)}px)`;
      l.line.style.height = Math.max(0, l.y - y - l.h) + "px";
    }
  }
  function draw(now) {
    queued = false;
    const dt = Math.min(0.06, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    let busy = false;
    for (const i of [0, 1, 2]) {
      const goal = i <= stage ? 1 : 0;
      if (grow[i] !== goal) {
        grow[i] = reduced.matches ? goal : T.MathUtils.clamp(grow[i] + (goal ? dt / 1.3 : -dt / 0.5), 0, 1);
        floors[i].visible = grow[i] > 0;
        floors[i].scale.y = Math.max(0.001, 1 - (1 - grow[i]) ** 3);
        if (grow[i] === goal) renderer.shadowMap.needsUpdate = true;
        busy = true;
      }
    }
    for (const p of paths) {
      const g = grow[p.s];
      p.line.visible = g > 0.3;
      p.dots.visible = g === 1;
      p.line.geometry.setDrawRange(0, Math.round(((p.total / 36) * Math.min(1, (g - 0.3) / 0.7)) | 0) * 36);
      p.line.material.opacity = p.s < stage ? 0.3 : 0.7;
      if (g === 1) for (let k = 0; k < 3; k++) {
        const t = ((clock * 6) / p.len + k / 3 + p.n * 0.13) % 1;
        p.curve.getPoint(t, spot);
        m.makeScale(0.62, 0.62, 0.62).setPosition(spot);
        p.dots.setMatrixAt(k, m);
        p.dots.instanceMatrix.needsUpdate = true;
      }
    }
    if (flight.t < 1) {
      flight.t = Math.min(1, flight.t + dt / 1.5);
      const e = flight.t * flight.t * (3 - 2 * flight.t);
      controls.target.lerpVectors(flight.from, flight.to, e);
      camera.position.lerpVectors(flight.aim, flight.eye, e).add(controls.target);
      controls.update();
      busy = true;
    } else if (sway) {
      const next = 0.3 * Math.sin((swayed += dt * 0.16)), step = next - (sway.last || 0);
      sway = { last: next };
      camera.position.sub(controls.target).applyAxisAngle(camera.up, step).add(controls.target);
      controls.update();
    }
    renderer.render(scene, camera);
    layout();
    if (seen && (busy || !reduced.matches)) ask();
  }
  function ask() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  }
  function resize() {
    if (!frame.clientWidth) return;
    width = frame.clientWidth;
    height = frame.clientHeight;
    labels.forEach((l) => {
      l.w = l.h = 0;
      l.el.textContent = (width < 600 && l.el.dataset.short) || l.el.dataset.name;
    });
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    aim(true);
    ask();
  }
  controls.addEventListener("start", () => {
    sway = false;
    flight.t = 1;
  });
  controls.addEventListener("change", ask);
  const scale = (f) => {
    zoom = T.MathUtils.clamp(zoom * f, 0.35, 1.3);
    camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);
    controls.update();
    ask();
  };
  app.querySelector("[data-in]").onclick = () => scale(0.8);
  app.querySelector("[data-out]").onclick = () => scale(1.25);
  canvas.addEventListener("keydown", (e) => {
    const turn = { ArrowLeft: 0.2, ArrowRight: -0.2 }[e.key];
    if (!turn) return;
    e.preventDefault();
    sway = false;
    camera.position.sub(controls.target).applyAxisAngle(camera.up, turn).add(controls.target);
    controls.update();
    ask();
  });
  renderer.shadowMap.needsUpdate = true;
  world = {
    go() {
      if (stage === 2) buildCampus();
      labels.forEach((l) => l.el.classList.remove("on"));
      zoom = 1;
      if (sway) sway = true;
      aim(false);
      ask();
    },
    // for still pictures and tests
    still(s, t = 3) {
      tell(s);
      seen = false;
      for (const i of [0, 1, 2]) grow[i] = i <= s ? 0.999 : 0.001;
      flight.t = 0.999;
      sway = false;
      for (let i = 0; i < 3; i++) draw(performance.now() + i * 50);
    },
  };
  new ResizeObserver(resize).observe(frame);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) ask();
  }).observe(frame);
  app.classList.add("live");
  info.textContent = "Tap a name to read more.";
  app.world = world;
  resize();
  if (stage) world.go();
}
// Load the model only when the reader gets near it.
new IntersectionObserver((entries, watch) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  watch.disconnect();
  start();
}, { rootMargin: "700px" }).observe(app);
