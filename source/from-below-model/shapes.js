import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const finish = (color, options) => new T.MeshStandardMaterial({ color, roughness: 0.6, ...options });
export const white = finish(0xf1f1ec, { roughness: 0.5 });
export const steel = finish(0xa9b0b6, { roughness: 0.4, metalness: 0.5 });
export const black = finish(0x23272e);
export const oak = finish(0xdcb98c);
export const grass = finish(0x4c7a35, { roughness: 0.95 });
export const concrete = finish(0xbdb8ad, { roughness: 0.9 });
export const glass = finish(0x86b3c6, { roughness: 0.2, metalness: 0.4 });
export const clear = finish(0xa8d5e2, { transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide });

const colors = new Map();
const unit = { box: new T.BoxGeometry(1, 1, 1), ball: new T.IcosahedronGeometry(1, 3), pole: new T.CylinderGeometry(1, 1, 1, 12) };

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
// A material or a plain colour number.
export function mesh(parent, geometry, material, x, y, z) {
  if (typeof material === "number") {
    if (!colors.has(material)) colors.set(material, finish(material));
    material = colors.get(material);
  }
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// Width, height, depth, then the middle of the footprint and the height it stands on.
export function box(parent, w, h, d, x, y, z, material) {
  const m = mesh(parent, unit.box, material, x, y + h / 2, z);
  m.scale.set(w, h, d);
  return m;
}
export function sphere(parent, r, x, y, z, material) {
  const m = mesh(parent, unit.ball, material, x, y, z);
  m.scale.setScalar(r);
  return m;
}
export function rod(parent, from, to, r, material) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to);
  const m = mesh(parent, unit.pole, material, 0, 0, 0);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.scale.set(r, a.distanceTo(b), r);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return m;
}
// Joins everything of one material into one mesh, so that a stage takes few draw calls.
export function batch(root) {
  root.updateMatrixWorld(true);
  const parts = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.clearGroups();
    g.applyMatrix4(m.matrixWorld);
    if (!parts.has(m.material)) parts.set(m.material, []);
    parts.get(m.material).push(g);
  });
  root.clear();
  for (const [material, list] of parts) {
    const m = new T.Mesh(mergeGeometries(list), material);
    m.castShadow = !material.transparent && !material.isMeshBasicMaterial;
    m.receiveShadow = true;
    root.add(m);
  }
}

export const backdrop = new T.Color(0x0d1119);
export function ground(scene) {
  scene.fog = new T.Fog(backdrop, 260, 620);
  const g = group(scene);
  for (const [cell, color, y] of [[4, 0x1d2632, 0.01], [20, 0x3a4a60, 0.02]]) {
    const lines = new T.GridHelper(480, 480 / cell, color, color);
    lines.position.y = y;
    g.add(lines);
  }
  const floor = mesh(g, new T.PlaneGeometry(900, 900), new T.ShadowMaterial({ opacity: 0.6 }), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return g;
}

// A simple stand-in for a research campus: one round building, halls and domes around it.
export function campus(root) {
  const g = group(root);
  const disc = new T.CylinderGeometry(1, 1, 1, 48), dome = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    mesh(g, disc, glass, 0, 1.4 + i * 2.6, 0).scale.set(15, 2.2, 15);
    mesh(g, disc, white, 0, 2.7 + i * 2.6, 0).scale.set(15.6, 0.4, 15.6);
  }
  mesh(g, disc, grass, 0, 11, 0).scale.set(14, 0.3, 14);
  mesh(g, dome, glass, 0, 11, 0).scale.set(6, 4, 6);
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5, x = Math.cos(a) * 40, z = Math.sin(a) * 36;
    box(g, 20, 0.2, 14, x, 0, z, black);
    if (k % 3 === 0) {
      mesh(g, dome, glass, x - 4, 0.2, z).scale.set(6, 5.5, 6);
      mesh(g, dome, white, x + 5.5, 0.2, z).scale.set(3.4, 3.2, 3.4);
    } else {
      box(g, 17, 4 + (k % 3) * 2, 10, x, 0.2, z, k % 2 ? glass : concrete);
      box(g, 17.8, 0.5, 10.8, x, 4.2 + (k % 3) * 2, z, white);
      for (let i = -3; i <= 3; i++) box(g, 0.4, 4 + (k % 3) * 2, 0.4, x + i * 2.6, 0.2, z - 5.1, white);
    }
    rod(g, [Math.cos(a) * 15, 0.3, Math.sin(a) * 15], [Math.cos(a) * 32, 0.3, Math.sin(a) * 29], 0.35, white);
  }
}
