/* Мектеп оқулығындағы зертханалық жұмыстар: бет құрылымы, кесте, сақтау, CSV */
import { View3D } from "./view3d.js";
import { prep } from "./sims-core.js";
import { L } from "./i18n.js";
import { kit, Tweens } from "./zj-kit.js";
import { LABS } from "./zj-labs.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const T = a => esc(L(a));
export const WORKS = LABS;
export const worksFor = g => LABS.filter(w => w.grade === +g);
const KEY = id => "mp.zj." + id;
const load = id => { try { return JSON.parse(localStorage.getItem(KEY(id))) || {}; } catch { return {}; } };
const save = (id, d) => { try { localStorage.setItem(KEY(id), JSON.stringify(d)); } catch { } };

export function workCard(w) {
  return `<a class="mcard" href="#/zj/${w.id}" data-noi18n><span class="label">${w.grade} ${T(["сынып", "класс", "grade"])} · ${T(["№", "№", "No."])}${w.no} ${T(["зертханалық жұмыс", "лабораторная работа", "lab work"])}</span>
    <strong>${T(w.title)}</strong><span class="muted small">${T(w.aim)}</span><span class="chips"><span class="chip">3D</span><span class="chip">${T(["кесте", "таблица", "table"])}</span><span class="chip">${T(["график", "график", "graph"])}</span></span></a>`;
}

export function worksSection(g) {
  const ws = worksFor(g); if (!ws.length) return "";
  return `<section class="panel" data-noi18n><h2>${T(["Зертханалық жұмыстар", "Лабораторные работы", "Lab works"])}</h2>
    <p class="muted small">${T(["Оқулықтағы зертханалық жұмыстар сол жұмыс барысымен виртуалды 3D қондырғыда орындалады: өлшеу нәтижелері кестеге жазылады, график автоматты түрде салынады.", "Лабораторные работы из учебника выполняются по тому же порядку на виртуальной 3D-установке: результаты измерений заносятся в таблицу, график строится автоматически.", "The textbook lab works follow the same procedure on a virtual 3D setup: measurements go into a table and the graph is drawn automatically."])}</p>
    <div class="cards">${ws.map(workCard).join("")}</div></section>`;
}

export function worksListHTML() {
  const gs = [...new Set(LABS.map(w => w.grade))];
  return `<div data-noi18n><section class="panel"><h2>${T(["Мектеп зертханалық жұмыстары · молекулалық физика", "Школьные лабораторные работы · молекулярная физика", "School lab works · molecular physics"])}</h2>
    <p class="muted">${T(["Жұмыстар оқулық пен мектептің зертханалық жинағындағы реті бойынша берілген. Әр жұмыста: мақсаты, құрал-жабдықтар, жұмыс барысы, виртуалды 3D қондырғы, өлшеу кестесі, есептеу, график, қорытынды және бақылау сұрақтары.", "Работы даны в порядке учебника и школьного сборника лабораторных работ. В каждой: цель, оборудование, ход работы, виртуальная 3D-установка, таблица измерений, вычисления, график, вывод и контрольные вопросы.", "Works follow the order of the textbook and the school lab-work collection. Each has the aim, equipment, procedure, a virtual 3D setup, a measurement table, calculations, a graph, a conclusion and review questions."])}</p></section>
    ${gs.map(g => `<section class="panel"><h2>${g} ${T(["сынып", "класс", "grade"])}</h2><div class="cards">${worksFor(g).map(workCard).join("")}</div></section>`).join("")}</div>`;
}

export function workHTML(w) {
  const st = load(w.id);
  return `<div data-noi18n>
  <p class="crumbs"><a href="#/g/${w.grade}">${w.grade} ${T(["сынып", "класс", "grade"])}</a> / <a href="#/zj">${T(["Зертханалық жұмыстар", "Лабораторные работы", "Lab works"])}</a> / ${T(w.title)}</p>
  <section class="panel zjhead">
    <span class="label">${w.grade} ${T(["сынып", "класс", "grade"])} · ${T(["№", "№", "No."])}${w.no} ${T(["зертханалық жұмыс", "лабораторная работа", "lab work"])}</span>
    <h2 class="zjt">${T(w.title)}</h2>
    <p class="small muted" style="margin:0">${T(w.src)}</p>
    ${w.intro ? `<p style="margin:0"><b>${T(["Кіріспе.", "Введение.", "Introduction."])}</b> ${T(w.intro)}</p>` : ""}
    <p style="margin:0"><b>${T(["Жұмыстың мақсаты:", "Цель работы:", "Aim:"])}</b> ${T(w.aim)}</p>
    <p style="margin:0"><b>${T(["Құрал-жабдықтар:", "Оборудование:", "Equipment:"])}</b> ${T(w.equip)}</p>
  </section>
  <div class="lab">
    <div class="stage">
      <div class="screen"><span class="tag">${T(["Виртуалды қондырғы · 3D", "Виртуальная установка · 3D", "Virtual setup · 3D"])}</span><canvas id="zj3d" width="640" height="420"></canvas></div>
      <div class="panel zjinst" id="zjInst" aria-live="polite"></div>
      <div class="screen"><span class="tag" id="zjGTag">${T(w.graph)}</span><canvas id="zjG" width="640" height="250"></canvas></div>
      <div class="panel"><div class="row between flexwrap"><span class="label">${T(["Өлшеу және есептеу нәтижелерінің кестесі", "Таблица результатов измерений и вычислений", "Table of measurements and calculations"])}</span>
        <span class="btns"><button type="button" class="btn small" id="zjCsv">CSV</button><button type="button" class="btn small" id="zjPrint">${T(["Басып шығару", "Печать", "Print"])}</button><button type="button" class="btn small" id="zjClr">${T(["Кестені тазарту", "Очистить таблицу", "Clear table"])}</button></span></div>
        <div id="zjTab"></div></div>
      <div class="panel"><span class="label">${T(["Есептеу", "Вычисления", "Calculations"])}</span><div id="zjCalc" class="zjcalc"></div></div>
    </div>
    <div class="side">
      ${w.theory ? `<div class="panel"><span class="label">${T(["Теориялық түсінік", "Теоретические сведения", "Theory"])}</span><div class="zjth">${L(w.theory)}</div></div>` : ""}
      <div class="panel"><span class="label">${T(["Жұмыс барысы", "Ход работы", "Procedure"])}</span>
        ${w.tasks ? `<div class="subnav zjtasks">${w.tasks.map((t, i) => `<a href="#" data-task="${i}" aria-current="${i ? "false" : "page"}">${T(t)}</a>`).join("")}</div>` : ""}
        <div id="zjSteps"></div></div>
      <div class="panel" id="zjCtrl"></div>
      <div class="panel"><label class="label" for="zjConcl">${T(["Қорытынды", "Вывод", "Conclusion"])}</label>
        <textarea id="zjConcl" rows="4" placeholder="${T(["Қорытындыны өзіңіз жазыңыз…", "Напишите вывод сами…", "Write your own conclusion…"])}">${esc(st.concl || "")}</textarea>
        ${w.concl ? `<details class="model"><summary>${T(["Үлгі қорытынды", "Образец вывода", "Sample conclusion"])}</summary><p>${T(w.concl)}</p></details>` : ""}
      </div>
      ${w.questions ? `<div class="panel"><span class="label">${T(["Бақылау сұрақтары", "Контрольные вопросы", "Review questions"])}</span>
        <ol class="zjq">${w.questions.map(([q, a]) => `<li><p>${T(q)}</p><details class="model"><summary>${T(["Жауабы", "Ответ", "Answer"])}</summary><p>${T(a)}</p></details></li>`).join("")}</ol></div>` : ""}
    </div>
  </div></div>`;
}

