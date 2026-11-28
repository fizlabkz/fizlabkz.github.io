/* Үш тіл: қазақша (негізгі), орысша, ағылшынша.
   Код ішіндегі қазақша мәтіндер өзгермейді: көрсетілген кезде сөздік бойынша аударылады
   (DOM мәтіндері, атрибуттар және canvas-қа жазылатын белгілер). Жаңа мазмұн [kk, ru, en] түрінде жазылады. */
import { DICT, PATTERNS } from "./dict.js";

export const LANGS = [["kk", "ҚАЗ"], ["ru", "РУС"], ["en", "ENG"]];
const LOCALE = { kk: "ru-RU", ru: "ru-RU", en: "en-US" };
let lang = "kk";
try { const s = localStorage.getItem("mp.lang"); if (LANGS.some(l => l[0] === s)) lang = s; } catch { }
document.documentElement.lang = lang;

export const getLang = () => lang;
export const locale = () => LOCALE[lang];
const idx = () => lang === "ru" ? 1 : lang === "en" ? 2 : 0;
export function setLang(l) { lang = l; try { localStorage.setItem("mp.lang", l); } catch { } document.documentElement.lang = l; }
/* [kk, ru, en] → ағымдағы тіл; жол берілсе – сөздік бойынша аудару */
export function L(a) { if (a == null) return ""; if (typeof a === "string") return tr(a); return a[idx()] ?? a[0]; }

/* ---- сөздік ---- */
const maps = { ru: new Map(), en: new Map() };
for (const [k, v] of Object.entries(DICT)) { if (v[0]) maps.ru.set(k, v[0]); if (v[1]) maps.en.set(k, v[1]); }
const UNITS = {
  ru: [["сағ", "ч"], ["бірлік", "ед."], ["есе", "раз"], ["мкм", "мкм"]],
  en: [["кПа", "kPa"], ["МПа", "MPa"], ["Па", "Pa"], ["м/с", "m/s"], ["с/м", "s/m"], ["кДж", "kJ"], ["МДж", "MJ"], ["Дж", "J"], ["МВт", "MW"], ["кВт", "kW"], ["Вт/м²", "W/m²"], ["Вт", "W"],
    ["мкм", "μm"], ["нм", "nm"], ["см", "cm"], ["мин", "min"], ["сағ", "h"], ["бірлік", "units"], ["есе", "×"], ["К", "K"], ["с", "s"], ["л", "L"], ["м", "m"], ["кг", "kg"], ["г", "g"],
    ["моль", "mol"], ["Н", "N"]]
};
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const res = {};
function regexFor(l) {
  if (res[l]) return res[l];
  const keys = [...maps[l].keys()].filter(k => k.length > 1).sort((a, b) => b.length - a.length);
  const units = UNITS[l].map(u => u[0]).sort((a, b) => b.length - a.length);
  const all = keys.concat(units.filter(u => !maps[l].has(u)));
  res[l] = new RegExp("(?<![\\p{L}\\p{N}])(" + all.map(esc).join("|") + ")(?![\\p{L}])", "gu");
  res[l + "u"] = new Map(UNITS[l]);
  return res[l];
}
const cache = { ru: new Map(), en: new Map() };
export function tr(s) {
  if (lang === "kk" || !s || !/[Ѐ-ӿ]/.test(s)) return s;
  const m = maps[lang], c = cache[lang];
  if (m.has(s)) return m.get(s);
  if (c.has(s)) return c.get(s);
  const t = s.trim();
  let out;
  if (t !== s && m.has(t)) out = s.replace(t, m.get(t));
  else {
    let x = s;
    for (const [pre, ru, en] of PATTERNS) {
      const rep = lang === "ru" ? ru : en;
      if (typeof rep === "function") { const mm = pre.exec(x); if (mm) x = x.slice(0, mm.index) + rep(mm) + x.slice(mm.index + mm[0].length); }
      else x = x.replace(new RegExp(pre.source, pre.flags.includes("g") ? pre.flags : pre.flags + "g"), rep);
    }
    if (m.has(x.trim())) out = x.replace(x.trim(), m.get(x.trim()));
    else { const re = regexFor(lang), um = res[lang + "u"]; out = x.replace(re, w => m.get(w) ?? um.get(w) ?? w); }
  }
  if (c.size > 5000) c.clear();
  c.set(s, out); return out;
}

/* ---- DOM аудармасы ---- */
const ATTRS = ["placeholder", "aria-label", "title"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE"]);
function trNode(n) {
  if (n.nodeType === 3) { const v = n.nodeValue; if (v && /[Ѐ-ӿ]/.test(v)) { const t = tr(v); if (t !== v) n.nodeValue = t; } return; }
  if (n.nodeType !== 1 || SKIP.has(n.tagName) || n.closest?.("[data-noi18n]")) return;
  for (const a of ATTRS) { const v = n.getAttribute(a); if (v && /[Ѐ-ӿ]/.test(v)) n.setAttribute(a, tr(v)); }
  if (n.tagName === "INPUT" && (n.type === "button" || n.type === "submit") && n.value) n.value = tr(n.value);
  for (const c of n.childNodes) trNode(c);
}
export function translateTree(root = document.body) { if (lang !== "kk") trNode(root); }
let obs = null;
export function startObserver() {
  if (obs) obs.disconnect();
  if (lang === "kk") return;
  obs = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === "characterData") { const p = r.target.parentElement; if (!p || !p.closest("[data-noi18n]")) trNode(r.target); }
      else if (r.type === "attributes") { const el = r.target; if (!el.closest("[data-noi18n]")) { const v = el.getAttribute(r.attributeName); if (v && /[Ѐ-ӿ]/.test(v)) { const t = tr(v); if (t !== v) el.setAttribute(r.attributeName, t); } } }
      else for (const n of r.addedNodes) { if (n.nodeType === 3) { const p = n.parentElement; if (!p || !p.closest("[data-noi18n]")) trNode(n); } else trNode(n); }
    }
  });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
/* canvas белгілері */
const ft = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (s, ...rest) { return ft.call(this, typeof s === "string" ? tr(s) : s, ...rest); };
