// The space the ETH AI Club plans: 24 x 17 m and two benches in university labs. Built from the measurements in the club's
// public space plan; where the plan gives no size or place for a room, its spot here is a guess.
import { Scene, PerspectiveCamera, WebGLRenderer, MeshLambertMaterial, MeshBasicMaterial, LineBasicMaterial, Mesh, LineSegments, Group, BoxGeometry, CylinderGeometry, CapsuleGeometry, SphereGeometry, TorusGeometry, EdgesGeometry, BufferGeometry, Float32BufferAttribute, Color, Plane, Vector3, HemisphereLight, DirectionalLight, PCFShadowMap, DoubleSide } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const WHITE = 0xf1efea, GREY = 0x8d8a92, DARK = 0x2a2830, BLACK = 0x121114, VIOLET = 0xa63ff0, YELLOW = 0xe2fb3c, CYAN = 0x3fe0ee, WOOD = 0xcbb79c, FLOOR = 0x232127;
const cl = (v) => Math.max(0, Math.min(1, v)), ease = (v) => v * v * (3 - 2 * v), mix = (a, b, v) => a + (b - a) * v;
const scene = new Scene(), zones = {};

// Everything belongs to a zone. A zone starts as an outline and is built from the floor up when its time comes
function zone(name) {
  const plane = new Plane(new Vector3(0, -1, 0), 0), cut = { clippingPlanes: [plane], clipShadows: true };
  const z = { plane, solid: [], glow: [], lines: [], panes: [], group: new Group(), built: 0,
    mat: new MeshLambertMaterial({ vertexColors: true, ...cut }), lit: new MeshBasicMaterial({ vertexColors: true, ...cut }),
    glass: new MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.09, depthWrite: false, side: DoubleSide, ...cut }),
    ink: new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }) };
  scene.add(z.group);
  return (zones[name] = z);
}
function paint(geo, color) {
  const c = new Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  geo.setAttribute("color", new Float32BufferAttribute(a, 3));
  geo.deleteAttribute("uv");
  return geo.index ? geo.toNonIndexed() : geo;
}
const edges = (z, geo) => z.lines.push(new EdgesGeometry(geo, 30));
// x and z are the middle of the thing, y its underside
function box(z, x, y, zz, w, h, d, color = WHITE, o = {}) {
  const g = new BoxGeometry(w, h, d);
  if (o.turn) g.rotateY(o.turn);
  g.translate(x, y + h / 2, zz);
  (o.lit ? z.glow : z.solid).push(paint(g.clone(), color));
  if (!o.plain) edges(z, g);
}
function tube(z, x, y, zz, r, h, color = WHITE, o = {}) {
  const g = new CylinderGeometry(o.top ?? r, r, h, o.n ?? 20);
  if (o.lie) g.rotateZ(Math.PI / 2);
  if (o.turn) g.rotateY(o.turn);
  g.translate(x, y + (o.lie ? r : h / 2), zz);
  (o.lit ? z.glow : z.solid).push(paint(g, color));
}
function pane(z, x, zz, w, d, h = 2.8) {
  const g = new BoxGeometry(w, h, d).translate(x, h / 2, zz);
  z.panes.push(g); edges(z, g);
}
function person(z, x, zz, color, seat) {
  const y = seat ? 0.28 : 0;
  z.solid.push(paint(new CapsuleGeometry(0.19, seat ? 0.5 : 1.0, 4, 10).translate(x, y + (seat ? 0.62 : 0.75), zz), color));
  z.solid.push(paint(new SphereGeometry(0.15, 14, 10).translate(x, y + (seat ? 1.2 : 1.6), zz), WHITE));
}
function chair(z, x, zz, turn = 0, color = GREY) {
  box(z, x, 0.42, zz, 0.42, 0.06, 0.42, color, { turn, plain: 1 });
  box(z, x - Math.sin(turn) * 0.2, 0.48, zz - Math.cos(turn) * 0.2, 0.42, 0.42, 0.05, color, { turn, plain: 1 });
  tube(z, x, 0, zz, 0.04, 0.42, DARK, { n: 8 });
}
function table(z, x, zz, w, d, h = 0.74, color = WHITE) {
  box(z, x, h - 0.06, zz, w, 0.06, d, color);
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(z, x + a * (w / 2 - 0.06), 0, zz + b * (d / 2 - 0.06), 0.05, h - 0.06, 0.05, GREY, { plain: 1 });
}
function screen(z, x, y, zz, w, h, color, turn = 0) {
  box(z, x, y, zz, w, h, 0.05, BLACK, { turn });
  box(z, x + Math.sin(turn) * 0.035, y + 0.04, zz + Math.cos(turn) * 0.035, w - 0.08, h - 0.08, 0.01, color, { turn, lit: 1, plain: 1 });
}
function printer(z, x, y, zz, color) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(z, x + a * 0.24, y, zz + b * 0.24, 0.05, 0.62, 0.05, GREY, { plain: 1 });
  box(z, x, y, zz, 0.54, 0.08, 0.54, DARK); box(z, x, y + 0.6, zz, 0.54, 0.05, 0.54, WHITE); box(z, x, y + 0.36, zz, 0.46, 0.05, 0.06, GREY, { plain: 1 });
  tube(z, x, y + 0.08, zz, 0.12, 0.2, color, { top: 0.05 });
}
function floor(z, x0, x1, z0, z1, color = FLOOR) {
  box(z, (x0 + x1) / 2, -0.14, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, color);
  const p = [];
  for (let x = Math.ceil(x0); x <= x1; x++) p.push(x, 0.01, z0, x, 0.01, z1);
  for (let y = Math.ceil(z0); y <= z1; y++) p.push(x0, 0.01, y, x1, 0.01, y);
  const g = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(p, 3));
  z.group.add(new LineSegments(g, (z.gridInk = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07 }))));
}
// moving parts: groups of their own, in the zone's material so that they're built along with it
function part(z, parent, geo, color) {
  const m = new Mesh(paint(geo, color), z.mat);
  m.castShadow = m.receiveShadow = true;
  (parent || z.group).add(m);
  return m;
}
const joint = (parent, x, y, zz) => { const g = new Group(); g.position.set(x, y, zz); parent.add(g); return g; };
function robotArm(z, x, y, zz, s, color) {
  const root = joint(z.group, x, y, zz); root.scale.setScalar(s);
  part(z, root, new CylinderGeometry(0.2, 0.26, 0.24, 20).translate(0, 0.12, 0), DARK);
  const yaw = joint(root, 0, 0.24, 0), a = joint(yaw, 0, 0.12, 0);
  part(z, yaw, new CylinderGeometry(0.15, 0.17, 0.2, 18).translate(0, 0.1, 0), WHITE);
  part(z, a, new BoxGeometry(0.15, 0.8, 0.15).translate(0, 0.4, 0), color);
  part(z, a, new CylinderGeometry(0.13, 0.13, 0.22, 16).rotateZ(Math.PI / 2), WHITE);
  const b = joint(a, 0, 0.8, 0);
  part(z, b, new CylinderGeometry(0.11, 0.11, 0.2, 16).rotateZ(Math.PI / 2), WHITE);
  part(z, b, new BoxGeometry(0.12, 0.66, 0.12).translate(0, 0.33, 0), color);
  const c = joint(b, 0, 0.66, 0);
  part(z, c, new CylinderGeometry(0.08, 0.08, 0.16, 14).rotateZ(Math.PI / 2), WHITE);
  part(z, c, new BoxGeometry(0.2, 0.05, 0.1).translate(0, 0.1, 0), DARK);
  for (const q of [-1, 1]) part(z, c, new BoxGeometry(0.03, 0.16, 0.08).translate(q * 0.07, 0.19, 0), DARK);
  return (turn, lift, bend) => { yaw.rotation.y = turn; a.rotation.x = lift; b.rotation.x = bend; c.rotation.x = Math.PI - lift - bend; };
}

