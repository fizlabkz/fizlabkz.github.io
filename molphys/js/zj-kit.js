/* Зертханалық жұмыстарға арналған 3D құрал-жабдықтар (бірлік – сантиметр) және график көмекшілері */
import { THREE } from "./view3d.js";
import { COL, axes, fmt } from "./sims-core.js";

const C = (c, fb) => new THREE.Color((c && String(c).trim()) || fb);
export const glassMat = () => new THREE.MeshStandardMaterial({ color: 0xd6ecf7, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
export const metalMat = (c = 0xb8bec6, r = 0.35) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.75 });
export const plainMat = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 });

/* судың түсі: суық – көкшіл, ыстық – қызғылт сары */
export function waterColor(T) {
  const u = Math.max(0, Math.min(1, (T - 5) / 90));
  return new THREE.Color().setHSL(0.56 - 0.5 * u, 0.55 + 0.2 * u, 0.62 - 0.08 * u);
}

/* канвас-текстура (сызғыш, шкала) */
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function kit(v3) {
  const root = v3.root;
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); root.add(o); return o; };
  const K = {
    add,
    /* үстел беті */
    table(w, d, x = 0, z = 0) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), plainMat(0xc9a77c, 0.8));
      m.position.set(x, -0.5, z); root.add(m); return m;
    },
    /* ашық шыны цилиндр (стақан, калориметр, мензурка) + ішіндегі сұйық */
    vessel(r, h, { x = 0, y = 0, z = 0, mat = null, bottom = true, liquid = 0x7fb8e6, seg = 40 } = {}) {
      const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg, 1, true), mat || glassMat()); wall.position.y = h / 2; g.add(wall);
      if (bottom) { const b = new THREE.Mesh(new THREE.CircleGeometry(r, seg), mat || glassMat()); b.rotation.x = -Math.PI / 2; b.position.y = 0.02; g.add(b); }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, Math.max(0.04, r * 0.02), 8, seg), new THREE.MeshStandardMaterial({ color: 0xbfd6e2, transparent: true, opacity: 0.6 }));
      rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
      const lg = new THREE.CylinderGeometry(r * 0.97, r * 0.97, 1, seg); lg.translate(0, 0.5, 0);
      const lm = new THREE.MeshStandardMaterial({ color: liquid, transparent: true, opacity: 0.72, roughness: 0.15 });
      const liq = new THREE.Mesh(lg, lm); liq.scale.y = 0.001; liq.visible = false; liq.renderOrder = 1; g.add(liq);
      const area = Math.PI * r * r * 0.97 * 0.97;
      return {
        g, r, h, liq, area,
        level(hc) { liq.visible = hc > 0.01; liq.scale.y = Math.max(0.001, Math.min(h * 0.98, hc)); },
        volume(ml) { this.level(ml / area); },
        color(c) { if (c instanceof THREE.Color) lm.color.copy(c); else if (typeof c === "number") lm.color.setHex(c); else lm.color.copy(C(c)); }
      };
    },
    /* калориметр: сыртқы ыдыс + ішкі металл стақан */
    calorimeter({ x = 0, z = 0, rOut = 5.2, hOut = 10, rIn = 3.6, hIn = 9 } = {}) {
      const outer = K.vessel(rOut, hOut, { x, z, mat: new THREE.MeshStandardMaterial({ color: 0xe8edf2, transparent: true, opacity: 0.28, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }) });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(rIn * 0.8, rIn * 0.8, 0.6, 24), plainMat(0x333a44));
      stand.position.set(0, 0.3, 0); outer.g.add(stand);
      const inner = K.vessel(rIn, hIn, { x, y: 0.6, z, mat: new THREE.MeshStandardMaterial({ color: 0xc7ccd3, metalness: 0.8, roughness: 0.25, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }) });
      return { outer, inner, x, z, top: 0.6 + hIn };
    },
    /* термометр: шыны түтік, резервуар, қызыл бағана, шкала; T – °C */
    thermometer({ len = 16, tmin = -10, tmax = 110 } = {}) {
      const g = new THREE.Group(); root.add(g);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, len, 16, 1, true), glassMat()); tube.position.y = len / 2; g.add(tube);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glassMat()); cap.position.y = len; g.add(cap);
      const red = new THREE.MeshStandardMaterial({ color: 0xd42a2a, roughness: 0.3 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), red); bulb.position.y = 0.1; g.add(bulb);
      const cg = new THREE.CylinderGeometry(0.11, 0.11, 1, 8); cg.translate(0, 0.5, 0);
      const col = new THREE.Mesh(cg, red); col.position.y = 0.4; g.add(col);
      const s0 = 1.2, s1 = len - 0.8;
      const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.9, s1 - s0 + 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(64, 512, (x, w, h) => {
        x.fillStyle = "#fbfbf4"; x.fillRect(0, 0, w, h); x.strokeStyle = "#222"; x.fillStyle = "#222"; x.font = "bold 15px sans-serif"; x.textAlign = "right";
        const pad = 512 * 0.4 / (s1 - s0 + 0.8);
        for (let t = tmin; t <= tmax; t += 2) { const y = h - pad - (t - tmin) / (tmax - tmin) * (h - 2 * pad); const big = t % 10 === 0;
          x.beginPath(); x.moveTo(0, y); x.lineTo(big ? 26 : 14, y); x.lineWidth = big ? 2 : 1; x.stroke(); if (big) x.fillText(String(t), w - 2, y + 5); }
      }), transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
      scale.position.set(0, (s0 + s1) / 2, -0.4); g.add(scale);
      return {
        g,
        set(T) { const u = Math.max(0, Math.min(1, (T - tmin) / (tmax - tmin))); col.scale.y = 0.6 + u * (s1 - s0 - 0.2); },
        at(x, y, z, tilt = 0.12) { g.position.set(x, y, z); g.rotation.z = tilt; }
      };
    },
    /* сызғыш: len см, бөлік құны 1 мм; жоғарғы беті – шкала */
    ruler(len, { x = 0, y = 0, z = 0, w = 2.6, rotY = 0, unit = "см", px = 40 } = {}) {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; root.add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.2, w), plainMat(0xf3f0e0, 0.6)); body.position.set(len / 2, 0.1, 0); g.add(body);
      const W = Math.min(8192, Math.round((len + 1) * px));
      const tex = canvasTex(W, 110, (c, cw, ch) => {
        c.fillStyle = "#f6f3e3"; c.fillRect(0, 0, cw, ch); c.strokeStyle = "#1b1b1b"; c.fillStyle = "#1b1b1b"; c.font = "bold 26px sans-serif"; c.textAlign = "center";
        const k = cw / (len + 1);
        for (let mm = 0; mm <= len * 10; mm++) { const X = (0.5 + mm / 10) * k, cm = mm % 10 === 0, half = mm % 5 === 0;
          c.lineWidth = cm ? 3 : 1.5; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, cm ? 46 : half ? 32 : 20); c.stroke();
          if (cm) c.fillText(String(mm / 10), X, 76); }
        c.font = "18px sans-serif"; c.textAlign = "left"; c.fillText(unit, 6, 102);
      });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(len + 1, w), new THREE.MeshBasicMaterial({ map: tex }));
      top.rotation.x = -Math.PI / 2; top.position.set(len / 2, 0.205, 0); g.add(top);
      return { g };
    },
    /* сандық таразы; display – мәтін спрайты */
    scale({ x = 0, z = 0, w = 9, d = 8 } = {}) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), plainMat(0x3b4350, 0.5)); b.position.y = 0.8; g.add(b);
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.38, w * 0.38, 0.25, 32), metalMat(0xd0d4da, 0.25)); pan.position.y = 1.72; g.add(pan);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, 1.0), new THREE.MeshBasicMaterial({ color: 0x9fd8a6 })); scr.position.set(0, 0.85, d / 2 + 0.01); g.add(scr);
      let lab = null;
      return { g, top: 1.85, show(text) { if (lab) { g.remove(lab); lab.material.map.dispose(); lab.material.dispose(); } lab = v3.label(text, "#0d3d14", 1.6); root.remove(lab); g.add(lab); lab.position.set(0, 3.4, d / 2); } };
    },
    /* штатив: табан, тік өзек, қысқыш */
    stand({ x = 0, z = 0, h = 40 } = {}) {
      const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
      const base = new THREE.Mesh(new THREE.BoxGeometry(14, 1, 9), plainMat(0x2f3640, 0.5)); base.position.set(0, 0.5, 0); g.add(base);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, h, 16), metalMat()); rod.position.set(-4.5, h / 2, 0); g.add(rod);
      return { g, rodX: x - 4.5, clamp(y, len = 7) { const c = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, 0.8), metalMat(0x8a9099)); c.position.set(-4.5 + len / 2, y, 0); g.add(c); return c; } };
    },
    label(text, color, size, x, y, z) { const l = v3.label(text, color || COL.ink, size); l.position.set(x, y, z); return l; },
    relabel(old, text, color, size) { const p = old.position.clone(), par = old.parent; par.remove(old); old.material.map.dispose(); old.material.dispose(); const l = v3.label(text, color || COL.ink, size); par.add(l); l.position.copy(p); return l; },
    /* сұйық ағыны (құю кезінде) */
    stream(color = 0x7fb8e6) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 8), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.7 }));
      m.visible = false; root.add(m);
      return { m, show(x, y0, y1, z = 0) { m.visible = true; m.position.set(x, (y0 + y1) / 2, z); m.scale.y = Math.max(0.01, y0 - y1); }, hide() { m.visible = false; } };
    }
  };
  return K;
}