/* бет жүктелгеннен кейін: 3D сахна, кесте, басқару */
export function mountWork(w) {
  const $ = id => document.getElementById(id);
  const st = load(w.id); st.rows = st.rows || {};
  const v3 = new View3D($("zj3d"), w.view);
  if (w.view.center) { const c = w.view.center, S = v3.S; v3.root.position.set(-c[0] * S, -c[1] * S, -c[2] * S); }
  const K = kit(v3), tw = new Tweens(), gr = prep($("zjG"));
  let task = 0, last = performance.now();
  const ctx = {
    $, v3, K, tw, gr, L, T: a => L(a), esc,
    get task() { return task; },
    rows(key = "t" + task) { return st.rows[key] || (st.rows[key] = []); },
    setRows(key, r) { st.rows[key] = r; save(w.id, st); },
    persist() { save(w.id, st); },
    inst(html) { $("zjInst").innerHTML = html; },
    calc(html) { $("zjCalc").innerHTML = html; },
    graphTag(a) { $("zjGTag").textContent = L(a); },
    /* кесте: head – [[kk,ru,en]|string], rows – жолдар (мәтін) */
    table(head, rows, foot) {
      $("zjTab").innerHTML = rows.length || foot ? `<div class="tablewrap"><table><thead><tr>${head.map(h => `<th>${typeof h === "string" ? h : esc(L(h))}</th>`).join("")}</tr></thead>
        <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}${foot ? foot.map(r => `<tr class="avg">${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") : ""}</tbody></table></div>`
        : `<p class="empty">${esc(L(["Кесте әзірге бос. Жұмыс барысын орындап, «Кестеге жазу» батырмасын басыңыз.", "Таблица пока пуста. Выполните ход работы и нажмите «Записать в таблицу».", "The table is empty. Follow the procedure and press “Record in table”."]))}</p>`;
      this._csv = [head.map(h => typeof h === "string" ? h.replace(/<[^>]+>/g, "") : L(h)), ...rows, ...(foot || [])].map(r => r.map(c => String(c).replace(/<[^>]+>/g, "")));
    },
    steps(list, cur) {
      $("zjSteps").innerHTML = `<ol class="zjsteps">${list.map((s, i) => `<li class="${i < cur ? "done" : i === cur ? "cur" : ""}">${L(s)}</li>`).join("")}</ol>`;
    },
    ctrl(html) { $("zjCtrl").innerHTML = html; },
    msg(a) { const m = $("zjMsg"); if (m) m.textContent = typeof a === "string" ? a : L(a); }
  };
  const lab = w.mount(ctx);
  const tabs = document.querySelectorAll("[data-task]");
  tabs.forEach(a => a.addEventListener("click", e => { e.preventDefault(); task = +a.dataset.task; tabs.forEach(b => b.setAttribute("aria-current", b === a ? "page" : "false")); lab.setTask && lab.setTask(task); }));
  $("zjConcl").addEventListener("input", e => { st.concl = e.target.value; save(w.id, st); });
  $("zjClr").addEventListener("click", () => { if (lab.clear) lab.clear(); });
  $("zjPrint").addEventListener("click", () => window.print());
  $("zjCsv").addEventListener("click", () => {
    const rows = ctx._csv || []; const csv = "﻿" + rows.map(r => r.map(c => /[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `zj-${w.id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  return {
    frame() { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; tw.step(dt); lab.frame(dt); v3.render(); },
    dispose() { lab.dispose && lab.dispose(); v3.dispose(); }
  };
}