// --- The first bay, 147 m²: 18 desks in three groups and the robot corner
const BAY = 8.65, desks = zone("desks");
floor(desks, 0, BAY, 6, 17);
pane(desks, 0.04, 11.5, 0.06, 11); pane(desks, BAY / 2, 16.96, BAY, 0.06);
const folk = [VIOLET, CYAN, YELLOW, WHITE];
[8.6, 11.6, 14.6].forEach((zz, i) => {
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const x = 2.9 + k * 1.5, sim = (i * 6 + k * 2 + (s > 0)) % 18 < 7;
    table(desks, x, zz + s * 0.38, 1.42, 0.72);
    screen(desks, x, 0.86, zz + s * 0.16, 0.66, 0.38, sim ? CYAN : 0xd9d4e4, s > 0 ? 0 : Math.PI);
    tube(desks, x, 0.74, zz + s * 0.14, 0.03, 0.14, DARK, { n: 8 });
    chair(desks, x, zz + s * 1.02, s > 0 ? Math.PI : 0);
    if ((i * 5 + k * 3 + s) % 4) person(desks, x, zz + s * 1.02, folk[(i + k * 2 + (s > 0)) % 4], 1);
  }
});
box(desks, 0.45, 1.02, 11.6, 0.5, 0.06, 4.4, WOOD); for (const q of [9.6, 13.6]) box(desks, 0.45, 0, q, 0.4, 1.02, 0.08, GREY);
for (const q of [10.2, 11.6, 13]) { tube(desks, 1, 0, q, 0.17, 0.72, GREY, { n: 14, top: 0.17 }); box(desks, 0.42, 1.08, q, 0.26, 0.02, 0.36, DARK, { plain: 1 }); }
box(desks, 7.7, 0, 15.9, 1.6, 2.1, 0.08, DARK); pane(desks, 6.9, 15.2, 0.05, 1.5, 2.1); box(desks, 7.7, 2.1, 15.2, 1.6, 0.06, 1.5, VIOLET); table(desks, 7.7, 15.2, 0.6, 0.6); person(desks, 7.7, 14.7, CYAN, 1); person(desks, 7.75, 15.7, YELLOW, 1);