/* қарапайым анимация: n секундта fn(u) шақырылады */
export class Tweens {
  constructor() { this.list = []; }
  run(dur, fn) { return new Promise(res => this.list.push({ t: 0, dur, fn, res })); }
  step(dt) { for (const a of this.list) { a.t += dt; const u = Math.min(1, a.t / a.dur); a.fn(u * u * (3 - 2 * u)); if (u >= 1) a.res(); } this.list = this.list.filter(a => a.t < a.dur); }
  get busy() { return this.list.length > 0; }
}

/* ---------- графиктер (2D canvas) ---------- */
function niceMax(v) { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
export { niceMax };
/* series: [{color, pts:[[x,y]], line:true|false, dash, label}] */
export function plot(gr, { series, xlab, ylab, xmin = 0, xmax, ymin = 0, ymax, xd = 0, yd = 0, hlines = [] }) {
  const G = gr.ctx, L = 52, T = 30, Wd = gr.W - L - 16, Ht = gr.H - T - 30;
  G.fillStyle = COL["sim-bg"]; G.fillRect(0, 0, gr.W, gr.H);
  const all = series.flatMap(s => s.pts);
  if (xmax == null) xmax = niceMax(Math.max(1e-9, ...all.map(p => p[0])) * 1.05);
  if (ymax == null) ymax = niceMax(Math.max(1e-9, ...all.map(p => p[1]), ...hlines.map(h => h.y)) * 1.1);
  axes(G, L, T, Wd, Ht, { min: xmin, max: xmax, ticks: 5, f: v => fmt(v, xd) }, { min: ymin, max: ymax, ticks: 4, f: v => fmt(v, yd) }, xlab, ylab);
  const X = x => L + (x - xmin) / (xmax - xmin) * Wd, Y = y => T + Ht - (y - ymin) / (ymax - ymin) * Ht;
  for (const h of hlines) { G.strokeStyle = h.color; G.setLineDash([6, 5]); G.lineWidth = 1.5; G.beginPath(); G.moveTo(L, Y(h.y)); G.lineTo(L + Wd, Y(h.y)); G.stroke(); G.setLineDash([]);
    if (h.label) { G.fillStyle = h.color; G.font = "12px sans-serif"; G.textAlign = "right"; G.textBaseline = "bottom"; G.fillText(h.label, L + Wd - 4, Y(h.y) - 3); } }
  for (const s of series) {
    if (s.line && s.pts.length > 1) { G.strokeStyle = s.color; G.lineWidth = s.width || 2; G.setLineDash(s.dash || []); G.beginPath();
      s.pts.forEach((p, i) => i ? G.lineTo(X(p[0]), Y(Math.min(ymax, Math.max(ymin, p[1])))) : G.moveTo(X(p[0]), Y(Math.min(ymax, Math.max(ymin, p[1]))))); G.stroke(); G.setLineDash([]); }
    if (s.dots) { G.fillStyle = s.color; for (const p of s.pts) { G.beginPath(); G.arc(X(p[0]), Y(p[1]), 4.5, 0, Math.PI * 2); G.fill(); } }
  }
  let ly = T + 6; const lx = L + 40; G.font = "12px sans-serif"; G.textAlign = "left"; G.textBaseline = "top";
  for (const s of series) if (s.label) { G.fillStyle = s.color; G.fillRect(lx, ly + 5, 12, 3); G.fillText(s.label, lx + 18, ly); ly += 16; }
}
/* бағаналы диаграмма: bars [{label, v, color}] */
export function bars(gr, { items, ylab, ymax, yd = 0, hlines = [] }) {
  const G = gr.ctx, L = 52, T = 30, Wd = gr.W - L - 16, Ht = gr.H - T - 30;
  G.fillStyle = COL["sim-bg"]; G.fillRect(0, 0, gr.W, gr.H);
  if (ymax == null) ymax = niceMax(Math.max(1, ...items.map(b => b.v || 0), ...hlines.map(h => h.y)) * 1.15);
  axes(G, L, T, Wd, Ht, { min: 0, max: 1, ticks: 1, f: () => "" }, { min: 0, max: ymax, ticks: 4, f: v => fmt(v, yd) }, "", ylab);
  const n = Math.max(1, items.length), bw = Wd / n * 0.5, Y = y => T + Ht - y / ymax * Ht;
  items.forEach((b, i) => { const cx = L + Wd * (i + 0.5) / n;
    G.fillStyle = b.color; if (b.v > 0) G.fillRect(cx - bw / 2, Y(b.v), bw, Ht - (Y(b.v) - T));
    G.fillStyle = COL.ink; G.font = "12px sans-serif"; G.textAlign = "center"; G.textBaseline = "top"; G.fillText(b.label, cx, T + Ht + 6);
    if (b.v > 0) { G.textBaseline = "bottom"; G.fillText(fmt(b.v, yd), cx, Y(b.v) - 3); } });
  for (const h of hlines) { G.strokeStyle = h.color; G.setLineDash([6, 5]); G.lineWidth = 1.5; G.beginPath(); G.moveTo(L, Y(h.y)); G.lineTo(L + Wd, Y(h.y)); G.stroke(); G.setLineDash([]);
    if (h.label) { G.fillStyle = h.color; G.font = "12px sans-serif"; G.textAlign = "right"; G.textBaseline = "bottom"; G.fillText(h.label, L + Wd - 4, Y(h.y) - 3); } }
}
