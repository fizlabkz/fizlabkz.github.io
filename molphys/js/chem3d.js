/* Атом мен молекуланың 3D модельдері: Бор моделі, шар-таяқша моделі, VSEPR бойынша кеңістіктік пішін */
import * as THREE from "three";
import { byZ, bySym, config } from "./elements.js";

/* CPK түстері және радиустар (Å) */
export const CPK = { H: 0xf2f2f2, C: 0x3a3f47, N: 0x3050f8, O: 0xff2a1f, F: 0x90e050, Cl: 0x1ff01f, Br: 0xa62929, I: 0x940094, S: 0xffd02a, P: 0xff8000, B: 0xffb5b5, Si: 0xdaa520, Na: 0xab5cf2, K: 0x8f40d4, Mg: 0x8aff00, Ca: 0x3dff00, Fe: 0xe06633, He: 0xd9ffff, Ne: 0xb3e3f5, Li: 0xcc80ff };
const COV = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Cl: 1.02, Br: 1.2, I: 1.39, S: 1.05, P: 1.07, B: 0.84, Si: 1.11, Na: 1.66, K: 2.03, Mg: 1.41, Ca: 1.76 };
export const VALENCE = { H: 1, C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1, I: 1, S: 2, P: 3, B: 3, Si: 4 };
export const MAXV = { ...VALENCE, S: 6, P: 5 };
const VE = { H: 1, C: 4, N: 5, O: 6, F: 7, Cl: 7, Br: 7, I: 7, S: 6, P: 5, B: 3, Si: 4 };

/* ---------------- молекула: граф → кеңістіктік координаттар ---------------- */
export function bondSum(m, i) { return m.bonds.reduce((s, b) => s + (b[0] === i || b[1] === i ? (b[2] || 1) : 0), 0); }
export function lonePairs(m, i) { const el = m.atoms[i]; if (!(el in VE)) return 0; return Math.max(0, Math.floor((VE[el] - bondSum(m, i)) / 2)); }