const robots = zone("robots"), R = 6;
floor(robots, 0, BAY, 0, R, 0x2b2433);
pane(robots, BAY / 2, 0.04, BAY, 0.06); pane(robots, 0.04, R / 2, 0.06, R); pane(robots, 2.9, R, 5.8, 0.06); pane(robots, 7.75, R, 1.8, 0.06); pane(robots, BAY, R / 2, 0.06, R);
const arms = [];
[[1.4, 1.2], [3.5, 1.2]].forEach(([x, zz], i) => { table(robots, x, zz, 1.7, 1, 0.8); for (const q of [-1, 1]) arms.push([robotArm(robots, x + q * 0.5, 0.8, zz, 0.62, q > 0 ? VIOLET : YELLOW), i * 2 + q]); tube(robots, x, 0.8, zz + 0.2, 0.07, 0.1, CYAN); box(robots, x + 0.06, 0.8, zz - 0.2, 0.13, 0.13, 0.13, VIOLET); });
person(robots, 2.45, 2.2, WHITE); printer(robots, 7.9, 0.8, 0.9, YELLOW); table(robots, 7.9, 0.9, 1, 0.9, 0.8);
// the humanoid under its gantry
for (const q of [-1, 1]) { box(robots, 6 + q * 0.8, 0, 1.5, 0.09, 2.5, 0.09, GREY); box(robots, 6 + q * 0.8, 0, 1.5, 0.12, 0.08, 1.2, GREY); }
box(robots, 6, 2.5, 1.5, 1.75, 0.1, 0.1, GREY); box(robots, 6, 1.75, 1.5, 0.02, 0.75, 0.02, WHITE, { plain: 1 });
const human = joint(robots.group, 6, 0, 1.5); human.rotation.y = 0;
part(robots, human, new BoxGeometry(0.42, 0.52, 0.24).translate(0, 1.2, 0), WHITE); part(robots, human, new BoxGeometry(0.3, 0.14, 0.2).translate(0, 0.88, 0), DARK); part(robots, human, new SphereGeometry(0.14, 16, 12).translate(0, 1.64, 0), DARK);
const limb = (x, y, l, w, c) => { const g = joint(human, x, y, 0); part(robots, g, new BoxGeometry(w, l, w).translate(0, -l / 2, 0), c); return g; };
const legs = [limb(-0.11, 0.86, 0.82, 0.13, WHITE), limb(0.11, 0.86, 0.82, 0.13, WHITE)], hands = [limb(-0.29, 1.42, 0.66, 0.1, VIOLET), limb(0.29, 1.42, 0.66, 0.1, VIOLET)];
// the quadruped on its fenced run
const RUN = { x: 4.3, z: 4.1, w: 2.9, d: 0.85 };
for (const s of [-1, 1]) for (let k = 0; k <= 6; k++) box(robots, RUN.x - 3.9 + k * 1.3, 0, RUN.z + s * 1.45, 0.05, 0.9, 0.05, YELLOW, { plain: 1 });
for (const s of [-1, 1]) for (const h of [0.45, 0.88]) box(robots, RUN.x, h, RUN.z + s * 1.45, 7.8, 0.04, 0.03, YELLOW, { plain: 1 });
for (const s of [-1, 1]) for (const h of [0.45, 0.88]) box(robots, RUN.x + s * 3.9, h, RUN.z, 0.03, 0.04, 2.9, YELLOW, { plain: 1 });
const dog = joint(robots.group, 0, 0, 0);
part(robots, dog, new BoxGeometry(0.82, 0.2, 0.3).translate(0, 0.56, 0), WHITE); part(robots, dog, new BoxGeometry(0.22, 0.16, 0.2).translate(0.5, 0.64, 0), DARK);
const paws = [[-0.34, -0.17], [-0.34, 0.17], [0.34, -0.17], [0.34, 0.17]].map(([x, zz]) => { const g = joint(dog, x, 0.54, zz); part(robots, g, new BoxGeometry(0.08, 0.52, 0.07).translate(0, -0.26, 0), VIOLET); return g; });

