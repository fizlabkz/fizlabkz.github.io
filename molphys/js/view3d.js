/* Үш өлшемді көрініс: three.js негізіндегі ортақ көмекші (тышқанмен айналдыру, жақындату) */
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { COL } from "./sims-core.js";

export { THREE };
const col = (c, fb = "#888") => new THREE.Color((c && c.trim()) || fb);

export class View3D {
  /* cv – бар canvas элементі; box – модель бірлігіндегі көлем [sx, sy, sz]; бұл көлем көрініс ортасына орналасады */
  constructor(cv, { box = [100, 100, 100], cam = [0.55, 0.45, 1.25], fov = 40 } = {}) {
    this.cv = cv;
    this.W = +cv.getAttribute("width"); this.H = +cv.getAttribute("height");
    cv.style.aspectRatio = this.W + " / " + this.H; cv.style.touchAction = "none"; cv.style.cursor = "grab";
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, this.W / this.H, 0.01, 100);
    const S = 1 / Math.max(...box); this.S = S;
    this.root = new THREE.Group(); this.root.scale.setScalar(S);
    this.root.position.set(-box[0] * S / 2, -box[1] * S / 2, -box[2] * S / 2);
    this.scene.add(this.root);
    const d = 1.0; this.camera.position.set(cam[0] * d, cam[1] * d, cam[2] * d);
    this.controls = new OrbitControls(this.camera, cv);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08; this.controls.enablePan = false;
    this.controls.minDistance = 0.4; this.controls.maxDistance = 4;
    this.controls.autoRotate = false;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
    const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 1.5); this.scene.add(dl);
    this.theme();
    if (cv.parentElement && !cv.parentElement.querySelector(".hint3d")) { const h = document.createElement("span"); h.className = "hint3d"; h.textContent = "3D · сүйреп айналдырыңыз, дөңгелекпен жақындатыңыз"; cv.parentElement.appendChild(h); }
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv.parentElement || cv);
    this.resize();
  }
  theme() { this.scene.background = col(COL["sim-bg"], "#f4f6fa"); }
  resize() {
    const w = this.cv.parentElement ? this.cv.parentElement.clientWidth : this.W;
    if (!w) return;
    this.renderer.setSize(w, w * this.H / this.W, false);
    this.camera.aspect = this.W / this.H; this.camera.updateProjectionMatrix();
  }
  /* сымдық қорап (ыдыс) */
  box(sx, sy, sz, color, x0 = 0, y0 = 0, z0 = 0, faces = true) {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    const grp = new THREE.Group(); grp.position.set(x0 + sx / 2, y0 + sy / 2, z0 + sz / 2);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: col(color || COL.ink, "#333") }));
    grp.add(e);
    if (faces) grp.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(color || COL.accent), transparent: true, opacity: 0.05, depthWrite: false, side: THREE.BackSide })));
    this.root.add(grp); return grp;
  }
  /* көп бөлшек: InstancedMesh */
  particles(n, r, color, seg = 14) {
    const geo = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 });
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const c = col(color);
    for (let i = 0; i < n; i++) m.setColorAt(i, c);
    this.root.add(m);
    const o = new THREE.Object3D();
    const api = {
      mesh: m,
      set(i, x, y, z, s = 1) { o.position.set(x, y, z); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); },
      color(i, c) { m.setColorAt(i, c instanceof THREE.Color ? c : col(c)); m.instanceColor.needsUpdate = true; },
      count(k) { m.count = k; },
      done() { m.instanceMatrix.needsUpdate = true; },
      visible(v) { m.visible = v; }
    };
    return api;
  }
  sphere(r, color, opts = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshStandardMaterial({ color: col(color), roughness: 0.35, ...opts }));
    this.root.add(m); return m;
  }
  /* сызық (із) */
  line(max, color) {
    const pos = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col(color) }));
    l.frustumCulled = false; this.root.add(l);
    return {
      obj: l,
      set(pts) { const n = Math.min(max, pts.length); for (let i = 0; i < n; i++) { pos[i * 3] = pts[i].x; pos[i * 3 + 1] = pts[i].y; pos[i * 3 + 2] = pts[i].z || 0; }
        g.attributes.position.needsUpdate = true; g.setDrawRange(0, n); }
    };
  }
  /* мәтін белгісі (спрайт) */
  label(text, color, size = 14) {
    const c = document.createElement("canvas"), x = c.getContext("2d"), f = 48;
    x.font = `600 ${f}px Inter, sans-serif`; const w = Math.ceil(x.measureText(text).width) + 20;
    c.width = w; c.height = f + 20; x.font = `600 ${f}px Inter, sans-serif`; x.fillStyle = color || COL.ink; x.textBaseline = "middle"; x.fillText(text, 10, c.height / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.scale.set(size * w / c.height, size, 1); this.root.add(s); return s;
  }
  render() { this.controls.update(); this.renderer.render(this.scene, this.camera); }
  dispose() {
    this.ro.disconnect(); this.controls.dispose();
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    this.renderer.dispose(); this.renderer.forceContextLoss?.();
  }
}

/* температураға сәйкес түс: суық – көк, ыстық – қызыл */
export function heatColor(u) {
  u = Math.max(0, Math.min(1, u));
  return new THREE.Color().setHSL(0.62 - 0.62 * u, 0.75, 0.52);
}