export function layout(m, iters = 700) {
  const n = m.atoms.length; if (!n) return [];
  if (m.fixed) return m.fixed.map(p => p.slice());
  const P = m.pos && m.pos.length === n ? m.pos.map(p => p.slice()) : m.atoms.map((_, i) => [Math.cos(i * 2.4) * (1 + i * 0.3), Math.sin(i * 1.7) * (1 + i * 0.2), Math.sin(i * 3.1) * 0.15]);
  const nb = m.atoms.map(() => []); m.bonds.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); });
  const len = b => { const r = (COV[m.atoms[b[0]]] || 0.8) + (COV[m.atoms[b[1]]] || 0.8); return r * (b[2] === 3 ? 0.78 : b[2] === 2 ? 0.87 : 1); };
  const blen = (i, j) => len(m.bonds.find(b => (b[0] === i && b[1] === j) || (b[0] === j && b[1] === i)));
  /* VSEPR: орталық атомның айналасындағы бұрыш (домендер саны және жалғыз жұптар бойынша) */
  const angleAt = i => { const d = nb[i].length, lp = lonePairs(m, i), D = d + lp;
    if (D <= 2) return 180; if (D === 3) return lp ? 119 : 120; if (D === 4) return [109.5, 107, 104.5][lp] ?? 104.5; return d > 4 ? 90 : 109.5; };
  /* 1–3 қашықтықтар: көршілес екі атомның арақашықтығы косинус теоремасы бойынша */
  const T13 = [];
  for (let i = 0; i < n; i++) { const th = angleAt(i) * Math.PI / 180; const ns = nb[i];
    for (let a = 0; a < ns.length; a++) for (let b = a + 1; b < ns.length; b++) { const la = blen(i, ns[a]), lb = blen(i, ns[b]); T13.push([ns[a], ns[b], Math.sqrt(la * la + lb * lb - 2 * la * lb * Math.cos(th)), ns.length > 4]); } }
  const add = (p, v, s) => { p[0] += v[0] * s; p[1] += v[1] * s; p[2] += v[2] * s; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = v => Math.hypot(v[0], v[1], v[2]) || 1e-6;
  /* жазық топтар: қос байланыстың екі ұшы және олардың көршілері бір жазықтықта жатады */
  const sp2 = new Set(m.bonds.filter(b => (b[2] || 1) === 2).flatMap(b => [b[0], b[1]]));
  const PL = m.bonds.filter(b => (b[2] || 1) === 2 || (sp2.has(b[0]) && sp2.has(b[1]))).map(([a, b]) => [a, b, [...new Set([a, b, ...nb[a], ...nb[b]])]]).filter(x => x[2].length > 3);
  const LIN = []; for (let i = 0; i < n; i++) if (nb[i].length === 2 && angleAt(i) === 180) LIN.push([i, nb[i][0], nb[i][1]]);
  const isN13 = new Set(T13.map(([a, b]) => a < b ? a + "," + b : b + "," + a));
  for (let it = 0; it < iters; it++) {
    const step = 0.08 * (1 - it / iters) + 0.01;
    const F = P.map(() => [0, 0, 0]);
    for (const b of m.bonds) { const d = sub(P[b[1]], P[b[0]]), r = nrm(d), k = (r - len(b)) / r; add(F[b[0]], d, k); add(F[b[1]], d, -k); }
    for (const [a, b, L0, soft] of T13) { const d = sub(P[b], P[a]), r = nrm(d), k = (soft ? 0.3 : 0.6) * (r - L0) / r; if (soft && r > L0) continue; add(F[a], d, k); add(F[b], d, -k); }
    /* алыс атомдардың тебілуі (сақина, жазықтық) */
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (nb[i].includes(j) || isN13.has(i + "," + j)) continue; const d = sub(P[j], P[i]), r = nrm(d); if (r > 3.5) continue; const k = 0.12 / (r * r * r); add(F[i], d, -k); add(F[j], d, k); }
    for (const [i, a, b] of LIN) { const mid = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2, (P[a][2] + P[b][2]) / 2], d = sub(mid, P[i]); add(F[i], d, 0.5); add(F[a], d, -0.25); add(F[b], d, -0.25); }
    if (it > 30) for (const [a, b, S] of PL) {
      const c = S.find(x => x !== a && x !== b && nb[a].includes(x)) ?? S.find(x => x !== a && x !== b);
      const u = sub(P[b], P[a]), v = sub(P[c], P[a]), nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = nrm(nn);
      for (const x of S) { const h = (sub(P[x], P[a])[0] * nn[0] + sub(P[x], P[a])[1] * nn[1] + sub(P[x], P[a])[2] * nn[2]) / (l * l); add(F[x], nn, -h * 0.4); }
    }
    for (let i = 0; i < n; i++) { add(F[i], P[i], -0.002); add(P[i], F[i], step * 4); }
    /* бастапқы жазық күйден шығу үшін аздап «шайқау» */
    if (it < 40) for (let i = 0; i < n; i++) P[i][2] += Math.sin(i * 12.9898 + it) * 0.01;
  }
  const c = [0, 0, 0]; P.forEach(p => add(c, p, 1 / n)); P.forEach(p => add(p, c, -1));
  return P;
}