// --- The rest of the 408 m²: hall, meeting room, support room, workshop, lab for imaging
const hall = zone("hall");
floor(hall, BAY, 24, 0, 17);
pane(hall, 16.3, 16.96, 15.35, 0.06); pane(hall, 23.96, 14.2, 0.06, 5.6); pane(hall, 12.5, 0.04, 7.7, 0.06);
box(hall, 12.5, 0, 0.45, 5.4, 0.3, 1.2, WOOD); screen(hall, 12.5, 0.75, 0.2, 4.6, 1.9, VIOLET); person(hall, 14.4, 0.7, YELLOW); for (const c of hall.solid.slice(-2)) c.translate(0, 0.3, 0);
for (let r = 0; r < 10; r++) for (let k = 0; k < 10; k++) { const x = 9.75 + k * 0.6 + (k > 4 ? 0.7 : 0), zz = 2.6 + r * 0.78; chair(hall, x - 0.1, zz, Math.PI, 0x5d5866); if ((r * 7 + k * 3 + r * k) % 5 < 2) person(hall, x - 0.1, zz, folk[(r + k) % 4], 1); }
pane(hall, 10.9, 12.5, 4.4, 0.06); pane(hall, 13.1, 14.7, 0.06, 4.4); table(hall, 10.9, 14.8, 2.8, 1.1, 0.74, WOOD); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) chair(hall, 9.9 + k * 0.68, 14.8 + s * 0.85, s > 0 ? Math.PI : 0);
box(hall, 14.9, 0, 12.5, 3.6, 2.3, 0.1, DARK); box(hall, 16.7, 0, 14.7, 0.1, 2.3, 4.4, DARK);
for (let k = 0; k < 3; k++) { box(hall, 13.7 + k * 0.85, 0, 16.2, 0.7, 1.9, 0.8, BLACK); for (let j = 0; j < 7; j++) box(hall, 13.7 + k * 0.85, 0.2 + j * 0.23, 15.79, 0.56, 0.05, 0.02, [CYAN, VIOLET, YELLOW][(j + k) % 3], { lit: 1, plain: 1 }); }
for (const [x, zz] of [[18.8, 13.6], [21.6, 13.6]]) { box(hall, x, 0, zz, 2, 0.42, 0.8, VIOLET); box(hall, x, 0.42, zz - 0.32, 2, 0.4, 0.16, VIOLET); table(hall, x, zz + 1.4, 1.1, 0.7, 0.4, WOOD); person(hall, x - 0.4, zz + 0.1, WHITE, 1); }
person(hall, 20.2, 15.3, CYAN); person(hall, 17.8, 10.4, YELLOW);
box(hall, 21.75, 0, 11.1, 4.5, 2.3, 0.1, WHITE); box(hall, 19.5, 0, 8.9, 0.1, 2.3, 4.4, WHITE); box(hall, 23.95, 0, 8.9, 0.1, 2.3, 4.4, WHITE);
table(hall, 22.9, 8.9, 1.2, 3, 0.8); box(hall, 22.9, 0.8, 8.1, 0.6, 0.5, 0.6, WHITE); tube(hall, 22.9, 1.3, 8.1, 0.1, 0.4, DARK); screen(hall, 22.7, 0.9, 9.5, 0.8, 0.5, CYAN, -Math.PI / 2); person(hall, 21.5, 9.2, VIOLET);

