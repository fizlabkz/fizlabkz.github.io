/* «Молекулалар әлемі»: басты беттің 3D бөлігі, Ғылым әлемі, Менделеев кестесі, ойындар, AR/VR */
import { L } from "./i18n.js";
import { Stage, THREE, openAR } from "./stage3d.js";
import { ELEMENTS, CATS, byZ, config, stability, HALF, STABLE } from "./elements.js";
import { MOLS, moleculeGroup, atomGroup, formula, formulaKey, bondSum, VALENCE, MAXV, CPK } from "./chem3d.js";
import { SCIENTISTS, KZ_SCIENTISTS, NEWS, FACTS } from "./world.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const T = a => esc(L(a));
const SUB = s => String(s).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
const SUP = s => String(s).replace(/[\d+−-]/g, d => ({ "+": "⁺", "−": "⁻", "-": "⁻" }[d] ?? "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]));
const num = (x, d = 3) => (+x).toLocaleString(L(["ru-RU", "ru-RU", "en-US"]), { maximumFractionDigits: d });
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem("mp.w." + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("mp.w." + k, JSON.stringify(v)); } catch { } } };
const crumbs = (...xs) => `<p class="crumbs"><a href="#/">${T(["Басты бет", "Главная", "Home"])}</a>${xs.map(([h, t]) => " / " + (h ? `<a href="${h}">${T(t)}</a>` : T(t))).join("")}</p>`;
const molName = k => MOLS[k] ? L(MOLS[k].n) : k;
const prettyKey = k => SUB(k);

/* нысанды берілген радиусқа сыйғызу */
function fit(obj, R = 2, r) {
  const w = new THREE.Group(); w.add(obj);
  if (r == null) { const s = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere()); r = s.radius || 1; obj.position.sub(s.center); }
  w.scale.setScalar(R / Math.max(r, 0.4)); return w;
}
/* AR терезесі */
async function showAR(obj, title, btn) {
  if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = L(["Дайындалуда…", "Готовим…", "Preparing…"]); }
  try {
    const ar = await openAR(obj, title);
    ar.dlg.querySelector(".arbtn").textContent = L(["📱 Бөлмеңізде көру (AR)", "📱 Смотреть в комнате (AR)", "📱 View in your room (AR)"]);
    ar.dlg.querySelector(".arhint").textContent = L(["AR батырмасы телефонда шығады: Android-та Chrome (ARCore), iPhone-да Safari (Quick Look). Компьютерде модельді осы терезеде айналдырып көруге болады.", "Кнопка AR появляется на телефоне: Android – Chrome (ARCore), iPhone – Safari (Quick Look). На компьютере модель можно вращать в этом окне.", "The AR button appears on phones: Android – Chrome (ARCore), iPhone – Safari (Quick Look). On a computer you can rotate the model in this window."]);
    ar.dlg.querySelector("[data-close]").addEventListener("click", () => ar.close());
    ar.dlg.addEventListener("cancel", () => setTimeout(() => ar.close(), 0));
    ar.dlg.showModal();
  } catch (e) { console.error(e); alertMsg(L(["AR ашылмады: ", "Не удалось открыть AR: ", "Could not open AR: "]) + e.message); }
  finally { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t; } }
}
function alertMsg(t) { const n = document.createElement("div"); n.className = "toast"; n.textContent = t; document.body.appendChild(n); setTimeout(() => n.remove(), 3500); }
const simOf = (...stages) => ({ frame() { }, dispose() { stages.forEach(s => s && s.dispose()); } });

/* ================= басты беттің 3D қаһарманы ================= */
export const HERO_MOLS = ["H2O", "CH4", "CO2", "C6H6", "C2H5NO2", "NH3", "C2H6O", "C2H4O2"];
export function heroHTML() {
  return `<section class="whero" data-noi18n>
    <div class="whtext">
      <p class="eyebrow">${T(["Атомдар · молекулалар · жылу", "Атомы · молекулы · теплота", "Atoms · molecules · heat"])}</p>
      <h1>${T(["Молекулалар", "Мир", "The world"])} <span>${T(["әлемі", "молекул", "of molecules"])}</span></h1>
      <p class="lede">${T(["Көзге көрінбейтін бөлшектердің әлеміне саяхат: 3D модельдер, Менделеев кестесі, атом мен молекула құрастыратын ойындар, AR/VR, ғалымдар тарихы және 7–11-сыныптардың молекулалық физика сабақтары.", "Путешествие в мир невидимых частиц: 3D-модели, таблица Менделеева, игры-конструкторы атомов и молекул, AR/VR, история учёных и уроки молекулярной физики для 7–11 классов.", "A trip into the world of invisible particles: 3D models, the periodic table, atom and molecule builder games, AR/VR, the history of science and molecular physics lessons for grades 7–11."])}</p>
      <div class="btns"><a class="btn primary" href="#/games">${T(["Ойын бастау", "Начать игру", "Start playing"])}</a><a class="btn" href="#/table">${T(["Менделеев кестесі", "Таблица Менделеева", "Periodic table"])}</a><a class="btn" href="#/student">${T(["Оқушы ретінде кіру", "Войти как ученик", "Student login"])}</a></div>
      <p class="small" id="pwaBox" hidden><button type="button" class="btn small" id="pwaBtn">${T(["📲 Телефонға орнату", "📲 Установить на телефон", "📲 Install on phone"])}</button></p>
    </div>
    <div class="whcanvas"><canvas id="heroCv"></canvas><span class="whname" id="heroName"></span></div>
  </section>
  <section class="worlds" data-noi18n>
    ${[["#/table", "⚛", ["Менделеев кестесі", "Таблица Менделеева", "Periodic table"], ["118 элемент, әрқайсысының 3D атом моделі", "118 элементов, 3D-модель атома каждого", "118 elements with a 3D atom model each"]],
      ["#/games", "🎮", ["Ойындар", "Игры", "Games"], ["Атом мен молекуланы өзің құрастыр", "Собери атом и молекулу сам", "Build atoms and molecules yourself"]],
      ["#/xr", "🥽", ["AR / VR", "AR / VR", "AR / VR"], ["Молекуланы бөлмеңде немесе VR-да көр", "Молекула в твоей комнате или в VR", "Molecules in your room or in VR"]],
      ["#/world", "🔭", ["Ғылым әлемі", "Мир науки", "World of science"], ["Ғалымдар, ашылулар, жаңалықтар", "Учёные, открытия, новости", "Scientists, discoveries, news"]],
      ["#/zj", "🧪", ["Зертханалық жұмыстар", "Лабораторные работы", "Lab works"], ["Оқулықтағы жұмыстар виртуалды 3D қондырғыда", "Работы из учебника на 3D-установке", "Textbook labs on a virtual 3D setup"]],
      ["#/fl", "📖", ["Сауаттылық", "Грамотность", "Literacy"], ["Өмірлік жағдаяттағы физика", "Физика в жизненных ситуациях", "Physics in real-life situations"]]]
      .map(([h, i, t, d]) => `<a class="wtile" href="${h}"><span class="wi" aria-hidden="true">${i}</span><strong>${T(t)}</strong><span class="small muted">${T(d)}</span></a>`).join("")}
  </section>`;
}
export function factHTML() {
  const f = FACTS[Math.floor(Math.random() * FACTS.length)];
  return `<section class="panel fact" data-noi18n><span class="label">${T(["Білесің бе?", "А ты знаешь?", "Did you know?"])}</span><p id="factTxt">${T(f)}</p>
    <div class="btns"><button type="button" class="btn small" id="factNext">${T(["Тағы бір дерек", "Ещё факт", "Another fact"])}</button><a class="btn small" href="#/world">${T(["Ғылым әлемі", "Мир науки", "World of science"])} →</a></div></section>`;
}
export function mountHero() {
  const cv = document.getElementById("heroCv"); if (!cv) return null;
  const st = new Stage(cv, { dist: 6, bg: null, auto: 1.2 });
  /* фондағы «молекулалар бұлты» */
  const N = 260, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const r = 3 + Math.random() * 6, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1); pos.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const cloud = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8fb8ff, size: 0.05, transparent: true, opacity: 0.7 })); st.scene.add(cloud);
  let k = 0, t = 0; const nm = document.getElementById("heroName");
  const show = () => { const key = HERO_MOLS[k % HERO_MOLS.length]; const m = structuredClone(MOLS[key].m); st.set(fit(moleculeGroup(m), 1.9)); nm.textContent = `${molName(key)} · ${prettyKey(key)}`; };
  show();
  st.onTick(dt => { cloud.rotation.y += dt * 0.03; t += dt; if (t > 7) { t = 0; k++; show(); } });
  const fb = document.getElementById("factNext");
  if (fb) fb.addEventListener("click", () => { document.getElementById("factTxt").textContent = L(FACTS[Math.floor(Math.random() * FACTS.length)]); });
  pwaHook();
  return simOf(st);
}
/* PWA орнату батырмасы */
let deferred = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; pwaHook(); });
function pwaHook() {
  const box = document.getElementById("pwaBox"), b = document.getElementById("pwaBtn"); if (!box) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;
  if (!deferred && !ios) return;
  box.hidden = false;
  b.onclick = async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => { }); deferred = null; box.hidden = true; }
    else alertMsg(L(["iPhone: Safari-де «Бөлісу» → «Басты экранға қосу» батырмасын басыңыз.", "iPhone: в Safari нажмите «Поделиться» → «На экран «Домой»».", "iPhone: in Safari tap Share → Add to Home Screen."]));
  };
}