const sphereGeo = new THREE.SphereGeometry(1, 28, 20), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
sphereGeo.userData.shared = cylGeo.userData.shared = true;
export function moleculeGroup(m, { scale = 1, bondColor = 0xb8c2cc } = {}) {
  const P = layout(m); m.pos = P;
  const g = new THREE.Group();
  const mats = {}; const mat = el => mats[el] || (mats[el] = new THREE.MeshStandardMaterial({ color: CPK[el] ?? 0xff66cc, roughness: 0.35, metalness: 0.05 }));
  const bmat = new THREE.MeshStandardMaterial({ color: bondColor, roughness: 0.5 });
  m.atoms.forEach((el, i) => { const r = el === "H" ? 0.25 : 0.38 + (COV[el] || 0.8) * 0.12; const s = new THREE.Mesh(sphereGeo, mat(el)); s.scale.setScalar(r * scale); s.position.set(P[i][0] * scale, P[i][1] * scale, P[i][2] * scale); s.userData.atom = i; g.add(s); });
  for (const [a, b, o = 1] of m.bonds) {
    const pa = new THREE.Vector3(...P[a]).multiplyScalar(scale), pb = new THREE.Vector3(...P[b]).multiplyScalar(scale), d = pb.clone().sub(pa), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q).multiplyScalar(0.14 * scale);
    const offs = o === 1 ? [0] : o === 2 ? [-0.5, 0.5] : [-1, 0, 1];
    for (const k of offs) { const c = new THREE.Mesh(cylGeo, bmat); c.scale.set(0.07 * scale, L, 0.07 * scale); c.quaternion.copy(q); c.position.copy(pa).add(pb).multiplyScalar(0.5).add(side.clone().multiplyScalar(k)); g.add(c); }
  }
  return g;
}

/* Хилл жүйесі бойынша формула: C, H, сосын әліпби */
const SUB = s => String(s).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
export function formula(atoms) {
  const c = {}; atoms.forEach(a => c[a] = (c[a] || 0) + 1);
  const keys = Object.keys(c).sort((a, b) => (c.C ? (a === "C" ? -1 : b === "C" ? 1 : a === "H" ? -1 : b === "H" ? 1 : 0) : 0) || a.localeCompare(b));
  return keys.map(k => k + (c[k] > 1 ? SUB(c[k]) : "")).join("");
}
export const formulaKey = atoms => formula(atoms).replace(/[₀-₉]/g, d => "0123456789"["₀₁₂₃₄₅₆₇₈₉".indexOf(d)]);

/* ---------------- атом: Бор моделі ---------------- */
export function atomGroup(Z, N, E = Z, { scale = 1 } = {}) {
  const g = new THREE.Group();
  const nuc = new THREE.Group(); g.add(nuc);
  const pm = new THREE.MeshStandardMaterial({ color: 0xe5484d, roughness: 0.35 }), nm = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.4 });
  const A = Z + N, rN = 0.16 * Math.cbrt(Math.max(1, A)) * scale;
  /* нуклондарды шар ішіне орналастыру (Фибоначчи спиралі бойынша қабаттар) */
  const kinds = Array.from({ length: A }, (_, i) => i < Z ? "p" : "n");
  for (let i = A - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  /* нуклондарды шар ішіне тығыз орналастыру: детерминистік кездейсоқ нүктелер + тебілу */
  let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = []; for (let i = 0; i < A; i++) { let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1); P.push([x * rN, y * rN, z * rN]); }
  const d0 = 0.2 * scale;
  for (let it = 0; it < (A > 1 ? 40 : 0); it++) for (let i = 0; i < A; i++) {
    for (let j = i + 1; j < A; j++) { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], dz = P[j][2] - P[i][2], r = Math.hypot(dx, dy, dz) || 1e-4; if (r < d0) { const k = (d0 - r) / r * 0.5; P[i][0] -= dx * k; P[i][1] -= dy * k; P[i][2] -= dz * k; P[j][0] += dx * k; P[j][1] += dy * k; P[j][2] += dz * k; } }
    const r = Math.hypot(...P[i]); if (r > rN) P[i] = P[i].map(v => v * rN / r);
  }
  for (let i = 0; i < A; i++) { const s = new THREE.Mesh(sphereGeo, kinds[i] === "p" ? pm : nm); s.scale.setScalar(0.11 * scale); s.position.set(...P[i]); nuc.add(s); }
  /* электрон қабаттары */
  const shells = Z > 0 ? shellsFor(E) : [];
  const em = new THREE.MeshStandardMaterial({ color: 0x3fa9ff, emissive: 0x1a6fd0, emissiveIntensity: 0.6, roughness: 0.3 });
  const om = new THREE.LineBasicMaterial({ color: 0x7fa6c9, transparent: true, opacity: 0.45 });
  const elec = [];
  shells.forEach((k, si) => {
    const R = (0.75 + si * 0.55) * scale + rN;
    const ring = new THREE.Group(); ring.rotation.set(si * 0.5 + 0.3, si * 0.9, 0); g.add(ring);
    const circ = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 97 }, (_, i) => new THREE.Vector3(Math.cos(i / 96 * Math.PI * 2) * R, 0, Math.sin(i / 96 * Math.PI * 2) * R)));
    ring.add(new THREE.Line(circ, om));
    for (let j = 0; j < k; j++) { const e = new THREE.Mesh(sphereGeo, em); e.scale.setScalar(0.07 * scale); ring.add(e); elec.push({ e, R, a: j / k * Math.PI * 2, w: 1.2 / (si + 1) }); }
  });
  return { group: g, update(dt) { nuc.rotation.y += dt * 0.3; for (const x of elec) { x.a += x.w * dt; x.e.position.set(Math.cos(x.a) * x.R, 0, Math.sin(x.a) * x.R); } }, radius: shells.length ? (0.75 + (shells.length - 1) * 0.55) * scale + rN : rN };
}
/* бейтарап емес атом үшін де қабаттар (E электрон) */
export function shellsFor(E) { if (E <= 0) return []; return config(Math.min(118, E)).shells; }
export { byZ, bySym };

