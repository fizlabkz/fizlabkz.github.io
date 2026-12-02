/* «Молекулалар әлемі» беттеріне арналған 3D сахна: айналдыру, жақындату, VR (WebXR) және AR (model-viewer) */
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";

export { THREE };
export class Stage {
  /* cv – canvas; dist – камера қашықтығы; bg – фон түсі (null – мөлдір) */
  constructor(cv, { dist = 6, bg = 0x0b1422, auto = 0.6, fov = 40, xr = false } = {}) {
    this.cv = cv;
    cv.style.touchAction = "none"; cv.style.cursor = "grab";
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: bg == null });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.xr.enabled = xr;
    this.scene = new THREE.Scene();
    if (bg != null) this.scene.background = new THREE.Color(bg);
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 200);
    this.camera.position.set(0, dist * 0.25, dist); this.dist = dist;
    this.controls = new OrbitControls(this.camera, cv);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: dist * 0.3, maxDistance: dist * 3, autoRotate: auto > 0, autoRotateSpeed: auto });
    this.controls.addEventListener("start", () => { this.controls.autoRotate = false; });
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.7));
    const dl = new THREE.DirectionalLight(0xffffff, 1.8); dl.position.set(3, 5, 4); this.scene.add(dl);
    const rl = new THREE.DirectionalLight(0x88aaff, 0.6); rl.position.set(-4, -2, -3); this.scene.add(rl);
    this.content = new THREE.Group(); this.scene.add(this.content);
    this.ticks = []; this.last = performance.now();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv.parentElement || cv); this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }
  resize() {
    const p = this.cv.parentElement, w = p ? p.clientWidth : 600, h = p ? p.clientHeight || w * 0.62 : 400;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    /* тар экранда (телефон) нысан толық сыйсын */
    const want = Math.hypot(1, 0.25) * this.dist * Math.max(1, 1.25 / this.camera.aspect); this.camera.position.setLength(want);
  }
  set(obj) { /* мазмұнды ауыстыру */
    for (const o of [...this.content.children]) { this.content.remove(o); disposeTree(o); }
    if (obj) this.content.add(obj);
  }
  onTick(f) { this.ticks.push(f); }
  tick() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    for (const f of this.ticks) f(dt, now / 1000);
    if (!this.renderer.xr.isPresenting) this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  /* VR режимінде нысанды көз алдына орналастыру */
  async vrButton(box) {
    const { VRButton } = await import("./vendor/VRButton.js");
    const ok = navigator.xr && await navigator.xr.isSessionSupported("immersive-vr").catch(() => false);
    if (!ok) return false;
    const b = VRButton.createButton(this.renderer); b.removeAttribute("style"); b.className = "btn"; box.appendChild(b);
    this.renderer.xr.addEventListener("sessionstart", () => { this.content.position.set(0, 1.4, -1.6); this.content.scale.setScalar(0.25); });
    this.renderer.xr.addEventListener("sessionend", () => { this.content.position.set(0, 0, 0); this.content.scale.setScalar(1); });
    return true;
  }
  dispose() {
    this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controls.dispose();
    disposeTree(this.scene); this.renderer.dispose(); this.renderer.forceContextLoss?.();
  }
}
export function disposeTree(o) {
  o.traverse(x => { if (x.geometry && !x.geometry.userData.shared) x.geometry.dispose(); if (x.material) { const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
}

/* AR: нысанды GLB-ге айналдырып, model-viewer арқылы ашу (Android – Scene Viewer / WebXR, iPhone – Quick Look) */
let mvLoading = null;
export async function openAR(object3d, title = "") {
  const { GLTFExporter } = await import("./vendor/GLTFExporter.js");
  if (!mvLoading) mvLoading = import("./vendor/model-viewer.min.js");
  const clone = object3d.clone(true); clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0);
  /* AR-да нысан шамамен 25 см болсын */
  const box = new THREE.Box3().setFromObject(clone), size = box.getSize(new THREE.Vector3()).length() || 1;
  const root = new THREE.Group(); clone.scale.multiplyScalar(0.25 / size); root.add(clone);
  const c = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3()); clone.position.sub(c); clone.position.y += 0.15;
  const glb = await new GLTFExporter().parseAsync(root, { binary: true });
  const url = URL.createObjectURL(new Blob([glb], { type: "model/gltf-binary" }));
  await mvLoading;
  const dlg = document.createElement("dialog"); dlg.className = "ardlg";
  dlg.innerHTML = `<div class="row between"><strong></strong><button type="button" class="btn small" data-close>✕</button></div>
    <model-viewer src="${url}" ar ar-modes="webxr scene-viewer quick-look" ar-scale="auto" camera-controls auto-rotate shadow-intensity="1" exposure="1.1" style="width:100%;height:min(70vh,520px);background:#0b1422;border-radius:10px">
      <button slot="ar-button" class="btn primary arbtn"></button></model-viewer>
    <p class="small muted arhint"></p>`;
  dlg.querySelector("strong").textContent = title;
  document.body.appendChild(dlg);
  return { dlg, url, close() { dlg.close(); dlg.remove(); URL.revokeObjectURL(url); } };
}