/* ================= Ғылым әлемі ================= */
function worldHTML() {
  return `<div data-noi18n class="wpage">${crumbs([null, ["Ғылым әлемі", "Мир науки", "World of science"]])}
  <section class="panel wintro"><h2 class="h1">${T(["Ғылым әлемі", "Мир науки", "World of science"])}</h2>
    <p class="muted">${T(["Адамзат атом мен молекуланы қалай «көрді»? Демокриттің болжамынан бүгінгі нанотехнологияға дейінгі жол, қазақстандық ғалымдар, соңғы жаңалықтар және таңғаларлық деректер.", "Как человечество «увидело» атом и молекулу? Путь от догадки Демокрита до нанотехнологий, учёные Казахстана, последние новости и удивительные факты.", "How did people come to “see” atoms and molecules? From Democritus's guess to nanotechnology, scientists of Kazakhstan, recent news and surprising facts."])}</p>
    <div class="subnav"><a href="#tl">${T(["Ашылулар тарихы", "История открытий", "History of discoveries"])}</a><a href="#kz">${T(["Қазақстан ғалымдары", "Учёные Казахстана", "Scientists of Kazakhstan"])}</a><a href="#news">${T(["Жаңалықтар", "Новости", "News"])}</a><a href="#facts">${T(["Қызықты деректер", "Интересные факты", "Fun facts"])}</a></div></section>
  <section class="panel" id="tl"><h2>${T(["Ашылулар тарихы: атомнан молекулалық машиналарға дейін", "История открытий: от атома до молекулярных машин", "History of discoveries: from atoms to molecular machines"])}</h2>
    <ol class="tline">${SCIENTISTS.map(s => `<li><span class="ty">${T(s.yy)}</span><div><strong>${T(s.who)}</strong><p>${T(s.what)}</p></div></li>`).join("")}</ol></section>
  <section class="panel" id="kz"><h2>${T(["Қазақстан ғалымдары", "Учёные Казахстана", "Scientists of Kazakhstan"])}</h2>
    <div class="cards">${KZ_SCIENTISTS.map(s => `<div class="mcard"><strong>${T(s.who)}</strong><span class="small">${T(s.what)}</span></div>`).join("")}</div></section>
  <section class="panel" id="news"><h2>${T(["Ғылым жаңалықтары", "Новости науки", "Science news"])}</h2>
    <div class="cards">${NEWS.map(n => `<div class="mcard news"><span class="chip">${n.y}</span><strong>${T(n.t)}</strong><span class="small">${T(n.d)}</span></div>`).join("")}</div></section>
  <section class="panel" id="facts"><h2>${T(["Қызықты деректер", "Интересные факты", "Fun facts"])}</h2>
    <div class="cards facts">${FACTS.map((f, i) => `<div class="mcard"><span class="fnum">${i + 1}</span><span>${T(f)}</span></div>`).join("")}</div></section></div>`;
}
function mountWorld() {
  document.querySelectorAll('.wpage .subnav a').forEach(a => a.addEventListener("click", e => { e.preventDefault(); document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" }); }));
  return null;
}

/* ================= Менделеев кестесі ================= */
const catName = c => L(CATS[c].n);
const nOf = e => Math.max(0, Math.round(e.mass) - e.Z);
function tableHTML(parts) {
  const cells = ELEMENTS.map(e => `<button type="button" class="pe" data-z="${e.Z}" data-cat="${e.cat}" style="grid-row:${e.row};grid-column:${e.col};--c:${CATS[e.cat].c}" title="${esc(L(e.n))}">
    <span class="pz">${e.Z}</span><b>${e.sym}</b><span class="pn">${esc(L(e.n))}</span></button>`).join("");
  return `<div data-noi18n class="ptpage">${crumbs([null, ["Менделеев кестесі", "Таблица Менделеева", "Periodic table"]])}
  <section class="panel"><div class="row between flexwrap"><h2 class="h1">${T(["Д. И. Менделеевтің химиялық элементтер кестесі", "Периодическая таблица химических элементов Д. И. Менделеева", "Mendeleev's periodic table of elements"])}</h2>
    <input type="search" id="ptQ" placeholder="${T(["Іздеу: Fe, темір, 26…", "Поиск: Fe, железо, 26…", "Search: Fe, iron, 26…"])}" style="max-width:260px"></div>
    <div class="ptlegend">${Object.entries(CATS).map(([k, c]) => `<button type="button" data-fcat="${k}" style="--c:${c.c}"><i></i>${esc(L(c.n))}</button>`).join("")}</div></section>
  <section class="panel ptdet" id="ptDet">
    <div class="ptd3"><canvas id="ptCv"></canvas><span class="hint3d">${T(["Ядро: қызыл – протон, сұр – нейтрон. Көк – электрондар.", "Ядро: красные – протоны, серые – нейтроны. Синие – электроны.", "Nucleus: red – protons, grey – neutrons. Blue – electrons."])}</span></div>
    <div class="ptinfo" id="ptInfo"></div></section>
  <section class="panel"><div class="ptscroll"><div class="ptgrid">${cells}
    <span class="ptgap" style="grid-row:8;grid-column:1/-1"></span>
    <span class="ptmark" style="grid-row:6;grid-column:3;--c:${CATS.la.c}">57–71</span><span class="ptmark" style="grid-row:7;grid-column:3;--c:${CATS.ac.c}">89–103</span></div></div>
    <p class="small muted">${T(["Элементті басыңыз: оның атом құрылысы 3D түрде көрсетіледі. Протон, нейтрон, электрон саны және электрондық конфигурациясы беріледі.", "Нажмите на элемент: строение его атома показывается в 3D, приводятся числа протонов, нейтронов, электронов и электронная конфигурация.", "Tap an element to see its atom in 3D with proton, neutron and electron counts and its electron configuration."])}</p></section></div>`;
}
function mountTable(parts) {
  const st = new Stage(document.getElementById("ptCv"), { dist: 6, auto: 0.8 });
  let cur = null, atom = null;
  st.onTick(dt => atom && atom.update(dt));
  const info = document.getElementById("ptInfo");
  function pick(Z, scroll) {
    const e = byZ(Z); if (!e) return;
    const N = nOf(e), cfg = config(Z);
    atom = atomGroup(Z, N, Z); st.set(fit(atom.group, 2.2, atom.radius));
    document.querySelectorAll(".pe").forEach(b => b.classList.toggle("on", +b.dataset.z === Z));
    const stab = STABLE[Z] ? STABLE[Z].map(a => SUP(a) + e.sym).join(", ") : e.synth || Z > 83 ? L(["тұрақты изотопы жоқ (радиоактивті)", "стабильных изотопов нет (радиоактивен)", "no stable isotopes (radioactive)"]) : "–";
    info.innerHTML = `<div class="ptsym" style="--c:${CATS[e.cat].c}"><span>${Z}</span><b>${e.sym}</b><span>${num(e.mass, 3)}</span></div>
      <h2>${esc(L(e.n))}</h2><p class="small muted">${esc(catName(e.cat))}${e.synth ? " · " + T(["жасанды элемент", "синтезированный элемент", "synthetic element"]) : ""}</p>
      <dl class="readout">
        <dt>${T(["Реттік нөмірі Z", "Порядковый номер Z", "Atomic number Z"])}</dt><dd>${Z}</dd>
        <dt>${T(["Салыстырмалы атомдық масса", "Относительная атомная масса", "Relative atomic mass"])}</dt><dd>${num(e.mass, 4)}</dd>
        <dt>${T(["Период / топ", "Период / группа", "Period / group"])}</dt><dd>${e.period} / ${e.cat === "la" || e.cat === "ac" ? "III B" : e.group}</dd>
        <dt><i class="dot p"></i>${T(["Протондар", "Протоны", "Protons"])}</dt><dd>${Z}</dd>
        <dt><i class="dot n"></i>${T(["Нейтрондар (≈ A − Z)", "Нейтроны (≈ A − Z)", "Neutrons (≈ A − Z)"])}</dt><dd>${N}</dd>
        <dt><i class="dot e"></i>${T(["Электрондар", "Электроны", "Electrons"])}</dt><dd>${Z}</dd>
        <dt>${T(["Электрон қабаттары", "Электронные слои", "Electron shells"])}</dt><dd>${cfg.shells.join(", ")}</dd>
        <dt>${T(["Тұрақты изотоптар", "Стабильные изотопы", "Stable isotopes"])}</dt><dd class="wrapdd">${stab}</dd></dl>
      <p class="cfg">${cfg.text}</p>
      <div class="btns"><button type="button" class="btn primary" id="ptAR">${T(["AR-да ашу", "Открыть в AR", "Open in AR"])}</button><a class="btn" href="#/games/atom/${Z}">${T(["Құрастырғышта ашу", "Открыть в конструкторе", "Open in builder"])}</a></div>`;
    document.getElementById("ptAR").addEventListener("click", ev => showAR(atomGroup(Z, N, Z).group, `${e.sym} · ${L(e.n)}`, ev.currentTarget));
    try { history.replaceState(null, "", "#/table/" + Z); } catch { }
    if (scroll) { const d = document.getElementById("ptDet"), r = d.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) d.scrollIntoView({ behavior: "smooth", block: "start" }); }
    cur = Z;
  }
  document.querySelector(".ptgrid").addEventListener("click", e => { const b = e.target.closest(".pe"); if (b) pick(+b.dataset.z, true); });
  /* іздеу және санат сүзгісі */
  let fcat = null; const q = document.getElementById("ptQ");
  const filt = () => { const s = q.value.trim().toLowerCase();
    document.querySelectorAll(".pe").forEach(b => { const e = byZ(+b.dataset.z); const hit = (!s || e.sym.toLowerCase() === s || e.n.some(x => x.toLowerCase().includes(s)) || String(e.Z) === s) && (!fcat || e.cat === fcat); b.classList.toggle("dim", !hit); });
    document.querySelectorAll("[data-fcat]").forEach(b => b.setAttribute("aria-pressed", b.dataset.fcat === fcat)); };
  q.addEventListener("input", filt);
  q.addEventListener("keydown", e => { if (e.key === "Enter") { const b = document.querySelector(".pe:not(.dim)"); if (b) pick(+b.dataset.z, true); } });
  document.querySelector(".ptlegend").addEventListener("click", e => { const b = e.target.closest("[data-fcat]"); if (!b) return; fcat = fcat === b.dataset.fcat ? null : b.dataset.fcat; filt(); });
  pick(+parts[1] > 0 && +parts[1] <= 118 ? +parts[1] : 6, false);
  return simOf(st);
}

/* ================= Ойындар ================= */
function gamesHubHTML() {
  const sa = ls.get("atom", { done: [] }), sm = ls.get("mol", { done: [] }), sq = ls.get("quiz", { best: 0 });
  return `<div data-noi18n>${crumbs([null, ["Ойындар", "Игры", "Games"]])}
  <section class="panel"><h2 class="h1">${T(["Ойындар: өзің құрастыр", "Игры: собери сам", "Games: build it yourself"])}</h2>
  <p class="muted">${T(["Атомды протон, нейтрон және электроннан, ал молекуланы атомдардан құрастырып көр. Әр ойында тапсырмалар бар, нәтижең осы құрылғыда сақталады.", "Собери атом из протонов, нейтронов и электронов, а молекулу – из атомов. В каждой игре есть задания, результат сохраняется на этом устройстве.", "Build an atom from protons, neutrons and electrons, and a molecule from atoms. Each game has challenges; progress is saved on this device."])}</p></section>
  <section class="worlds games">
    <a class="wtile" href="#/games/atom"><span class="wi">⚛</span><strong>${T(["Атом құрастырғыш", "Конструктор атома", "Atom builder"])}</strong><span class="small muted">${T(["Протон, нейтрон, электрон қос – қандай элемент, изотоп немесе ион шығады?", "Добавляй протоны, нейтроны, электроны – какой получится элемент, изотоп или ион?", "Add protons, neutrons and electrons – which element, isotope or ion do you get?"])}</span><span class="chip">${sa.done.length} / ${ATOM_GOALS.length}</span></a>
    <a class="wtile" href="#/games/mol"><span class="wi">🧬</span><strong>${T(["Молекула құрастырғыш", "Конструктор молекул", "Molecule builder"])}</strong><span class="small muted">${T(["Атомдарды байланыстыр: су, метан, көмірқышқыл газы, спирт…", "Соединяй атомы: вода, метан, углекислый газ, спирт…", "Connect atoms: water, methane, carbon dioxide, alcohol…"])}</span><span class="chip">${sm.done.length} / ${MOL_GOALS.length}</span></a>
    <a class="wtile" href="#/games/quiz"><span class="wi">❓</span><strong>${T(["Элемент викторинасы", "Викторина элементов", "Element quiz"])}</strong><span class="small muted">${T(["Химиялық таңбасына қарап элементті тап. 10 сұрақ.", "Узнай элемент по химическому знаку. 10 вопросов.", "Name the element from its symbol. 10 questions."])}</span><span class="chip">${T(["Рекорд", "Рекорд", "Best"])}: ${sq.best}/10</span></a>
  </section></div>`;
}

/* ---------- атом құрастырғыш ---------- */
const ATOM_GOALS = [
  { z: 1, n: 0, e: 1, t: ["Сутегі атомын құрастыр", "Собери атом водорода", "Build a hydrogen atom"] },
  { z: 2, n: 2, e: 2, t: ["Гелий-4 атомын құрастыр", "Собери атом гелия-4", "Build a helium-4 atom"] },
  { z: 1, n: 1, e: 1, t: ["Дейтерийді (ауыр сутегі) құрастыр", "Собери дейтерий (тяжёлый водород)", "Build deuterium (heavy hydrogen)"] },
  { z: 3, n: 4, e: 3, t: ["Литий-7 атомын құрастыр", "Собери атом лития-7", "Build a lithium-7 atom"] },
  { z: 6, n: 6, e: 6, t: ["Көміртек-12 атомын құрастыр", "Собери атом углерода-12", "Build a carbon-12 atom"] },
  { z: 6, n: 8, e: 6, t: ["Радиоактивті көміртек-14-ті құрастыр", "Собери радиоактивный углерод-14", "Build radioactive carbon-14"] },
  { z: 8, n: 8, e: 8, t: ["Оттек-16 атомын құрастыр", "Собери атом кислорода-16", "Build an oxygen-16 atom"] },
  { z: 10, n: 10, e: 10, t: ["Неон-20 атомын құрастыр", "Собери атом неона-20", "Build a neon-20 atom"] },
  { z: 11, n: 12, e: 10, t: ["Натрий ионын Na⁺ құрастыр", "Собери ион натрия Na⁺", "Build a sodium ion Na⁺"] },
  { z: 17, n: 18, e: 18, t: ["Хлорид ионын Cl⁻ құрастыр (хлор-35)", "Собери хлорид-ион Cl⁻ (хлор-35)", "Build a chloride ion Cl⁻ (chlorine-35)"] },
  { z: 12, n: 12, e: 10, t: ["Магний ионын Mg²⁺ құрастыр (магний-24)", "Собери ион магния Mg²⁺ (магний-24)", "Build a magnesium ion Mg²⁺ (magnesium-24)"] },
  { z: 20, n: 20, e: 20, t: ["Кальций-40 атомын құрастыр", "Собери атом кальция-40", "Build a calcium-40 atom"] }
];
function atomHTML() {
  const ctl = (k, cls, nm) => `<div class="cnt ${cls}"><span>${T(nm)}</span><button type="button" data-d="${k}" data-v="-1" aria-label="−">−</button><output id="c_${k}">0</output><button type="button" data-d="${k}" data-v="1" aria-label="+">+</button></div>`;
  return `<div data-noi18n>${crumbs(["#/games", ["Ойындар", "Игры", "Games"]], [null, ["Атом құрастырғыш", "Конструктор атома", "Atom builder"]])}
  <div class="lab"><div class="stage">
    <div class="screen tall"><span class="tag">${T(["Атом · 3D", "Атом · 3D", "Atom · 3D"])}</span><canvas id="gCv"></canvas><div class="bigsym" id="aSym"></div></div>
    <div class="panel"><div class="counters">${ctl("p", "p", ["Протон", "Протон", "Proton"])}${ctl("n", "n", ["Нейтрон", "Нейтрон", "Neutron"])}${ctl("e", "e", ["Электрон", "Электрон", "Electron"])}</div></div>
  </div><div class="side">
    <div class="panel" id="aInfo" aria-live="polite"></div>
    <div class="panel"><span class="label">${T(["Тапсырма", "Задание", "Challenge"])}</span><p id="aGoal" class="goaltxt"></p><div class="progress"><i id="aBar"></i></div><p class="small muted" id="aScore"></p>
      <div class="btns"><button type="button" class="btn small" id="aSkip">${T(["Келесі тапсырма", "Следующее задание", "Next challenge"])}</button><button type="button" class="btn small" id="aAR">${T(["AR-да ашу", "Открыть в AR", "Open in AR"])}</button><button type="button" class="btn small" id="aReset">${T(["Тазарту", "Очистить", "Clear"])}</button></div></div>
    <div class="panel small"><span class="label">${T(["Ереже", "Правило", "Rule"])}</span>
      <p>${T(["Протондар саны (Z) элементті анықтайды. Нейтрондар саны изотопты өзгертеді: массалық сан A = Z + N. Электрон саны протон санына тең болса, атом бейтарап, әйтпесе – ион.", "Число протонов (Z) определяет элемент. Число нейтронов меняет изотоп: массовое число A = Z + N. Если электронов столько же, сколько протонов, атом нейтрален, иначе – ион.", "The number of protons (Z) sets the element. Neutrons change the isotope: mass number A = Z + N. If electrons equal protons the atom is neutral, otherwise it is an ion."])}</p></div>
  </div></div></div>`;
}
function mountAtom(parts) {
  const st = new Stage(document.getElementById("gCv"), { dist: 6, auto: 0.5 });
  const S = ls.get("atom", { done: [], g: 0 });
  const Z0 = +parts[2]; const c = Z0 > 0 && Z0 <= 118 ? { p: Z0, n: nOf(byZ(Z0)), e: Z0 } : { p: 0, n: 0, e: 0 };
  let atom = null, gi = S.g || 0;
  st.onTick(dt => atom && atom.update(dt));
  const info = document.getElementById("aInfo");
  function goal() {
    gi = ((gi % ATOM_GOALS.length) + ATOM_GOALS.length) % ATOM_GOALS.length;
    const all = S.done.length >= ATOM_GOALS.length;
    document.getElementById("aGoal").textContent = all ? L(["Барлық тапсырма орындалды! Енді кез келген элементті өзің құрастырып көр.", "Все задания выполнены! Теперь собирай любые элементы сам.", "All challenges done! Now build any element you like."]) : L(ATOM_GOALS[gi].t);
    document.getElementById("aBar").style.width = (S.done.length / ATOM_GOALS.length * 100) + "%";
    document.getElementById("aScore").textContent = L(["Орындалды", "Выполнено", "Done"]) + `: ${S.done.length} / ${ATOM_GOALS.length}`;
  }
  function upd() {
    ["p", "n", "e"].forEach(k => document.getElementById("c_" + k).textContent = c[k]);
    atom = atomGroup(c.p, c.n, c.e); st.set(fit(atom.group, 2.2, atom.radius));
    const e = byZ(c.p), A = c.p + c.n, q = c.p - c.e, stb = stability(c.p, c.n);
    const qs = q === 0 ? "" : SUP((Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−"));
    document.getElementById("aSym").innerHTML = e ? `<span class="az"><span>${A}</span><span>${c.p}</span></span>${e.sym}<span class="q">${qs}</span>` : `<span class="ahint">${T(["Төменде «+» басып протон қос ↓", "Нажми «+», чтобы добавить протон ↓", "Tap “+” below to add a proton ↓"])}</span>`;
    const stTxt = { stable: ["Тұрақты ядро ✔", "Стабильное ядро ✔", "Stable nucleus ✔"], likely: ["Табиғатта кездесетін изотоп", "Встречающийся в природе изотоп", "Naturally occurring isotope"], unstable: ["Тұрақсыз ядро (радиоактивті)", "Нестабильное ядро (радиоактивно)", "Unstable nucleus (radioactive)"], none: ["Протонсыз атом болмайды", "Без протонов атома нет", "No protons – no atom"], unknown: ["Белгісіз", "Неизвестно", "Unknown"] }[stb];
    const hl = HALF[c.p + "," + A];
    info.innerHTML = e ? `<span class="label">${T(["Нәтиже", "Результат", "Result"])}</span><h2>${esc(L(e.n))}${A ? "-" + A : ""}</h2>
      <dl class="readout"><dt>${T(["Элемент (Z)", "Элемент (Z)", "Element (Z)"])}</dt><dd>${e.sym} (${c.p})</dd>
      <dt>${T(["Массалық сан A = Z + N", "Массовое число A = Z + N", "Mass number A = Z + N"])}</dt><dd>${A}</dd>
      <dt>${T(["Заряд", "Заряд", "Charge"])}</dt><dd>${q === 0 ? "0" : (q > 0 ? "+" : "−") + Math.abs(q)}</dd>
      <dt>${T(["Түрі", "Тип", "Kind"])}</dt><dd>${q === 0 ? T(["бейтарап атом", "нейтральный атом", "neutral atom"]) : q > 0 ? T(["оң ион (катион)", "положительный ион (катион)", "positive ion (cation)"]) : T(["теріс ион (анион)", "отрицательный ион (анион)", "negative ion (anion)"])}</dd>
      <dt>${T(["Электрон қабаттары", "Электронные слои", "Electron shells"])}</dt><dd>${c.e ? config(Math.min(118, c.e)).shells.join(", ") : "–"}</dd></dl>
      <p class="stab ${stb}">${T(stTxt)}${hl ? " · T½ = " + T(hl) : ""}</p>`
      : `<span class="label">${T(["Нәтиже", "Результат", "Result"])}</span><p>${c.n ? T(["Тек нейтрондар – бұл атом емес. Протон қосыңыз!", "Одни нейтроны – это не атом. Добавьте протон!", "Only neutrons – that's not an atom. Add a proton!"]) : T(["Протон қосудан бастаңыз.", "Начните с протона.", "Start by adding a proton."])}</p>`;
    /* тапсырманы тексеру */
    const g = ATOM_GOALS[gi];
    if (g && c.p === g.z && c.n === g.n && c.e === g.e && !S.done.includes(gi)) {
      S.done.push(gi); alertMsg(L(["Керемет! Тапсырма орындалды 🎉", "Отлично! Задание выполнено 🎉", "Great! Challenge complete 🎉"]));
      gi = ATOM_GOALS.findIndex((_, i) => !S.done.includes(i)); if (gi < 0) gi = 0;
    }
    S.g = gi; ls.set("atom", S); goal();
  }
  document.querySelector(".counters").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b) return; const k = b.dataset.d; c[k] = Math.max(0, Math.min(k === "n" ? 180 : 118, c[k] + +b.dataset.v)); upd(); });
  document.getElementById("aSkip").addEventListener("click", () => { do { gi++; } while (S.done.includes(gi % ATOM_GOALS.length) && S.done.length < ATOM_GOALS.length); S.g = gi % ATOM_GOALS.length; ls.set("atom", S); goal(); });
  document.getElementById("aReset").addEventListener("click", () => { c.p = c.n = c.e = 0; upd(); });
  document.getElementById("aAR").addEventListener("click", ev => c.p + c.n && showAR(atomGroup(c.p, c.n, c.e).group, byZ(c.p) ? L(byZ(c.p).n) : "", ev.currentTarget));
  upd();
  return simOf(st);
}

/* ---------- молекула құрастырғыш ---------- */
const PALETTE = ["H", "C", "N", "O", "F", "Cl", "S", "P"];
const MOL_GOALS = ["H2O", "CO2", "CH4", "NH3", "HCl", "N2", "O2", "C2H4", "C2H2", "HCN", "CH2O", "CH4O", "C2H6O", "H2O2"];
const sig = m => formulaKey(m.atoms) + "|" + m.atoms.map((a, i) => a + bondSum(m, i)).sort().join(",") + "|" + m.bonds.map(b => b[2] || 1).sort().join("");
const KNOWN = Object.entries(MOLS).map(([k, v]) => [sig(v.m), k]);
function connected(m) { const n = m.atoms.length; if (n < 2) return n === 1; const seen = new Set([0]), st = [0]; while (st.length) { const i = st.pop(); for (const [a, b] of m.bonds) { const j = a === i ? b : b === i ? a : -1; if (j >= 0 && !seen.has(j)) { seen.add(j); st.push(j); } } } return seen.size === n; }
function molHTML() {
  return `<div data-noi18n>${crumbs(["#/games", ["Ойындар", "Игры", "Games"]], [null, ["Молекула құрастырғыш", "Конструктор молекул", "Molecule builder"]])}
  <div class="lab"><div class="stage">
    <div class="screen tall"><span class="tag">${T(["Молекула · 3D", "Молекула · 3D", "Molecule · 3D"])}</span><canvas id="gCv"></canvas><div class="bigsym" id="mF"></div></div>
    <div class="panel"><span class="label">${T(["Атом қосу (таңдалған атомға жалғанады)", "Добавить атом (присоединяется к выбранному)", "Add an atom (bonds to the selected one)"])}</span>
      <div class="palette">${PALETTE.map(s => `<button type="button" data-el="${s}" style="--c:#${(CPK[s] ?? 0x888888).toString(16).padStart(6, "0")}"><b>${s}</b><span>${VALENCE[s]}</span></button>`).join("")}</div>
      <div class="btns"><button type="button" class="btn small" id="mH">${T(["Бос орындарды H-мен толтыру", "Заполнить свободные места H", "Fill free bonds with H"])}</button><button type="button" class="btn small" id="mDel">${T(["Таңдалған атомды жою", "Удалить выбранный атом", "Delete selected atom"])}</button><button type="button" class="btn small" id="mClr">${T(["Тазарту", "Очистить", "Clear"])}</button><button type="button" class="btn small" id="mAR">${T(["AR-да ашу", "Открыть в AR", "Open in AR"])}</button></div>
      <p class="small muted">${T(["Атомды таңдау үшін 3D көріністе оны басыңыз. Сандар – валенттілік (неше байланыс түзеді).", "Чтобы выбрать атом, нажмите на него в 3D-виде. Числа – валентность (сколько связей образует).", "Tap an atom in the 3D view to select it. Numbers show valence (how many bonds it forms)."])}</p></div>
  </div><div class="side">
    <div class="panel" id="mInfo" aria-live="polite"></div>
    <div class="panel"><span class="label">${T(["Байланыстар (басып еселігін өзгерт: — = ≡)", "Связи (нажмите, чтобы сменить кратность: — = ≡)", "Bonds (tap to change order: — = ≡)"])}</span><div id="mBonds" class="bondlist"></div></div>
    <div class="panel"><span class="label">${T(["Тапсырмалар", "Задания", "Challenges"])}</span><div class="progress"><i id="mBar"></i></div><div id="mGoals" class="goals"></div></div>
  </div></div></div>`;
}
function mountMol() {
  const st = new Stage(document.getElementById("gCv"), { dist: 6, auto: 0.4 });
  const S = ls.get("mol", { done: [] });
  let m = ls.get("molcur", null) || { atoms: ["O"], bonds: [] }; let sel = 0;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd34d, wireframe: true, transparent: true, opacity: 0.55 }));
  halo.geometry.userData.shared = true;
  let grp = null, wrap = null;
  const free = i => (VALENCE[m.atoms[i]] ?? 1) - bondSum(m, i), room = i => (MAXV[m.atoms[i]] ?? 1) - bondSum(m, i);
  function draw() {
    halo.removeFromParent();
    if (!m.atoms.length) { st.set(null); grp = null; }
    else { grp = moleculeGroup(m); const sp = new THREE.Box3().setFromObject(grp).getBoundingSphere(new THREE.Sphere()); grp.position.sub(sp.center); wrap = fit(grp, 1.9, Math.max(sp.radius, 2)); st.set(wrap); }
    if (grp && sel >= 0 && sel < m.atoms.length) { const a = grp.children.find(o => o.userData.atom === sel); halo.scale.setScalar(a.scale.x * 1.45); halo.position.copy(a.position); grp.add(halo); }
    ls.set("molcur", { atoms: m.atoms, bonds: m.bonds, pos: m.pos });
    panel();
  }
  function panel() {
    const n = m.atoms.length, ok = n > 0 && connected(m) && m.atoms.every((_, i) => free(i) <= 0 && room(i) >= 0);
    const known = ok ? (KNOWN.find(([s]) => s === sig(m)) || [])[1] : null;
    document.getElementById("mF").innerHTML = n ? (known ? prettyKey(known) : formula(m.atoms)) : "";
    const left = m.atoms.map((a, i) => [a, i, free(i)]).filter(x => x[2] > 0);
    const info = document.getElementById("mInfo");
    if (!n) info.innerHTML = `<p>${T(["Төмендегі палитрадан атом таңдаңыз.", "Выберите атом из палитры ниже.", "Pick an atom from the palette below."])}</p>`;
    else if (known) {
      info.innerHTML = `<span class="label">${T(["Дайын молекула!", "Готовая молекула!", "Molecule complete!"])}</span><h2>${esc(molName(known))} · ${prettyKey(known)}</h2>${MOLS[known].f ? `<p>${T(MOLS[known].f)}</p>` : ""}`;
      if (MOL_GOALS.includes(known) && !S.done.includes(known)) { S.done.push(known); ls.set("mol", S); alertMsg(L(["Керемет! ", "Отлично! ", "Great! "]) + molName(known) + " 🎉"); }
    } else if (ok) info.innerHTML = `<span class="label">${T(["Дұрыс құрылым", "Правильная структура", "Valid structure"])}</span><h2>${formula(m.atoms)}</h2><p class="small">${T(["Барлық валенттілік толтырылды. Бұл молекула біздің кітапханада жоқ, бірақ химия заңдарына сәйкес келеді.", "Все валентности заполнены. Этой молекулы нет в нашей библиотеке, но она соответствует правилам химии.", "All valences are satisfied. This molecule is not in our library, but it follows the rules of chemistry."])}</p>`;
    else info.innerHTML = `<span class="label">${T(["Әлі аяқталмаған", "Ещё не готово", "Not finished yet"])}</span><h2>${formula(m.atoms)}</h2>
      <p class="small">${!connected(m) ? T(["Атомдар бір молекулаға жалғанбаған.", "Атомы не соединены в одну молекулу.", "The atoms are not joined into one molecule."]) + " " : ""}${left.map(([a, , k]) => `${a}: ${k} ${T(["бос байланыс", "своб. связи", "free bond(s)"])}`).join(", ")}</p>`;
    document.getElementById("mBonds").innerHTML = m.bonds.length ? m.bonds.map((b, i) => `<button type="button" data-b="${i}">${m.atoms[b[0]]}<sub>${b[0] + 1}</sub> ${["—", "=", "≡"][(b[2] || 1) - 1]} ${m.atoms[b[1]]}<sub>${b[1] + 1}</sub></button>`).join("") : `<p class="small muted">–</p>`;
    document.getElementById("mGoals").innerHTML = MOL_GOALS.map(k => `<button type="button" class="goal ${S.done.includes(k) ? "ok" : ""}" data-goal="${k}" title="${esc(molName(k))}">${prettyKey(k)}${S.done.includes(k) ? " ✔" : ""}</button>`).join("");
    document.getElementById("mBar").style.width = (S.done.length / MOL_GOALS.length * 100) + "%";
    document.querySelectorAll(".palette [data-el]").forEach(b => b.classList.toggle("dim", n > 0 && (sel < 0 || room(sel) < 1)));
  }
  function add(el) {
    if (!m.atoms.length) { m = { atoms: [el], bonds: [] }; sel = 0; return draw(); }
    if (sel < 0) return alertMsg(L(["Алдымен атомды таңдаңыз (3D көріністе басыңыз).", "Сначала выберите атом (нажмите в 3D-виде).", "Select an atom first (tap it in the 3D view)."]));
    if (room(sel) < 1) return alertMsg(L(["Бұл атомның бос валенттілігі жоқ.", "У этого атома нет свободной валентности.", "This atom has no free valence."]));
    const p = (m.pos && m.pos[sel]) || [0, 0, 0], a = Math.random() * 6.28, b = Math.random() * 3.14;
    m.pos = (m.pos || m.atoms.map(() => [0, 0, 0])).concat([[p[0] + Math.sin(b) * Math.cos(a) * 1.2, p[1] + Math.cos(b) * 1.2, p[2] + Math.sin(b) * Math.sin(a) * 1.2]]);
    m.atoms.push(el); m.bonds.push([sel, m.atoms.length - 1, 1]);
    /* ауыр атом қосылса – соған өту; H қосылса – таңдалған атом толғанша қалу */
    if (el !== "H") sel = m.atoms.length - 1;
    else if (room(sel) < 1 || free(sel) < 1) sel = m.atoms.findIndex((_, i) => free(i) > 0);
    draw();
  }
  document.querySelector(".palette").addEventListener("click", e => { const b = e.target.closest("[data-el]"); if (b) add(b.dataset.el); });
  document.getElementById("mBonds").addEventListener("click", e => {
    const b = e.target.closest("[data-b]"); if (!b) return; const bd = m.bonds[+b.dataset.b]; const o = bd[2] || 1;
    bd[2] = o < 3 && room(bd[0]) >= 1 && room(bd[1]) >= 1 ? o + 1 : 1; draw();
  });
  document.getElementById("mH").addEventListener("click", () => {
    const n = m.atoms.length; for (let i = 0; i < n; i++) { if (m.atoms[i] === "H") continue; let k = free(i); while (k-- > 0) { const p = (m.pos && m.pos[i]) || [0, 0, 0]; m.pos = (m.pos || []).concat([[p[0] + Math.random() - 0.5, p[1] + Math.random() - 0.5, p[2] + Math.random() - 0.5]]); m.atoms.push("H"); m.bonds.push([i, m.atoms.length - 1, 1]); } }
    sel = -1; draw();
  });
  document.getElementById("mDel").addEventListener("click", () => {
    if (sel < 0 || !m.atoms.length) return; const s = sel;
    m.atoms.splice(s, 1); if (m.pos) m.pos.splice(s, 1);
    m.bonds = m.bonds.filter(b => b[0] !== s && b[1] !== s).map(b => [b[0] > s ? b[0] - 1 : b[0], b[1] > s ? b[1] - 1 : b[1], b[2] || 1]);
    sel = m.atoms.length ? Math.min(s, m.atoms.length - 1) : -1; draw();
  });
  document.getElementById("mClr").addEventListener("click", () => { m = { atoms: [], bonds: [] }; sel = -1; draw(); });
  document.getElementById("mAR").addEventListener("click", ev => grp && showAR(moleculeGroup(structuredClone({ atoms: m.atoms, bonds: m.bonds, pos: m.pos })), formula(m.atoms), ev.currentTarget));
  document.getElementById("mGoals").addEventListener("click", e => { const b = e.target.closest("[data-goal]"); if (!b) return; alertMsg(L(["Құрастыр: ", "Собери: ", "Build: "]) + molName(b.dataset.goal) + " (" + prettyKey(b.dataset.goal) + ")"); });
  /* 3D көріністе атомды таңдау */
  const cv = st.cv, rc = new THREE.Raycaster(); let down = null;
  cv.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !grp) return;
    const r = cv.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), st.camera);
    const hit = rc.intersectObjects(grp.children.filter(o => o.userData.atom != null))[0];
    sel = hit ? hit.object.userData.atom : -1; draw();
  });
  draw();
  return simOf(st);
}