/* ---------------- молекулалар кітапханасы ---------------- */
const M = (atoms, bonds, fixed) => fixed ? { atoms, bonds, fixed } : { atoms, bonds };
export const MOLS = {
  H2: { n: ["Сутегі", "Водород", "Hydrogen"], m: M(["H", "H"], [[0, 1]]) },
  O2: { n: ["Оттек", "Кислород", "Oxygen"], m: M(["O", "O"], [[0, 1, 2]]) },
  N2: { n: ["Азот", "Азот", "Nitrogen"], m: M(["N", "N"], [[0, 1, 3]]) },
  H2O: { n: ["Су", "Вода", "Water"], m: M(["O", "H", "H"], [[0, 1], [0, 2]]), f: ["Бұрыштық молекула, бұрышы ≈ 104,5°. Оттектің екі жалғыз электрон жұбы сутектерді «итереді».", "Угловая молекула, угол ≈ 104,5°. Две неподелённые пары кислорода «отталкивают» водороды.", "Bent molecule, angle ≈ 104.5°. Oxygen's two lone pairs push the hydrogens together."] },
  CO2: { n: ["Көмірқышқыл газы", "Углекислый газ", "Carbon dioxide"], m: M(["C", "O", "O"], [[0, 1, 2], [0, 2, 2]]), f: ["Сызықтық молекула (180°). Парниктік газ.", "Линейная молекула (180°). Парниковый газ.", "Linear molecule (180°). A greenhouse gas."] },
  CH4: { n: ["Метан", "Метан", "Methane"], m: M(["C", "H", "H", "H", "H"], [[0, 1], [0, 2], [0, 3], [0, 4]]), f: ["Тетраэдр, бұрышы 109,5°. Табиғи газдың негізі.", "Тетраэдр, угол 109,5°. Основа природного газа.", "Tetrahedron, 109.5°. The main part of natural gas."] },
  NH3: { n: ["Аммиак", "Аммиак", "Ammonia"], m: M(["N", "H", "H", "H"], [[0, 1], [0, 2], [0, 3]]), f: ["Үшбұрышты пирамида (≈107°).", "Тригональная пирамида (≈107°).", "Trigonal pyramid (≈107°)."] },
  HCl: { n: ["Хлорсутек", "Хлороводород", "Hydrogen chloride"], m: M(["Cl", "H"], [[0, 1]]) },
  CO: { n: ["Иіс газы", "Угарный газ", "Carbon monoxide"], m: M(["C", "O"], [[0, 1, 3]]) },
  HCN: { n: ["Көгерткіш қышқыл", "Синильная кислота", "Hydrogen cyanide"], m: M(["C", "H", "N"], [[0, 1], [0, 2, 3]]) },
  H2O2: { n: ["Сутек асқын тотығы", "Пероксид водорода", "Hydrogen peroxide"], m: M(["O", "O", "H", "H"], [[0, 1], [0, 2], [1, 3]]) },
  C2H2: { n: ["Ацетилен", "Ацетилен", "Acetylene"], m: M(["C", "C", "H", "H"], [[0, 1, 3], [0, 2], [1, 3]]) },
  C2H4: { n: ["Этилен", "Этилен", "Ethylene"], m: M(["C", "C", "H", "H", "H", "H"], [[0, 1, 2], [0, 2], [0, 3], [1, 4], [1, 5]]) },
  C2H6: { n: ["Этан", "Этан", "Ethane"], m: M(["C", "C", "H", "H", "H", "H", "H", "H"], [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]]) },
  CH2O: { n: ["Формальдегид", "Формальдегид", "Formaldehyde"], m: M(["C", "O", "H", "H"], [[0, 1, 2], [0, 2], [0, 3]]) },
  CH4O: { n: ["Метанол", "Метанол", "Methanol"], m: M(["C", "O", "H", "H", "H", "H"], [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5]]) },
  C2H6O: { n: ["Этил спирті", "Этанол", "Ethanol"], m: M(["C", "C", "O", "H", "H", "H", "H", "H", "H"], [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8]]) },
  C2H4O2: { n: ["Сірке қышқылы", "Уксусная кислота", "Acetic acid"], m: M(["C", "C", "O", "O", "H", "H", "H", "H"], [[0, 1], [1, 2, 2], [1, 3], [0, 4], [0, 5], [0, 6], [3, 7]]) },
  CH4N2O: { n: ["Мочевина", "Мочевина", "Urea"], m: M(["C", "O", "N", "N", "H", "H", "H", "H"], [[0, 1, 2], [0, 2], [0, 3], [2, 4], [2, 5], [3, 6], [3, 7]]) },
  C2H5NO2: { n: ["Глицин (амин қышқылы)", "Глицин (аминокислота)", "Glycine (amino acid)"], m: M(["N", "C", "C", "O", "O", "H", "H", "H", "H", "H"], [[0, 1], [1, 2], [2, 3, 2], [2, 4], [0, 5], [0, 6], [1, 7], [1, 8], [4, 9]]) },
  C6H6: { n: ["Бензол", "Бензол", "Benzene"], m: M(["C", "C", "C", "C", "C", "C", "H", "H", "H", "H", "H", "H"], [[0, 1, 2], [1, 2], [2, 3, 2], [3, 4], [4, 5, 2], [5, 0], [0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]], [...Array(6)].map((_, i) => [1.39 * Math.cos(i * Math.PI / 3), 1.39 * Math.sin(i * Math.PI / 3), 0]).concat([...Array(6)].map((_, i) => [2.48 * Math.cos(i * Math.PI / 3), 2.48 * Math.sin(i * Math.PI / 3), 0]))), f: ["Жазық алтыбұрышты сақина.", "Плоское шестиугольное кольцо.", "A flat hexagonal ring."] },
  O3: { n: ["Озон", "Озон", "Ozone"], m: M(["O", "O", "O"], [[0, 1, 2], [0, 2]]) },
  SO2: { n: ["Күкірт диоксиді", "Диоксид серы", "Sulfur dioxide"], m: M(["S", "O", "O"], [[0, 1, 2], [0, 2, 2]]) }
};