const shop = zone("shop");
floor(shop, 16.5, 24, 0, 6.7, 0x2e2a26);
box(shop, 20.25, 0, 0.05, 7.5, 2.3, 0.1, WHITE); box(shop, 23.95, 0, 3.35, 0.1, 2.3, 6.7, WHITE); box(shop, 21.6, 0, 6.7, 4.8, 2.3, 0.1, WHITE); pane(shop, 16.5, 3.35, 0.06, 6.7);
table(shop, 18.6, 0.75, 3.4, 0.9, 0.85, WOOD); [17.4, 18.4, 19.4].forEach((x, i) => printer(shop, x, 0.85, 0.72, [VIOLET, YELLOW, CYAN][i]));
box(shop, 22.4, 1.1, 0.14, 2.6, 1, 0.04, DARK); for (let k = 0; k < 8; k++) box(shop, 21.35 + k * 0.3, 1.3 + (k % 3) * 0.14, 0.19, 0.07, 0.45, 0.04, k % 2 ? YELLOW : WHITE, { plain: 1 }); table(shop, 22.4, 0.65, 2.6, 0.7, 0.85, WOOD);
// the test rig bends a printed bridge until it breaks
box(shop, 20.6, 0, 3.7, 2.7, 0.5, 0.9, DARK); for (const q of [-1, 1]) { box(shop, 20.6 + q * 1.15, 0.5, 3.7, 0.16, 1.9, 0.3, GREY); box(shop, 20.6 + q * 0.85, 0.5, 3.7, 0.12, 0.3, 0.6, YELLOW); }
box(shop, 20.6, 2.4, 3.7, 2.7, 0.22, 0.4, GREY); const ram = joint(shop.group, 20.6, 0, 3.7); part(shop, ram, new BoxGeometry(0.2, 0.75, 0.2).translate(0, 1.75, 0), WHITE); part(shop, ram, new BoxGeometry(0.5, 0.08, 0.5).translate(0, 1.36, 0), WHITE);
const beam = joint(shop.group, 20.6, 0.8, 3.7), deck = [];
for (let k = 0; k < 9; k++) { const m = joint(beam, -0.92 + k * 0.23, 0, 0); part(shop, m, new BoxGeometry(0.235, 0.06, 0.42), VIOLET); part(shop, m, new BoxGeometry(0.235, 0.05, 0.05).translate(0, 0.28 - ((k - 4) ** 2) * 0.012, 0.18), VIOLET); part(shop, m, new BoxGeometry(0.04, 0.26, 0.05).translate(0, 0.14, 0.18), VIOLET); deck.push([m, 1 - ((k - 4) / 4.4) ** 2]); }
table(shop, 23, 4.6, 0.9, 2, 0.8); screen(shop, 23.2, 0.9, 4.6, 1, 0.6, CYAN, -Math.PI / 2); person(shop, 22.1, 4.7, YELLOW); person(shop, 18.6, 4.1, WHITE); person(shop, 18.9, 1.8, VIOLET);