/* ---------- элемент викторинасы ---------- */
const QPOOL = ELEMENTS.filter(e => e.Z <= 36 || [47, 50, 53, 56, 78, 79, 80, 82, 92].includes(e.Z));
function quizHTML() {
  return `<div data-noi18n class="narrow">${crumbs(["#/games", ["Ойындар", "Игры", "Games"]], [null, ["Элемент викторинасы", "Викторина элементов", "Element quiz"]])}
  <section class="panel quiz"><div class="row between"><span class="label" id="qN"></span><span class="label" id="qS"></span></div>
  <div class="qsym" id="qSym"></div><div class="qopts" id="qOpts"></div><p id="qMsg" class="small muted" aria-live="polite"></p>
  <div class="btns"><button type="button" class="btn primary" id="qNext" hidden>${T(["Келесі", "Далее", "Next"])}</button></div></section></div>`;
}
function mountQuiz() {
  const S = ls.get("quiz", { best: 0 }); let i = 0, score = 0, cur = null;
  const pick = n => { const a = [...QPOOL].sort(() => Math.random() - 0.5); return a.slice(0, n); };
  const qs = pick(10);
  function show() {
    const nx = document.getElementById("qNext"); nx.hidden = true; document.getElementById("qMsg").textContent = "";
    if (i >= qs.length) {
      if (score > S.best) { S.best = score; ls.set("quiz", S); }
      document.getElementById("qSym").innerHTML = `<b>${score}/10</b>`; document.getElementById("qOpts").innerHTML = "";
      document.getElementById("qMsg").textContent = L(["Ойын аяқталды. Рекорд: ", "Игра окончена. Рекорд: ", "Game over. Best: "]) + S.best + "/10";
      nx.hidden = false; nx.textContent = L(["Қайта ойнау", "Играть снова", "Play again"]); nx.onclick = () => { location.hash = "#/games/quiz?" + Date.now(); }; return;
    }
    cur = qs[i]; const opts = [cur, ...pick(12).filter(e => e !== cur).slice(0, 3)].sort(() => Math.random() - 0.5);
    document.getElementById("qN").textContent = `${L(["Сұрақ", "Вопрос", "Question"])} ${i + 1} / ${qs.length}`;
    document.getElementById("qS").textContent = `${L(["Ұпай", "Очки", "Score"])}: ${score}`;
    document.getElementById("qSym").innerHTML = `<span class="pz">${cur.Z}</span><b>${cur.sym}</b>`;
    document.getElementById("qOpts").innerHTML = opts.map(e => `<button type="button" data-z="${e.Z}">${esc(L(e.n))}</button>`).join("");
  }
  document.getElementById("qOpts").addEventListener("click", e => {
    const b = e.target.closest("[data-z]"); if (!b || document.getElementById("qOpts").dataset.lock === String(i)) return;
    document.getElementById("qOpts").dataset.lock = i;
    const ok = +b.dataset.z === cur.Z; if (ok) score++;
    document.querySelectorAll("#qOpts [data-z]").forEach(x => x.classList.add(+x.dataset.z === cur.Z ? "ok" : x === b ? "bad" : "dim"));
    document.getElementById("qMsg").textContent = (ok ? L(["Дұрыс! ", "Верно! ", "Correct! "]) : L(["Қате. ", "Неверно. ", "Wrong. "])) + `${cur.sym} – ${L(cur.n)}, Z = ${cur.Z}, ${L(CATS[cur.cat].n).toLowerCase()}.`;
    const nx = document.getElementById("qNext"); nx.hidden = false; nx.textContent = L(["Келесі", "Далее", "Next"]); nx.onclick = () => { i++; show(); };
  });
  show(); return null;
}