// --- Two benches in the labs of host groups at a university, outside the 408 m²
function host(z, x0, z0) {
  floor(z, x0, x0 + 6.6, z0, z0 + 5.4, 0x29262e);
  box(z, x0 + 3.3, 0, z0 + 0.05, 6.6, 2.5, 0.1, WHITE); box(z, x0 + 6.55, 0, z0 + 2.7, 0.1, 2.5, 5.4, WHITE);
  box(z, x0 + 3.1, 0, z0 + 1, 5.4, 0.86, 1.1, 0xdedae4); box(z, x0 + 3.1, 0.86, z0 + 1, 5.5, 0.06, 1.2, WHITE);
}
const bio = zone("bio"), BX = 28, BZ = 0.4; host(bio, BX, BZ);
const T = 0.92; // bench height
box(bio, BX + 1.6, T, BZ + 1, 1.9, 0.08, 1, DARK); for (const q of [-1, 1]) for (const s of [-1, 1]) box(bio, BX + 1.6 + q * 0.9, T, BZ + 1 + s * 0.45, 0.07, 1.05, 0.07, WHITE, { plain: 1 });
box(bio, BX + 1.6, T + 1.05, BZ + 1, 1.9, 0.1, 1, WHITE);
const wells = [], plate = (z, x, y, zz, c) => { box(z, x, y, zz, 0.44, 0.06, 0.3, WHITE); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) tube(z, x - 0.175 + i * 0.07, y + 0.06, zz - 0.105 + j * 0.07, 0.026, 0.012, c(i, j), { n: 10, lit: 1 }); };
for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) plate(bio, BX + 1.02 + i * 0.58, T + 0.08, BZ + 0.8 + j * 0.42, (a, b) => ((a * 7 + b * 3 + i * 5 + j) % 9 ? 0x6d3a94 : YELLOW));
const head = joint(bio.group, BX + 1.6, T, BZ + 1); part(bio, head, new BoxGeometry(0.1, 0.08, 0.94).translate(0, 0.96, 0), GREY);
const tips = joint(head, 0, 0, 0); part(bio, tips, new BoxGeometry(0.26, 0.3, 0.2).translate(0, 0.68, 0), VIOLET); for (let k = -1; k < 2; k++) part(bio, tips, new CylinderGeometry(0.018, 0.008, 0.2, 8).translate(k * 0.07, 0.44, 0), WHITE);
const picker = robotArm(bio, BX + 3.35, T, BZ + 0.95, 0.72, WHITE);
box(bio, BX + 4.75, T, BZ + 0.95, 1, 0.55, 0.8, WHITE); box(bio, BX + 4.75, T + 0.2, BZ + 1.36, 0.6, 0.12, 0.02, BLACK); screen(bio, BX + 4.75, T + 0.7, BZ + 0.75, 0.8, 0.5, VIOLET); plate(bio, BX + 4.1, T, BZ + 1.35, (a, b) => ((a * 5 + b * 7) % 8 ? 0x6d3a94 : YELLOW));
box(bio, BX + 5.95, 0, BZ + 3, 0.9, 2, 1, WHITE); box(bio, BX + 5.49, 1.1, BZ + 3, 0.02, 0.7, 0.7, YELLOW, { lit: 1 }); person(bio, BX + 2.6, BZ + 3.1, CYAN); person(bio, BX + 4.3, BZ + 2.6, VIOLET);

const mat = zone("mat"), MX = 28, MZ = 9; host(mat, MX, MZ);
// salts and bottles, a pump that mixes them, a cell that measures the mix
for (let k = 0; k < 6; k++) { const x = MX + 0.75 + (k % 3) * 0.36, zz = MZ + 0.75 + (k > 2) * 0.4; tube(mat, x, T, zz, 0.12, 0.3, 0xe7e4ee); tube(mat, x, T + 0.02, zz, 0.125, 0.14, [VIOLET, CYAN, YELLOW][k % 3]); tube(mat, x, T + 0.3, zz, 0.06, 0.08, DARK, { n: 12 }); }
box(mat, MX + 2.35, T, MZ + 0.95, 0.6, 0.5, 0.6, WHITE); const pump = joint(mat.group, MX + 2.35, T + 0.27, MZ + 1.27); part(mat, pump, new CylinderGeometry(0.16, 0.16, 0.06, 24).rotateX(Math.PI / 2), VIOLET); for (let k = 0; k < 3; k++) part(mat, pump, new BoxGeometry(0.05, 0.28, 0.05).translate(0, 0, 0.04).rotateZ((k * Math.PI) / 3), WHITE);
tube(mat, MX + 3.35, T, MZ + 1, 0.3, 0.12, DARK); tube(mat, MX + 3.35, T + 0.12, MZ + 1, 0.2, 0.42, CYAN); tube(mat, MX + 3.35, T + 0.54, MZ + 1, 0.22, 0.06, WHITE); for (const q of [-1, 0, 1]) tube(mat, MX + 3.35 + q * 0.09, T + 0.6, MZ + 1, 0.02, 0.24, WHITE, { n: 8 });
box(mat, MX + 4.6, T, MZ + 0.95, 0.9, 0.34, 0.7, WHITE); screen(mat, MX + 4.6, T + 0.42, MZ + 0.8, 1, 0.6, YELLOW); box(mat, MX + 5.5, T, MZ + 1, 0.3, 0.2, 0.3, GREY); person(mat, MX + 3.2, MZ + 2.9, YELLOW); person(mat, MX + 4.6, MZ + 2.7, WHITE);
table(mat, MX + 1.4, MZ + 4.2, 1.8, 0.8); screen(mat, MX + 1.4, 0.84, MZ + 4.1, 0.9, 0.5, VIOLET);

for (const z of Object.values(zones)) {
  for (const [list, m] of [[z.solid, z.mat], [z.glow, z.lit], [z.panes, z.glass]]) if (list.length) {
    const mesh = new Mesh(mergeGeometries(list, false), m); mesh.castShadow = m === z.mat; mesh.receiveShadow = m === z.mat; if (m === z.glass) mesh.renderOrder = 2; z.group.add(mesh);
  }
  z.group.add(new LineSegments(mergeGeometries(z.lines), z.ink));
}
// the way from the space to the benches in the university labs
const links = [["bio", 3], ["mat", 11.7]].map(([n, zz]) => { const p = []; for (let x = 24.2; x < 27.9; x += 0.4) p.push(x, 0, zz, x + 0.2, 0, zz); const m = new LineBasicMaterial({ color: YELLOW, transparent: true }); scene.add(new LineSegments(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(p, 3)), m)); return [n, m]; });

scene.add(new HemisphereLight(0xffffff, 0x3a2f4a, 1.5));
const sun = new DirectionalLight(0xfff4e6, 2.4); sun.position.set(6, 26, 24); sun.target.position.set(17, 0, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 18, bottom: -18, near: 5, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);

// Stops: where the camera looks, from which side and height (degrees), and the width in metres that has to fit
const STOPS = [
  { at: [17, 0, 8], turn: -24, up: 46, wide: 37, built: ["desks", "robots", "hall", "shop", "bio", "mat"] },
  { at: [4.4, 0.4, 11.4], turn: -34, up: 36, wide: 11.5, built: ["desks", "robots"] },
  { at: [4.3, 0.7, 2.9], turn: 16, up: 27, wide: 9.4, built: ["desks", "robots"] },
  { at: [BX + 3.1, 1, BZ + 1.4], turn: -20, up: 25, wide: 7.2, built: ["desks", "robots", "bio"] },
  { at: [20.3, 0.9, 3.2], turn: -20, up: 31, wide: 8.6, built: ["desks", "robots", "bio", "hall", "shop"] },
  { at: [MX + 3, 1, MZ + 1.5], turn: 14, up: 25, wide: 7, built: ["desks", "robots", "bio", "hall", "shop", "mat"] },
  { at: [17, 0, 8], turn: 18, up: 42, wide: 37, built: ["desks", "robots", "hall", "shop", "bio", "mat"] },
];
const LABELS = { desks: [3, 2, 12], robots: [4.3, 2.8, 2.5], hall: [12.5, 3, 5], shop: [20.3, 2.6, 3], bio: [BX + 3.2, 2.8, BZ + 2], mat: [MX + 3.2, 2.8, MZ + 2] };