/* ================= AR / VR ================= */
const XR_ATOMS = [1, 2, 6, 8, 11, 26, 79];
function xrHTML() {
  return `<div data-noi18n>${crumbs([null, ["AR / VR", "AR / VR", "AR / VR"]])}
  <section class="panel"><h2 class="h1">${T(["Толықтырылған және виртуалды шындық", "Дополненная и виртуальная реальность", "Augmented and virtual reality"])}</h2>
    <p class="muted">${T(["Молекуланы немесе атомды таңдаңыз. «AR» батырмасы оны телефон камерасы арқылы бөлмеңізге «қояды», «VR» батырмасы VR-көзілдірікте (Meta Quest, Pico, Cardboard) ішіне кіріп көруге мүмкіндік береді.", "Выберите молекулу или атом. Кнопка «AR» «поставит» её в вашу комнату через камеру телефона, кнопка «VR» позволит рассмотреть её изнутри в VR-очках (Meta Quest, Pico, Cardboard).", "Choose a molecule or an atom. “AR” places it in your room through the phone camera; “VR” lets you look at it from inside in a VR headset (Meta Quest, Pico, Cardboard)."])}</p></section>
  <div class="lab"><div class="stage"><div class="screen tall"><span class="tag" id="xrTag"></span><canvas id="xrCv"></canvas></div>
    <div class="panel"><div class="btns" id="xrBtns"><button type="button" class="btn primary" id="xrAR">${T(["📱 AR: бөлмеңізде көру", "📱 AR: в вашей комнате", "📱 AR: in your room"])}</button></div><p class="small muted" id="xrVRmsg"></p></div></div>
  <div class="side"><div class="panel"><span class="label">${T(["Молекулалар", "Молекулы", "Molecules"])}</span><div class="pick" id="xrMol">${Object.keys(MOLS).map(k => `<button type="button" data-m="${k}">${prettyKey(k)}</button>`).join("")}</div></div>
    <div class="panel"><span class="label">${T(["Атомдар", "Атомы", "Atoms"])}</span><div class="pick" id="xrAtom">${XR_ATOMS.map(z => `<button type="button" data-a="${z}">${byZ(z).sym}</button>`).join("")}<a class="btn small" href="#/table">${T(["Барлық элементтер →", "Все элементы →", "All elements →"])}</a></div></div>
    <div class="panel small"><span class="label">${T(["Қалай қолдану керек?", "Как пользоваться?", "How to use"])}</span><ol class="zjq">
      <li>${T(["Android: Chrome браузерінде ашып, «AR» басыңыз, телефонды еденге бағыттаңыз.", "Android: откройте в Chrome, нажмите «AR» и наведите телефон на пол.", "Android: open in Chrome, tap “AR” and point the phone at the floor."])}</li>
      <li>${T(["iPhone/iPad: Safari-де ашып, «AR» басыңыз – модель Quick Look-та ашылады.", "iPhone/iPad: откройте в Safari и нажмите «AR» – модель откроется в Quick Look.", "iPhone/iPad: open in Safari and tap “AR” – the model opens in Quick Look."])}</li>
      <li>${T(["VR: көзілдіріктің браузерінде (Meta Quest Browser) осы бетті ашып, «VR» батырмасын басыңыз.", "VR: откройте эту страницу в браузере очков (Meta Quest Browser) и нажмите «VR».", "VR: open this page in the headset browser (Meta Quest Browser) and press “VR”."])}</li></ol></div></div></div></div>`;
}
function mountXR(parts) {
  const st = new Stage(document.getElementById("xrCv"), { dist: 6, auto: 0.8, xr: true });
  let atom = null, cur = null, title = "";
  st.onTick(dt => atom && atom.update(dt));
  const mark = () => document.querySelectorAll("#xrMol [data-m], #xrAtom [data-a]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.m || "a" + b.dataset.a) === cur));
  function showMol(k) { atom = null; cur = k; const m = structuredClone(MOLS[k].m); st.set(fit(moleculeGroup(m), 1.9)); title = `${molName(k)} · ${prettyKey(k)}`; document.getElementById("xrTag").textContent = title; mark(); }
  function showAtom(z) { const e = byZ(z); atom = atomGroup(z, nOf(e), z); cur = "a" + z; st.set(fit(atom.group, 2.2, atom.radius)); title = `${e.sym} · ${L(e.n)}`; document.getElementById("xrTag").textContent = title; mark(); }
  document.getElementById("xrMol").addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (b) showMol(b.dataset.m); });
  document.getElementById("xrAtom").addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) showAtom(+b.dataset.a); });
  document.getElementById("xrAR").addEventListener("click", ev => {
    const obj = cur && cur[0] === "a" ? atomGroup(+cur.slice(1), nOf(byZ(+cur.slice(1))), +cur.slice(1)).group : moleculeGroup(structuredClone(MOLS[cur].m));
    showAR(obj, title, ev.currentTarget);
  });
  st.vrButton(document.getElementById("xrBtns")).then(ok => { if (!ok) document.getElementById("xrVRmsg").textContent = L(["VR: бұл құрылғы WebXR-ді қолдамайды. VR-көзілдіріктің браузерінде ашыңыз.", "VR: это устройство не поддерживает WebXR. Откройте страницу в браузере VR-очков.", "VR: this device does not support WebXR. Open the page in a VR headset browser."]); }).catch(() => { });
  const p = parts[1] || "";
  if (/^\d+$/.test(p) && byZ(+p)) showAtom(+p); else showMol(MOLS[p] ? p : "H2O");
  return simOf(st);
}

/* ================= маршруттар ================= */
export const PAGES = {
  world: { html: worldHTML, mount: mountWorld },
  table: { html: tableHTML, mount: mountTable },
  games: { html: p => p[1] === "atom" ? atomHTML() : p[1] === "mol" ? molHTML() : p[1] && p[1].startsWith("quiz") ? quizHTML() : gamesHubHTML(), mount: p => p[1] === "atom" ? mountAtom(p) : p[1] === "mol" ? mountMol() : p[1] && p[1].startsWith("quiz") ? mountQuiz() : null },
  xr: { html: xrHTML, mount: mountXR }
};