function start(canvas, labels) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  gl.localClippingEnabled = true; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(26, 1, 1, 220), v = new Vector3(), at = new Vector3();
  let W = 0, H = 0;
  function draw(q, clock) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (w !== W || h !== H) { W = w; H = h; gl.setPixelRatio(Math.min(w < 600 ? 1.75 : 2, devicePixelRatio || 1)); gl.setSize(w, h, false); camera.aspect = w / h; if (labels.desks && w >= 800) camera.setViewOffset(w, h, -w * 0.2, 0, w, h); else camera.clearViewOffset(); }
    // rest at each stop, travel in between
    const i = Math.min(STOPS.length - 2, Math.floor(q)), f = ease(cl((q - i - 0.3) / 0.62)), A = STOPS[i], B = STOPS[i + 1];
    const turn = (mix(A.turn, B.turn, f) + Math.sin(clock * 0.25) * 2.2) * (Math.PI / 180), up = mix(A.up, B.up, f) * (Math.PI / 180);
    const room = labels.desks && w >= 800 ? 0.58 : 1, wide = mix(A.wide, B.wide, f) + Math.sin(f * Math.PI) * 7 * (A.wide < 20 && B.wide < 20 ? 1 : 0);
    at.set(...A.at.map((a, k) => mix(a, B.at[k], f)));
    const half = Math.tan((camera.fov / 2) * (Math.PI / 180)), far = Math.max(wide / 2 / (half * camera.aspect * room), (wide * 0.62) / 2 / half) + wide * 0.12;
    camera.position.set(at.x + Math.sin(turn) * Math.cos(up) * far, at.y + Math.sin(up) * far, at.z + Math.cos(turn) * Math.cos(up) * far);
    camera.near = Math.max(0.5, far - 45); camera.far = far + 60; camera.lookAt(at); camera.updateProjectionMatrix();
    for (const [n, z] of Object.entries(zones)) {
      const a = A.built.includes(n), b = B.built.includes(n), late = cl((q - i - 0.55) / 0.42), quick = cl((q - i - 0.3) / 0.3);
      z.built = a && b ? 1 : b ? ease(late) : a ? 1 - ease(quick) : 0;
      z.plane.constant = z.built * 3.4 - 0.2; z.ink.opacity = mix(0.1, 0.3, z.built);
    }
    for (const [n, m] of links) m.opacity = zones[n].built;
    // the robots at work
    arms.forEach(([pose, k]) => { const t = clock * 0.9 + k * 1.7; pose(Math.sin(t * 0.7) * 0.9 + (k % 2 ? Math.PI : 0), 0.55 + Math.sin(t) * 0.22, 1.35 + Math.cos(t * 1.3) * 0.25); });
    const s = clock * 0.16, side = (s % 1) * 2 * (RUN.w * 2 + Math.PI * RUN.d), L = RUN.w * 2, C = Math.PI * RUN.d; let x, zz, r;
    if (side < L) { x = -RUN.w + side; zz = RUN.d; r = 0; } else if (side < L + C) { const o = (side - L) / RUN.d; x = RUN.w + Math.sin(o) * RUN.d; zz = Math.cos(o) * RUN.d; r = o; } else if (side < 2 * L + C) { x = RUN.w - (side - L - C); zz = -RUN.d; r = Math.PI; } else { const o = (side - 2 * L - C) / RUN.d; x = -RUN.w - Math.sin(o) * RUN.d; zz = -Math.cos(o) * RUN.d; r = Math.PI + o; }
    dog.position.set(RUN.x + x, Math.abs(Math.sin(clock * 6)) * 0.03, RUN.z + zz); dog.rotation.y = r; paws.forEach((p, k) => (p.rotation.z = Math.sin(clock * 6 + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.42));
    legs.forEach((g, k) => (g.rotation.x = Math.sin(clock * 2.2 + k * Math.PI) * 0.3)); hands.forEach((g, k) => (g.rotation.x = -Math.sin(clock * 2.2 + k * Math.PI) * 0.35));
    const load = (clock * 0.22) % 1, press = load < 0.7 ? load / 0.7 : 1 - (load - 0.7) / 0.3; ram.position.y = -0.12 - press * 0.2; deck.forEach(([m, k]) => (m.position.y = -k * press * 0.2));
    const p = clock * 0.5, col = Math.floor(p) % 3, next = (col + 1) % 3, go = ease(cl((p % 1 - 0.6) / 0.4)); head.position.x = BX + 1.02 + mix(col, next, go) * 0.58; tips.position.y = -0.2 * Math.max(0, Math.sin(cl((p % 1) / 0.6) * Math.PI * 3)); tips.position.z = (Math.floor(p / 3) % 2 ? 0.22 : -0.2);
    picker(Math.PI / 2 - Math.sin(clock * 0.6) * 1.35, 0.6 + Math.sin(clock * 1.2) * 0.14, 1.3 + Math.cos(clock * 1.2) * 0.12); pump.rotation.z = -clock * 1.6;
    gl.render(scene, camera);
    const show = q < 0.35 ? 1 : cl((q - STOPS.length + 1.25) * 8);
    for (const n in labels) { const l = labels[n]; v.set(...LABELS[n]).project(camera); l.style.opacity = show; l.style.transform = `translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H}px) translate(-50%,-50%)`; }
  }
  return draw;
}
window.openSpace = start;
