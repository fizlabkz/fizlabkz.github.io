/* Зертханалық жұмыстардың мазмұны және виртуалды қондырғылары.
   Жұмыс барысы оқулықтағы (Кронгарт т.б.) және мектептің зертханалық жинағындағы мәтінге сай берілген. */
import { THREE } from "./view3d.js";
import { COL, fmt, gauss } from "./sims-core.js";
import { L } from "./i18n.js";
import { glassMat, metalMat, plainMat, waterColor, plot, bars } from "./zj-kit.js";

const f = (x, d = 1) => Number.isFinite(x) ? fmt(x, d) : "–";
const EN = [["кг/моль", "kg/mol"], ["Дж/(моль·К)", "J/(mol·K)"], ["Дж/(кг·°C)", "J/(kg·°C)"], ["Дж/кг", "J/kg"], ["кг/м³", "kg/m³"], ["Н/м", "N/m"], ["м³", "m³"], ["мл", "mL"], ["мм", "mm"], ["см³", "cm³"], ["см", "cm"], ["кг", "kg"], ["Дж", "J"], ["мин", "min"], ["г", "g"], ["м", "m"], ["с", "s"], ["К", "K"]];
const enU = s => s.replace(/[А-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ/·()³]+/g, w => { for (const [a, b] of EN) if (w === a) return b; return w; });
const U = s => L([s, s, enU(s)]);
const sp = (s, kk, ru, en) => L([kk, ru, en]);
const btn = (id, a, primary) => `<button type="button" id="${id}"${primary ? ' class="primary"' : ""}>${L(a)}</button>`;
const rnd = (a, b) => a + Math.random() * (b - a);
const roundTo = (x, s) => Math.round(x / s) * s;
const c_w = 4200, ROOM = 22;

/* термометр: инерциясы бар, көрсеткіші бөлік құнының жартысына дейін оқылады */
class Thermo {
  constructor(T = ROOM, tau = 3, div = 1) { this.T = T; this.tau = tau; this.div = div; }
  step(target, dt) { this.T += (target - this.T) * (1 - Math.exp(-dt / this.tau)); }
  get read() { return roundTo(this.T, this.div / 2); }
}
const SPEEDS = [[1, "×1"], [5, "×5"], [20, "×20"]];
const speedSel = (id, def = 5) => `<div><label class="label" for="${id}">${L(["Уақыт жылдамдығы", "Скорость времени", "Time speed"])}</label><select id="${id}">${SPEEDS.map(([v, n]) => `<option value="${v}"${v === def ? " selected" : ""}>${n}</option>`).join("")}</select></div>`;

/* ======================================================================
   7-сынып, №1. Кішкентай денелердің өлшемдерін анықтау (қатарлау тәсілі)
   ====================================================================== */
const BODIES = {
  ball: { n: ["Шарик (подшипник)", "Шарик (подшипник)", "Bearing ball"], d: 0.397, s: 0.002, col: 0xc8ccd2, metal: true },
  shot: { n: ["Бытыра", "Дробь", "Lead shot"], d: 0.30, s: 0.03, col: 0x55595f, metal: true },
  pea: { n: ["Бұршақ", "Горох", "Pea"], d: 0.65, s: 0.06, col: 0x9bbf3a },
  millet: { n: ["Тары", "Пшено", "Millet"], d: 0.19, s: 0.07, col: 0xe8c547 }
};
const SCREWS = {
  bolt: { n: ["Бұранда болт", "Болт", "Bolt"], p: 0.10, len: 3.0, r: 0.3 },
  nut: { n: ["Гайка (бұранғыш)", "Гайка", "Nut"], p: 0.15, len: 0.9, r: 0.5, nut: true },
  screw: { n: ["Бұранда шеге", "Шуруп", "Wood screw"], p: 0.08, len: 1.3, r: 0.18 }
};
const LAB7 = {
  id: "7-1", grade: 7, no: 1,
  title: ["Кішкентай денелердің өлшемдерін анықтау", "Определение размеров малых тел", "Measuring the size of small bodies"],
  src: ["Мектептің зертханалық жұмыстар жинағы, 7-сынып, №1 жұмыс. Оқулық: Б. Кронгардт т.б. «Физика 7», «Мектеп», 2017 (заттың құрылысы, өлшеу).", "Школьный сборник лабораторных работ, 7 класс, работа №1. Учебник: Б. Кронгардт и др. «Физика 7», «Мектеп», 2017.", "School lab-work collection, grade 7, work No. 1. Textbook: B. Krongart et al., Physics 7, Mektep, 2017."],
  aim: ["Қатарлау тәсілімен өлшеп үйрену.", "Научиться измерять способом рядов.", "Learn to measure by the row method."],
  equip: ["Сызғыш, кішкентай денелердің жиынтығы (бытыра, подшипник шариктері, бұршақ, тары, сымның қиындылары т.б.), астауша, бұранда, бұранда шеге, бұранғыш (гайка).", "Линейка, набор малых тел (дробь, шарики от подшипника, горох, пшено и т.п.), желобок, болт, шуруп, гайка.", "Ruler, a set of small bodies (lead shot, bearing balls, peas, millet, etc.), a trough, a bolt, a wood screw, a nut."],
  theory: ["<p>Бір ұсақ дененің өлшемі сызғыштың бөлік құнынан (1 мм) кіші не оған жақын болса, оны тікелей дәл өлшеу мүмкін емес. Сондықтан N денені бір қатарға тізіп, қатардың L ұзындығын өлшейді:</p><p class=\"zjf\">d = L / N</p><p>Сызғышпен өлшеудің қателігі бөлік құнының жартысына тең: Δ<sub>L</sub> = 0,5 мм. Бір дененің өлшемінің қателігі N есе кіші: h<sub>d</sub> = Δ<sub>L</sub> / N. Демек, денелер саны көп болған сайын нәтиже дәлірек болады.</p>",
    "<p>Если размер малого тела меньше цены деления линейки (1 мм) или близок к ней, его нельзя точно измерить напрямую. Поэтому N тел выкладывают в ряд и измеряют длину ряда L:</p><p class=\"zjf\">d = L / N</p><p>Погрешность измерения линейкой равна половине цены деления: Δ<sub>L</sub> = 0,5 мм. Погрешность размера одного тела в N раз меньше: h<sub>d</sub> = Δ<sub>L</sub> / N. Чем больше тел в ряду, тем точнее результат.</p>",
    "<p>If a small body is smaller than the ruler division (1 mm) or close to it, it cannot be measured directly. So N bodies are laid in a row and the length L of the row is measured:</p><p class=\"zjf\">d = L / N</p><p>The ruler error is half a division: Δ<sub>L</sub> = 0.5 mm. The error for one body is N times smaller: h<sub>d</sub> = Δ<sub>L</sub> / N. The more bodies, the more precise the result.</p>"],
  tasks: [["1-тапсырма. Шариктің диаметрі", "Задание 1. Диаметр шарика", "Task 1. Ball diameter"], ["2-тапсырма. Бұранда қадамы", "Задание 2. Шаг резьбы", "Task 2. Thread pitch"]],
  graph: ["Қатар ұзындығының денелер санына тәуелділігі, L(N)", "Зависимость длины ряда от числа тел, L(N)", "Row length vs number of bodies, L(N)"],
  concl: ["Кішкентай денелердің өлшемін қатарлау тәсілімен анықтап, нәтижені өлшеу қателігімен жаздық. L(N) графигі түзу: қатардың ұзындығы денелер санына пропорционал, ал түзудің көлбеулігі бір дененің диаметріне тең. Денелер саны көп болған сайын өлшеу қателігі h_d = 0,5 мм / N азаяды.", "Мы определили размеры малых тел способом рядов и записали результат с погрешностью. График L(N) – прямая: длина ряда пропорциональна числу тел, а наклон прямой равен диаметру одного тела. Чем больше тел, тем меньше погрешность h_d = 0,5 мм / N.", "We measured small bodies by the row method and wrote the result with its error. The L(N) graph is a straight line: the row length is proportional to N and the slope equals one body's diameter. More bodies give a smaller error h_d = 0.5 mm / N."],
  questions: [
    [["Неліктен бір шариктің диаметрін сызғышпен тікелей өлшемейміз?", "Почему диаметр одного шарика не измеряют линейкой напрямую?", "Why not measure one ball directly with the ruler?"], ["Диаметр сызғыштың бөлік құнымен (1 мм) шамалас, сондықтан тікелей өлшеудің салыстырмалы қателігі өте үлкен болады.", "Диаметр сравним с ценой деления (1 мм), поэтому относительная погрешность прямого измерения очень велика.", "The diameter is comparable with the 1 mm division, so a direct measurement has a very large relative error."]],
    [["Қатардағы денелер санын 10-нан 30-ға арттырса, өлшеу қателігі қалай өзгереді?", "Как изменится погрешность, если увеличить число тел с 10 до 30?", "How does the error change if N goes from 10 to 30?"], ["h_d = 0,5 мм / N болғандықтан, қателік 3 есе азаяды.", "Так как h_d = 0,5 мм / N, погрешность уменьшится в 3 раза.", "Since h_d = 0.5 mm / N, the error becomes 3 times smaller."]],
    [["Қатарлау тәсілімен тағы нені өлшеуге болады?", "Что ещё можно измерить способом рядов?", "What else can be measured by the row method?"], ["Кітап парағының қалыңдығын, сымның диаметрін (қарындашқа орап), бұранда қадамын, тары дәнінің өлшемін т.б.", "Толщину листа книги, диаметр проволоки (намотав на карандаш), шаг резьбы, размер зерна и т.п.", "Thickness of a book page, wire diameter (wound on a pencil), thread pitch, grain size, etc."]]
  ],
  view: { box: [17, 5, 7], center: [7.5, 0.6, 0.6], cam: [0.02, 0.36, 0.5] },
  mount(ctx) {
    const { K, v3, $, tw } = ctx;
    const STEPS = [
      [["Астаушаға шариктердің бірнешеуін салыңдар да, оның екі жағындағы жылжымалы тиекті қозғай отырып, оларды бір-біріне түйістіріңдер.", "Положите в желобок несколько шариков и, передвигая подвижные упоры с обеих сторон, прижмите их друг к другу.", "Put several balls in the trough and move the sliding stops on both sides to press them together."],
        ["Сызғышпен екі тиектің L арақашықтығын өлшеп алыңдар. Оны астаушадағы шариктердің N санына бөліп, бір шариктің диаметрін анықтаңдар: d = L / N.", "Измерьте линейкой расстояние L между упорами. Разделите его на число шариков N и найдите диаметр одного шарика: d = L / N.", "Measure the distance L between the stops with the ruler. Divide it by the number of balls N to get one diameter: d = L / N."],
        ["Қатарлау тәсілімен жоғарыда аталған басқа да материалдардың (бытыра, бұршақ, тары) өлшемдерін анықтаңдар.", "Способом рядов определите размеры других тел (дробь, горох, пшено).", "Use the row method for the other bodies (shot, peas, millet)."],
        ["Өлшеу мен есептеу нәтижелерін кестеге жазыңдар.", "Запишите результаты измерений и вычислений в таблицу.", "Record the measurements and calculations in the table."]],
      [["Бұранда қадамы деп қатар жатқан орам оймаларының ара қашықтығын айтады. Ол өте аз шама болуы мүмкін, сондықтан оны анықтау үшін де қатарлау тәсілі қолданылады.", "Шаг резьбы – расстояние между соседними витками. Он может быть очень мал, поэтому его тоже находят способом рядов.", "The thread pitch is the distance between neighbouring turns. It can be very small, so the row method is used."],
        ["Бұранданың орам оймалары орналасқан бөлігінің L ұзындығын сызғышпен өлшеп алыңдар. Одан кейін оймалардың N орам санын мұқият санап шығыңдар. Бұранда қадамы: d = L / N.", "Измерьте линейкой длину L нарезанной части. Затем аккуратно сосчитайте число витков N. Шаг резьбы: d = L / N.", "Measure the length L of the threaded part. Then count the number of turns N. Pitch: d = L / N."],
        ["Оймасы ішкі жағында болатын бұранғыштар (гайка) үшін ойма бедерін қағаз бетіне түсіріп алып өлшеу ұтымды (бетті жұмсақ графитпен бояп алу керек).", "Для гайки (резьба внутри) удобно получить отпечаток резьбы на бумаге (натереть поверхность графитом).", "For a nut (inner thread) make a print of the thread on paper (rub it with soft graphite)."],
        ["Өлшеулер мен есептеулер нәтижелерін кестеге толтырыңдар.", "Заполните таблицу результатов.", "Fill in the table."]]
    ];
    K.table(17, 7, 7.5, 0.5);
    /* ---------- 1-тапсырма: астауша ---------- */
    const g1 = new THREE.Group(); v3.root.add(g1);
    const tr = new THREE.Group(); g1.add(tr);
    const wood = plainMat(0x8b6a43, 0.6);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.15, 1.0), wood); bot.position.set(7.4, 0.075, 0); tr.add(bot);
    [-0.45, 0.45].forEach(z => { const w = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.45, 0.1), wood); w.position.set(7.4, 0.3, z); tr.add(w); });
    const stopMat = metalMat(0x4a78c2, 0.4);
    const stopL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.8), stopMat); stopL.position.set(-0.15, 0.45, 0); tr.add(stopL);
    const stopR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.6, 0.8), stopMat); stopR.position.set(15.2, 0.45, 0); tr.add(stopR);
    const ruler1 = K.ruler(15, { x: 0, z: 1.25, w: 1.2, px: 320, unit: "см" }); g1.add(ruler1.g);
    const MAXN = 60;
    const sph = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 18, 12), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3 }), MAXN);
    sph.count = 0; g1.add(sph);
    const o = new THREE.Object3D();
    /* ---------- 2-тапсырма: бұранда ---------- */
    const g2 = new THREE.Group(); g2.visible = false; v3.root.add(g2);
    const ruler2 = K.ruler(4, { x: 0, z: 1.3, w: 1.2, px: 600, unit: "см" }); g2.add(ruler2.g);
    let screwObj = null;
    const mkMat = new THREE.MeshBasicMaterial({ color: 0xe03030 });
    const mkMake = () => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 32), mkMat); ring.rotation.y = Math.PI / 2; g.add(ring); g.userData.ring = ring;
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 1.2), mkMat); g.add(ln); g.userData.ln = ln; g2.add(g); return g; };
    const mk1 = mkMake(), mk2 = mkMake();
    function buildScrew(s) {
      if (screwObj) { g2.remove(screwObj); screwObj.traverse(x => { x.geometry?.dispose(); }); }
      const g = new THREE.Group(); const steel = metalMat(0xb9bfc7, 0.3);
      if (s.nut) {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, s.len, 6), new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        nut.rotation.z = Math.PI / 2; nut.position.set(s.len / 2, 1.0, -1.6); g.add(nut);
        const turns = s.len / s.p, curve = new THREE.CatmullRomCurve3(Array.from({ length: Math.ceil(turns * 16) + 1 }, (_, i) => { const t = i / 16 * Math.PI * 2; return new THREE.Vector3(s.p * t / (Math.PI * 2), 1.0 + s.r * Math.cos(t), -1.6 + s.r * Math.sin(t)); }));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(turns * 16), s.p * 0.28, 6), steel));
        /* қағаздағы із */
        const W = 1024, c = document.createElement("canvas"); c.width = W; c.height = 64; const x = c.getContext("2d");
        x.fillStyle = "#fbfaf4"; x.fillRect(0, 0, W, 64); x.strokeStyle = "#333"; x.lineWidth = 6;
        for (let i = 0; i <= turns; i++) { const X = (i * s.p + 0.05) / (s.len + 0.1) * W; x.beginPath(); x.moveTo(X, 6); x.lineTo(X - 6, 58); x.stroke(); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(s.len + 0.1, 0.8), new THREE.MeshBasicMaterial({ map: t })); paper.rotation.x = -Math.PI / 2; paper.position.set(s.len / 2, 0.02, 0.2); g.add(paper);
      } else {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(s.r - s.p * 0.3, s.r - s.p * 0.3, s.len, 24), steel); core.rotation.z = Math.PI / 2; core.position.set(s.len / 2, s.r, 0); g.add(core);
        const turns = s.len / s.p, curve = new THREE.CatmullRomCurve3(Array.from({ length: Math.ceil(turns * 16) + 1 }, (_, i) => { const t = i / 16 * Math.PI * 2; return new THREE.Vector3(Math.min(s.len, s.p * t / (Math.PI * 2)), s.r + (s.r - s.p * 0.3) * Math.cos(t), (s.r - s.p * 0.3) * Math.sin(t)); }));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(turns * 16), s.p * 0.32, 6), steel));
        const head = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 1.8, s.r * 1.8, 0.35, 6), steel); head.rotation.z = Math.PI / 2; head.position.set(-0.6, s.r, 0); g.add(head);
        const shank = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.95, s.r * 0.95, 0.45, 20), steel); shank.rotation.z = Math.PI / 2; shank.position.set(-0.22, s.r, 0); g.add(shank);
      }
      g2.add(g); screwObj = g;
    }
    let body = "ball", N = 10, placed = [], packed = false, Lread = null, scr = "bolt", nTurn = 10, Lread2 = null, phase = 0;
    const setStep = () => ctx.steps(STEPS[ctx.task], ctx.task === 0 ? (packed ? (Lread != null ? 3 : 1) : 0) : (Lread2 != null ? 3 : 1));
    function place() {
      const b = BODIES[body]; const nmax = Math.floor(14.6 / (b.d * 1.08)); N = Math.min(N, nmax);
      placed = Array.from({ length: N }, () => b.d * (1 + b.s * gauss()));
      const free = 14.8 - placed.reduce((a, x) => a + x, 0), w = placed.map(() => Math.random() + 0.2), ws = w.reduce((a, x) => a + x, 0);
      let x = 0; placed = placed.map((d, i) => { x += free * w[i] / ws; const p = { d, x0: x + d / 2, x: x + d / 2 }; x += d; return p; });
      sph.material.color.setHex(0xffffff); sph.material.metalness = b.metal ? 0.8 : 0.05; sph.material.roughness = b.metal ? 0.25 : 0.6;
      const c = new THREE.Color(b.col); placed.forEach((p, i) => sph.setColorAt(i, c)); if (sph.instanceColor) sph.instanceColor.needsUpdate = true;
      sph.count = N; stopR.position.x = 15.2; packed = false; Lread = null; drawBalls(); ui(); setStep();
    }
    function drawBalls() { placed.forEach((p, i) => { o.position.set(p.x, 0.15 + p.d / 2, 0); o.scale.setScalar(p.d); o.updateMatrix(); sph.setMatrixAt(i, o.matrix); }); sph.instanceMatrix.needsUpdate = true; }
    async function pack() {
      if (!placed.length) return;
      let x = 0; const tgt = placed.map(p => { const c = x + p.d / 2; x += p.d; return c; }); const from = placed.map(p => p.x), sr = stopR.position.x;
      await tw.run(1.4, u => { placed.forEach((p, i) => p.x = from[i] + (tgt[i] - from[i]) * u); stopR.position.x = sr + (x + 0.15 - sr) * u; drawBalls(); });
      packed = true; ui(); setStep();
    }
    function zoomTo(xc) {
      const tgt = v3.root.localToWorld(new THREE.Vector3(xc, 0.3, 0.8)), cam0 = v3.camera.position.clone(), t0 = v3.controls.target.clone();
      const cam1 = tgt.clone().add(new THREE.Vector3(0, 0.1, 0.16));
      tw.run(1.2, u => { v3.controls.target.lerpVectors(t0, tgt, u); v3.camera.position.lerpVectors(cam0, cam1, u); });
    }
    function zoomOut() { const cam0 = v3.camera.position.clone(), t0 = v3.controls.target.clone(); tw.run(1, u => { v3.controls.target.lerpVectors(t0, new THREE.Vector3(), u); v3.camera.position.lerpVectors(cam0, new THREE.Vector3(0.02, 0.36, 0.5), u); }); }
    function measure() {
      if (!packed) { ctx.msg(["Алдымен тиектерді түйістіріңіз.", "Сначала сдвиньте упоры.", "Move the stops together first."]); return; }
      const Lt = placed.reduce((a, p) => a + p.d, 0) * 10; Lread = Math.max(1, Math.round(Lt + 0.25 * gauss())); zoomTo(Lt / 10); ui(); setStep();
    }
    function measure2() {
      const s = SCREWS[scr]; const Lt = nTurn * s.p * 10 + 0.2 * gauss(); Lread2 = Math.max(1, Math.round(Lt)); ui(); setStep();
    }
    function record() {
      const t = ctx.task, rows = ctx.rows();
      if (t === 0) { if (Lread == null) { ctx.msg(["Алдымен сызғышпен L-ді өлшеңіз.", "Сначала измерьте L линейкой.", "Measure L first."]); return; }
        rows.push({ b: body, N, L: Lread }); }
      else { if (Lread2 == null) { ctx.msg(["Алдымен L-ді өлшеңіз.", "Сначала измерьте L.", "Measure L first."]); return; } rows.push({ s: scr, N: nTurn, L: Lread2 }); }
      ctx.persist(); show(); ctx.msg(["Кестеге жазылды.", "Записано в таблицу.", "Recorded."]);
    }
    function show() {
      const t = ctx.task, rows = ctx.rows();
      if (t === 0) {
        ctx.table([["Зерттелетін дене", "Исследуемое тело", "Body"], ["Қатардағы бөлшектер саны, N", "Число частиц в ряду, N", "Number in row, N"], U("Қатардың ұзындығы, L, мм").replace("Қатардың ұзындығы", L(["Қатардың ұзындығы", "Длина ряда", "Row length"])), U("Диаметр, d, мм").replace("Диаметр", L(["Диаметр", "Диаметр", "Diameter"])), U("Өлшеу қателігі, h_d, мм").replace("Өлшеу қателігі", L(["Өлшеу қателігі", "Погрешность", "Error"]))],
          rows.map(r => [L(BODIES[r.b].n), r.N, r.L, f(r.L / r.N, 2), f(0.5 / r.N, 3)]));
        const by = {}; rows.forEach(r => (by[r.b] = by[r.b] || []).push(r));
        ctx.calc(rows.length ? Object.entries(by).map(([k, rs]) => { const d = rs.reduce((a, r) => a + r.L, 0) / rs.reduce((a, r) => a + r.N, 0), h = 0.5 / Math.max(...rs.map(r => r.N));
          return `<p><b>${L(BODIES[k].n)}:</b> d = L / N = ${rs.map(r => `${r.L}/${r.N}`).join(", ")} → d<sub>${L(["орт", "ср", "avg"])}</sub> ≈ ${f(d, 2)} ${U("мм")}; ${f(d - h, 2)} ${U("мм")} &lt; d &lt; ${f(d + h, 2)} ${U("мм")}</p>`; }).join("")
          : `<p class="muted">${L(["Есептеу кестеге жазылған өлшеулер бойынша жүргізіледі.", "Вычисления выполняются по данным таблицы.", "Calculations use the recorded data."])}</p>`);
        const ser = Object.entries(by).map(([k, rs]) => { const c = "#" + new THREE.Color(BODIES[k].col).getHexString(); const d = rs.reduce((a, r) => a + r.L, 0) / rs.reduce((a, r) => a + r.N, 0);
          return [{ color: c, pts: rs.map(r => [r.N, r.L]), dots: true, label: L(BODIES[k].n) + ` (d ≈ ${f(d, 2)} ${U("мм")})` }, { color: c, pts: [[0, 0], [60, 60 * d]], line: true, dash: [5, 4], width: 1.2 }]; }).flat();
        plot(ctx.gr, { series: ser.length ? ser : [{ color: COL.muted, pts: [] }], xlab: "N", ylab: U("L, мм"), xmax: 60, ymax: 160 });
      } else {
        ctx.table([["Зерттелетін дене", "Исследуемое тело", "Body"], U("Ойма ұзындығы, L, мм").replace("Ойма ұзындығы", L(["Ойма ұзындығы", "Длина резьбы", "Thread length"])), ["Орам саны, N", "Число витков, N", "Turns, N"], U("Бұранда қадамы, d, мм").replace("Бұранда қадамы", L(["Бұранда қадамы", "Шаг резьбы", "Pitch"])), U("Қадамды өлшеу қателігі, h_d, мм").replace("Қадамды өлшеу қателігі", L(["Қадамды өлшеу қателігі", "Погрешность шага", "Pitch error"]))],
          rows.map(r => [L(SCREWS[r.s].n), r.L, r.N, f(r.L / r.N, 2), `${f(r.L / r.N - 0.5 / r.N, 2)} &lt; d &lt; ${f(r.L / r.N + 0.5 / r.N, 2)}`]));
        ctx.calc(rows.length ? rows.map(r => `<p>${L(SCREWS[r.s].n)}: d = ${r.L} ${U("мм")} / ${r.N} = ${f(r.L / r.N, 2)} ${U("мм")}, h<sub>d</sub> = 0,5 ${U("мм")} / ${r.N} = ${f(0.5 / r.N, 3)} ${U("мм")}</p>`).join("") : `<p class="muted">${L(["Әзірге өлшеу жоқ.", "Пока нет измерений.", "No measurements yet."])}</p>`);
        const by = {}; rows.forEach(r => (by[r.s] = by[r.s] || []).push(r)); const cols = { bolt: COL.accent, nut: COL.hot, screw: COL.dye };
        plot(ctx.gr, { series: Object.entries(by).map(([k, rs]) => ({ color: cols[k], pts: rs.map(r => [r.N, r.L]), dots: true, label: L(SCREWS[k].n) })).concat([{ color: COL.muted, pts: [] }]), xlab: "N", ylab: U("L, мм"), xmax: 40, ymax: 40 });
      }
    }
    function ui() {
      const t = ctx.task;
      if (t === 0) {
        const b = BODIES[body], nmax = Math.floor(14.6 / (b.d * 1.08));
        ctx.ctrl(`<div><label class="label" for="zb">${L(["Зерттелетін дене", "Исследуемое тело", "Body"])}</label><select id="zb">${Object.entries(BODIES).map(([k, v]) => `<option value="${k}"${k === body ? " selected" : ""}>${L(v.n)}</option>`).join("")}</select></div>
          <div class="ctrl"><label for="zn">${L(["Астаушадағы денелер саны, N", "Число тел в желобке, N", "Bodies in trough, N"])}</label><output>${N}</output><input id="zn" type="range" min="3" max="${nmax}" value="${Math.min(N, nmax)}"></div>
          <div class="btns">${btn("zPl", ["Астаушаға салу", "Положить в желобок", "Put in trough"])}${btn("zPk", ["Тиектерді түйістіру", "Сдвинуть упоры", "Close the stops"], !packed && placed.length)}${btn("zMs", ["Сызғышпен L өлшеу", "Измерить L линейкой", "Measure L"], packed && Lread == null)}${btn("zRc", ["Кестеге жазу", "Записать в таблицу", "Record in table"], Lread != null)}${btn("zZo", ["Жалпы көрініс", "Общий вид", "Overview"])}</div>
          <dl class="readout"><dt>${L(["Сызғыштың бөлік құны", "Цена деления линейки", "Ruler division"])}</dt><dd>1 ${U("мм")}</dd><dt>${L(["Қатардың ұзындығы, L", "Длина ряда, L", "Row length, L"])}</dt><dd>${Lread != null ? Lread + " " + U("мм") : "–"}</dd><dt>d = L / N</dt><dd>${Lread != null ? f(Lread / N, 2) + " " + U("мм") : "–"}</dd></dl>
          <p class="small muted" id="zjMsg" role="status"></p>`);
        $("zb").addEventListener("change", e => { body = e.target.value; place(); });
        $("zn").addEventListener("input", e => { N = +e.target.value; e.target.previousElementSibling.textContent = N; });
        $("zn").addEventListener("change", () => place());
        $("zPl").addEventListener("click", place); $("zPk").addEventListener("click", pack); $("zMs").addEventListener("click", measure); $("zRc").addEventListener("click", record); $("zZo").addEventListener("click", zoomOut);
        ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["қатардың оң жақ шетін сызғыштың шкаласымен салыстырыңыз (жақындату үшін дөңгелекті айналдырыңыз).", "сравните правый край ряда со шкалой линейки (приблизьте колесом мыши).", "compare the right end of the row with the ruler (zoom with the mouse wheel)."])}`);
      } else {
        const s = SCREWS[scr], nmax = Math.floor(s.len / s.p + 1e-6);
        ctx.ctrl(`<div><label class="label" for="zs">${L(["Зерттелетін дене", "Исследуемое тело", "Body"])}</label><select id="zs">${Object.entries(SCREWS).map(([k, v]) => `<option value="${k}"${k === scr ? " selected" : ""}>${L(v.n)}</option>`).join("")}</select></div>
          <div class="ctrl"><label for="zt">${L(["Саналатын орамдар саны, N", "Число отсчитываемых витков, N", "Turns counted, N"])}</label><output>${nTurn}</output><input id="zt" type="range" min="2" max="${nmax}" value="${Math.min(nTurn, nmax)}"></div>
          <div class="btns">${btn("zMs2", ["Сызғышпен L өлшеу", "Измерить L линейкой", "Measure L"], Lread2 == null)}${btn("zRc2", ["Кестеге жазу", "Записать в таблицу", "Record in table"], Lread2 != null)}</div>
          <dl class="readout"><dt>${L(["Ойма ұзындығы, L", "Длина резьбы, L", "Thread length, L"])}</dt><dd>${Lread2 != null ? Lread2 + " " + U("мм") : "–"}</dd><dt>d = L / N</dt><dd>${Lread2 != null ? f(Lread2 / nTurn, 2) + " " + U("мм") : "–"}</dd></dl>
          <p class="small muted" id="zjMsg" role="status"></p>`);
        $("zs").addEventListener("change", e => { scr = e.target.value; nTurn = Math.min(nTurn, Math.floor(SCREWS[scr].len / SCREWS[scr].p)); setScrew(); });
        $("zt").addEventListener("input", e => { nTurn = +e.target.value; e.target.previousElementSibling.textContent = nTurn; Lread2 = null; markers(); });
        $("zt").addEventListener("change", () => { ui(); setStep(); });
        $("zMs2").addEventListener("click", measure2); $("zRc2").addEventListener("click", record);
        ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["қызыл белгілер арасындағы орамдарды санаңыз. Гайканың оймасы ішінде, сондықтан оның қағаздағы ізі (бедері) берілген.", "посчитайте витки между красными метками. У гайки резьба внутри, поэтому дан её отпечаток на бумаге.", "count the turns between the red marks. The nut's thread is inside, so its paper print is shown."])}`);
      }
    }
    function markers() { const s = SCREWS[scr]; [mk1, mk2].forEach((m, i) => { m.position.set(i ? nTurn * s.p : 0, 0, 0);
      const ry = s.nut ? 1.0 : s.r, rz = s.nut ? -1.6 : 0; m.userData.ring.position.set(0, ry, rz); m.userData.ring.scale.setScalar(s.nut ? 0.6 : s.r + 0.08); m.userData.ln.position.set(0, 0.22, 1.3); }); }
    function setScrew() { buildScrew(SCREWS[scr]); Lread2 = null; markers(); ui(); setStep(); }
    function setTask(t) {
      g1.visible = t === 0; g2.visible = t === 1;
      v3.controls.target.set(0, 0, 0);
      if (t === 1) { const S = 1 / 7.5; v3.root.scale.setScalar(S); v3.root.position.set(-1.3 * S, -0.3 * S, 0.1 * S); v3.camera.position.set(0.0, 0.38, 0.6); }
      else { v3.root.scale.setScalar(1 / 17); v3.root.position.set(-7.5 / 17, -0.6 / 17, -0.6 / 17); v3.camera.position.set(0.02, 0.36, 0.5); }
      ctx.graphTag(t === 0 ? LAB7.graph : ["Ойма ұзындығының орам санына тәуелділігі, L(N)", "Зависимость длины резьбы от числа витков, L(N)", "Thread length vs number of turns, L(N)"]);
      if (t === 1) setScrew(); else { ui(); setStep(); }
      show();
    }
    place(); setTask(0);
    return { frame() { }, setTask, clear() { ctx.setRows("t" + ctx.task, []); show(); } };
  }
};

/* ======================================================================
   Калориметрия сахнасы (8-сынып №1, №2; 10-сынып №4)
   ====================================================================== */
function calScene(ctx, { kettle = true, beaker = true, mensur = false, iceBowl = false } = {}) {
  const { K, v3 } = ctx;
  K.table(52, 26, 0, 0);
  const cal = K.calorimeter({ x: 0, z: 0 });
  const th = K.thermometer({ len: 16 }); th.at(1.2, 1.2, 0.6, 0.14);
  const S = { cal, th };
  if (kettle) {
    const g = new THREE.Group(); g.position.set(-14, 0, 0); v3.root.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 9, 32), metalMat(0xc4c9d0, 0.25)); body.position.y = 4.5; g.add(body);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(3.4, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), metalMat(0xc4c9d0, 0.25)); lid.position.y = 9; lid.scale.y = 0.35; g.add(lid);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 5, 12), metalMat(0xc4c9d0, 0.25)); sp.position.set(4.6, 6.8, 0); sp.rotation.z = -0.9; g.add(sp);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 8, 20, Math.PI), plainMat(0x222222)); hd.position.set(-3.6, 6, 0); hd.rotation.z = Math.PI / 2; g.add(hd);
    const steamG = new THREE.SphereGeometry(0.4, 8, 6), steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
    const steam = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(steamG, steamM); m.userData.t = i / 10; g.add(m); return m; });
    S.kettle = { g, steam, spoutTip: new THREE.Vector3(7, 8.6, 0) };
  }
  if (beaker) S.beaker = K.vessel(2.9, 9, { x: 12, z: 0 });
  if (mensur) {
    const MH = 16, m = K.vessel(1.9, MH, { x: 12, z: -6 });
    const tex = document.createElement("canvas"); tex.width = 64; tex.height = 1024; const x = tex.getContext("2d");
    x.clearRect(0, 0, 64, 1024); x.strokeStyle = "#1b2b3a"; x.fillStyle = "#1b2b3a"; x.font = "bold 20px sans-serif";
    const area = m.area, cmPer = 1 / area; // 1 мл – биіктігі
    for (let v = 0; v <= Math.floor(MH * area); v += 2) { const y = 1024 - (v * cmPer) / MH * 1024; const big = v % 10 === 0; x.lineWidth = big ? 3 : 1.5; x.beginPath(); x.moveTo(0, y); x.lineTo(big ? 30 : 16, y); x.stroke(); if (v % 20 === 0 && v) x.fillText(String(v), 32, y + 7); }
    const t = new THREE.CanvasTexture(tex); t.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.2, MH), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); sc.position.set(-0.4, MH / 2, 1.92); m.g.add(sc);
    K.label(L(["мензурка, мл", "мензурка, мл", "cylinder, mL"]), COL.muted, 1.3, 12, MH + 1.6, -6);
    S.mensur = m;
  }
  if (iceBowl) {
    const b = K.vessel(4.5, 6, { x: 13, z: 1 }); b.volume(260); b.color(0x9fd3ef);
    const ice = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.8, roughness: 0.1 });
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(rnd(1.4, 2.2), rnd(1.2, 1.8), rnd(1.4, 2)), ice); c.position.set(rnd(-2.2, 2.2), 3.6 + rnd(0, 0.6), rnd(-2.2, 2.2)); c.rotation.set(rnd(0, 1), rnd(0, 3), rnd(0, 1)); b.g.add(c); }
    K.label(L(["еріп жатқан мұз, 0 °C", "тающий лёд, 0 °C", "melting ice, 0 °C"]), COL.muted, 1.3, 13, 8.5, 1);
    S.iceBowl = b;
  }
  K.label(L(["калориметр", "калориметр", "calorimeter"]), COL.muted, 1.3, 0, 12.6, 0);
  return S;
}
/* шәйнектен немесе стақаннан құю анимациясы */
async function pourFrom(ctx, grp, to, { dur = 1.6, tilt = -0.8, lift = 13, dx = -10, onU } = {}) {
  const { tw, K } = ctx; const p0 = grp.position.clone(), r0 = grp.rotation.z;
  const target = new THREE.Vector3(to.x + dx, lift, to.z);
  await tw.run(0.9, u => { grp.position.lerpVectors(p0, target, u); grp.rotation.z = r0 + tilt * u; });
  const st = K.stream(0x8cc4ea); st.show(to.x + 0.6, lift + 0.8, to.y);
  await tw.run(dur, u => onU && onU(u));
  st.hide(); ctx.v3.root.remove(st.m);
  await tw.run(0.9, u => { grp.position.lerpVectors(target, p0, u); grp.rotation.z = r0 + tilt * (1 - u); });
}

/* ======================================================================
   8-сынып, №1. Температуралары әртүрлі суды араластырғандағы жылу мөлшерін салыстыру
   ====================================================================== */
const LAB8a = {
  id: "8-1", grade: 8, no: 1,
  title: ["Температуралары әртүрлі суды араластырғандағы жылу мөлшерін салыстыру", "Сравнение количеств теплоты при смешивании воды разной температуры", "Comparing heat when mixing water of different temperatures"],
  src: ["Оқулық: Б. Кронгардт, Ж. Насохова «Физика 8», «Мектеп», 2018, 221-бет, 1-жұмыс (§7 «Жылу мөлшері»). Зертханалық жинақ, 8-сынып, №1.", "Учебник: Б. Кронгардт, Ж. Насохова «Физика 8», «Мектеп», 2018, с. 221, работа 1 (§7). Сборник лабораторных работ, 8 класс, №1.", "Textbook: B. Krongart, Zh. Nasokhova, Physics 8, Mektep, 2018, p. 221, work 1 (§7). Lab collection, grade 8, No. 1."],
  intro: ["Жылу беру процесінде ыстық денеден салқын денеге жылу энергиясы тасымалданады. Егер осы кезде сыртқы ортамен жылу алмасу болмаса, онда салқын дененің алған жылу мөлшері ыстық денеге берген жылу мөлшеріне тең болады.", "При теплопередаче энергия переходит от горячего тела к холодному. Если нет теплообмена с окружающей средой, количество теплоты, полученное холодным телом, равно отданному горячим.", "In heat transfer, energy flows from the hot body to the cold one. Without heat exchange with the surroundings, the heat gained by the cold body equals the heat given by the hot one."],
  aim: ["Суды араластыру кезінде ыстық судың берген және салқын судың алған жылу мөлшерін анықтау және жоғарыда айтылған сөздердің дұрыстығына көз жеткізу.", "Определить количество теплоты, отданное горячей и полученное холодной водой при смешивании, и убедиться в справедливости сказанного.", "Find the heat given by the hot water and gained by the cold water when mixing, and check the statement above."],
  equip: ["Мензурка, термометр, стақан, калориметр, ішінде ыстық суы бар шәйнек (барлық сыныпқа біреу).", "Мензурка, термометр, стакан, калориметр, чайник с горячей водой (один на класс).", "Measuring cylinder, thermometer, beaker, calorimeter, a kettle of hot water (one per class)."],
  theory: ["<p class=\"zjf\">Q₁ = c m₁ (t₁ − t) &nbsp;·&nbsp; Q₂ = c m₂ (t − t₂)</p><p>c = 4200 Дж/(кг·°C) – судың меншікті жылусыйымдылығы. Салыстырмалы қателік: ε = |Q₁ − Q₂| / Q₁ · 100 %.</p><p class=\"small muted\">Виртуалды калориметрдің ішкі стақаны (алюминий, 40 г) мен ауа да жылу алады, сондықтан нақты тәжірибедегідей Q₁ мен Q₂ сәл ерекшеленеді.</p>",
    "<p class=\"zjf\">Q₁ = c m₁ (t₁ − t) &nbsp;·&nbsp; Q₂ = c m₂ (t − t₂)</p><p>c = 4200 Дж/(кг·°C) – удельная теплоёмкость воды. Относительная погрешность: ε = |Q₁ − Q₂| / Q₁ · 100 %.</p><p class=\"small muted\">Внутренний стакан виртуального калориметра (алюминий, 40 г) и воздух тоже получают теплоту, поэтому, как и в реальном опыте, Q₁ и Q₂ немного различаются.</p>",
    "<p class=\"zjf\">Q₁ = c m₁ (t₁ − t) &nbsp;·&nbsp; Q₂ = c m₂ (t − t₂)</p><p>c = 4200 J/(kg·°C) is the specific heat of water. Relative error: ε = |Q₁ − Q₂| / Q₁ · 100 %.</p><p class=\"small muted\">The inner cup of the virtual calorimeter (aluminium, 40 g) and the air also take heat, so, as in a real experiment, Q₁ and Q₂ differ slightly.</p>"],
  graph: ["Термометр көрсеткіші, уақыт бойынша", "Показания термометра во времени", "Thermometer reading vs time"],
  concl: ["Ыстық судың берген жылу мөлшері Q₁ мен салқын судың алған жылу мөлшері Q₂ шамамен тең болды: жылу балансының теңдеуі орындалады. Айырмашылық (бірнеше пайыз) калориметрдің ішкі стақаны мен қоршаған ауаның жылу алуынан, термометрдің бөлік құнының (1 °C) үлкендігінен және температураны ерте не кеш өлшеуден туындайды.", "Количество теплоты Q₁, отданное горячей водой, примерно равно количеству теплоты Q₂, полученному холодной: уравнение теплового баланса выполняется. Различие (несколько процентов) связано с нагреванием стакана калориметра и воздуха, ценой деления термометра (1 °C) и моментом отсчёта.", "The heat given by the hot water, Q₁, is about equal to the heat gained by the cold water, Q₂: the heat-balance equation holds. The difference (a few percent) comes from heating of the calorimeter cup and air, the 1 °C thermometer division, and when the reading is taken."],
  questions: [
    [["Неліктен Q₁ әдетте Q₂-ден сәл үлкен шығады?", "Почему Q₁ обычно немного больше Q₂?", "Why is Q₁ usually a little larger than Q₂?"], ["Ыстық су берген жылудың бір бөлігі калориметр стақанын және қоршаған ауаны жылытуға жұмсалады.", "Часть теплоты горячей воды идёт на нагревание стакана калориметра и окружающего воздуха.", "Part of the hot water's heat warms the calorimeter cup and the surrounding air."]],
    [["Неліктен ыстық суды калориметрге, ал салқын суды кәдімгі стақанға құяды?", "Почему горячую воду наливают в калориметр, а холодную – в обычный стакан?", "Why is the hot water put in the calorimeter and the cold water in an ordinary beaker?"], ["Ыстық су тез суиды, калориметр оны сыртқы ортадан оқшаулайды. Салқын судың температурасы бөлме температурасына жақын, сондықтан ол аз өзгереді.", "Горячая вода быстро остывает, калориметр изолирует её. Температура холодной воды близка к комнатной и меняется мало.", "Hot water cools quickly and the calorimeter insulates it. Cold water is near room temperature and changes little."]],
    [["Қоспаның температурасын қашан өлшеу керек?", "Когда нужно измерять температуру смеси?", "When should the mixture temperature be read?"], ["Араластырғаннан кейін термометрдің көрсеткіші өзгеруін тоқтатқанда (жылулық тепе-теңдік орнағанда).", "После перемешивания, когда показания термометра перестанут меняться (установится тепловое равновесие).", "After stirring, when the reading stops changing (thermal equilibrium)."]]
  ],
  view: { box: [46, 18, 20], center: [-2, 6, 1], cam: [0.05, 0.38, 0.8] },
  mount(ctx) {
    const { K, $ } = ctx;
    const STEPS = [
      ["Калориметрдің сыртқы ыдысының ішіндегі стақанға m₁ = 100 г ыстық су құйып, судың t₁ температурасын өлшеңдер;", "Налейте во внутренний стакан калориметра m₁ = 100 г горячей воды и измерьте её температуру t₁;", "Pour m₁ = 100 g of hot water into the inner cup of the calorimeter and measure its temperature t₁;"],
      ["стақанға салқын судың осындай мөлшерін құйып, оның t₂ температурасын өлшеңдер;", "налейте в стакан столько же холодной воды и измерьте её температуру t₂;", "pour the same amount of cold water into the beaker and measure its temperature t₂;"],
      ["салқын суды калориметрдің ішіндегі ыстық суға құйыңдар, алынған қоспаны термометрдің ұшымен араластырыңдар. Қоспаның t температурасын өлшеңдер;", "влейте холодную воду в горячую воду калориметра, перемешайте смесь термометром. Измерьте температуру смеси t;", "pour the cold water into the hot water in the calorimeter, stir with the thermometer. Measure the mixture temperature t;"],
      ["тәжірибені үш рет қайталап, нәтижесін кестеге толтырыңдар;", "повторите опыт три раза и заполните таблицу;", "repeat the experiment three times and fill in the table;"],
      ["алынған орташа мәндерді Q₁ = c m₁ (t₁ − t) формуласына қойып, ыстық судың берген жылу мөлшерін есептеңдер;", "подставив средние значения в формулу Q₁ = c m₁ (t₁ − t), вычислите теплоту, отданную горячей водой;", "using the averages, compute the heat given by the hot water, Q₁ = c m₁ (t₁ − t);"],
      ["Q₂ = c m₂ (t − t₂) формуласы бойынша салқын судың алған жылу мөлшерін есептеңдер;", "по формуле Q₂ = c m₂ (t − t₂) вычислите теплоту, полученную холодной водой;", "compute the heat gained by the cold water, Q₂ = c m₂ (t − t₂);"],
      ["алынған нәтижелерді салыстырыңдар. Қорытынды жасаңдар. Тәжірибенің қателігін бағалап, оның себебін түсіндіріңдер.", "сравните результаты. Сделайте вывод. Оцените погрешность опыта и объясните её причину.", "compare the results, draw a conclusion, estimate the error and explain its cause."]
    ];
    const S = calScene(ctx, { kettle: true, beaker: true });
    const st = { s: 0, Tk: rnd(76, 84), cupT: ROOM, cupC: 0.040 * 920, mw: 0, Tw: ROOM, mb: 0, Tb: ROOM, m2: 0.100, where: "air", t: 0, hist: [], marks: [], cur: {} };
    const thermo = new Thermo(ROOM, 3, 1);
    let speed = 5;
    const thPos = { air: [-4, 0.45, 9, 1.5708], cal: [1.2, 1.2, 0.6, 0.14], beaker: [12.8, 0.8, 0.4, 0.12] };
    function moveTh(w) { st.where = w; const p = thPos[w]; const g = S.th.g, p0 = g.position.clone(), r0 = g.rotation.z; const p1 = new THREE.Vector3(p[0], p[1], p[2]);
      ctx.tw.run(0.8, u => { g.position.lerpVectors(p0, p1, u); g.position.y += Math.sin(u * Math.PI) * 10; g.rotation.z = r0 + (p[3] - r0) * u; }); }
    S.th.g.position.set(...thPos.air.slice(0, 3)); S.th.g.rotation.z = thPos.air[3];
    const envT = () => st.where === "cal" ? (st.mw > 0 ? st.Tw : st.cupT) : st.where === "beaker" ? (st.mb > 0 ? st.Tb : ROOM) : ROOM;
    function physics(dt) {
      st.Tk -= (st.Tk - ROOM) * 0.0006 * dt;
      if (st.mw > 0) {
        const Cw = st.mw * c_w, P = 5 * (st.Tw - st.cupT), Pl = 0.12 * (st.Tw - ROOM);
        st.Tw -= (P + Pl) * dt / Cw; st.cupT += P * dt / st.cupC;
      } else st.cupT += (ROOM - st.cupT) * 0.01 * dt;
      if (st.mb > 0) st.Tb += (ROOM - st.Tb) * 0.0005 * dt;
      thermo.step(envT(), dt);
    }
    async function pourHot() {
      const m1 = 0.1 + 0.0005 * gauss(); st.busy = true; ui();
      await pourFrom(ctx, S.kettle.g, { x: 0, y: S.cal.top - 1, z: 0 }, { onU: u => { S.cal.inner.volume(u * m1 * 1000); S.cal.inner.color(waterColor(st.Tk)); } });
      st.mw = m1; st.Tw = st.Tk; st.cur = { m1: 0.1 }; st.s = 1; st.busy = false; moveTh("cal"); st.marks = []; st.hist = []; st.t = 0; ui();
    }
    async function pourCold() {
      st.busy = true; ui(); const T2 = rnd(14, 18), m2 = st.m2 * (1 + 0.004 * gauss());
      S.beaker.color(waterColor(T2)); await ctx.tw.run(1.2, u => S.beaker.volume(u * m2 * 1000));
      st.mb = m2; st.Tb = T2; st.cur.m2 = st.m2; st.s = 3; st.busy = false; moveTh("beaker"); ui();
    }
    async function mix() {
      st.busy = true; ui(); moveTh("air");
      const bg = S.beaker.g, mb = st.mb;
      await pourFrom(ctx, bg, { x: 0, y: S.cal.top - 1, z: 0 }, { tilt: -1.3, lift: 14, dx: -9, onU: u => { S.beaker.volume((1 - u) * mb * 1000); S.cal.inner.volume((st.mw + u * mb) * 1000); } });
      bg.position.set(12, 0, 0); bg.rotation.z = 0;
      st.Tw = (st.mw * st.Tw + mb * st.Tb) / (st.mw + mb); st.mw += mb; st.mb = 0; S.beaker.volume(0);
      st.s = 5; st.busy = false; moveTh("cal"); ui();
    }
    function readT(key) {
      st.cur[key] = thermo.read; st.marks.push([st.t, thermo.T]);
      if (key === "t1") st.s = 2; if (key === "t2") st.s = 4;
      if (key === "t") { const rows = ctx.rows(); rows.push({ ...st.cur }); ctx.persist(); st.s = 6; show(); }
      ui();
    }
    function newTrial() {
      st.mw = 0; st.mb = 0; st.cupT = ROOM; st.s = 0; st.cur = {}; st.Tk = Math.max(st.Tk, 70) + rnd(-1, 1);
      S.cal.inner.volume(0); S.beaker.volume(0); moveTh("air"); st.hist = []; st.marks = []; st.t = 0; ui();
    }
    function show() {
      const rows = ctx.rows();
      const H = [["№", "№", "No."], U("Ыстық судың массасы, m₁, кг").replace("Ыстық судың массасы", L(["Ыстық судың массасы", "Масса горячей воды", "Hot water mass"])),
        U("Ыстық судың температурасы, t₁, °C").replace("Ыстық судың температурасы", L(["Ыстық судың температурасы", "Температура горячей воды", "Hot water temp."])),
        U("Салқын судың массасы, m₂, кг").replace("Салқын судың массасы", L(["Салқын судың массасы", "Масса холодной воды", "Cold water mass"])),
        U("Салқын судың температурасы, t₂, °C").replace("Салқын судың температурасы", L(["Салқын судың температурасы", "Температура холодной воды", "Cold water temp."])),
        U("Қоспаның температурасы, t, °C").replace("Қоспаның температурасы", L(["Қоспаның температурасы", "Температура смеси", "Mixture temp."]))];
      const av = k => rows.reduce((a, r) => a + r[k], 0) / rows.length;
      ctx.table(H, rows.map((r, i) => [i + 1, f(r.m1, 3), f(r.t1, 1), f(r.m2, 3), f(r.t2, 1), f(r.t, 1)]),
        rows.length ? [[L(["Орташа", "Среднее", "Mean"]), f(av("m1"), 3), f(av("t1"), 1), f(av("m2"), 3), f(av("t2"), 1), f(av("t"), 1)]] : null);
      if (rows.length) {
        const m1 = av("m1"), t1 = av("t1"), m2 = av("m2"), t2 = av("t2"), t = av("t"), Q1 = c_w * m1 * (t1 - t), Q2 = c_w * m2 * (t - t2), e = Math.abs(Q1 - Q2) / Q1 * 100;
        ctx.calc(`<p>Q₁ = c m₁ (t₁ − t) = 4200 · ${f(m1, 3)} · (${f(t1, 1)} − ${f(t, 1)}) = <b>${f(Q1, 0)} ${U("Дж")}</b></p>
          <p>Q₂ = c m₂ (t − t₂) = 4200 · ${f(m2, 3)} · (${f(t, 1)} − ${f(t2, 1)}) = <b>${f(Q2, 0)} ${U("Дж")}</b></p>
          <p>ε = |Q₁ − Q₂| / Q₁ · 100 % = <b>${f(e, 1)} %</b>${rows.length < 3 ? ` <span class="muted small">(${L(["оқулық бойынша тәжірибені 3 рет қайталау керек", "по учебнику опыт повторяют 3 раза", "the textbook asks for 3 repetitions"])}: ${rows.length}/3)</span>` : ""}</p>`);
      } else ctx.calc(`<p class="muted">${L(["Есептеу орташа мәндер бойынша жүргізіледі (кемінде бір тәжірибе керек).", "Вычисления по средним значениям (нужен хотя бы один опыт).", "Calculated from the means (at least one trial needed)."])}</p>`);
    }
    function ui() {
      const s = st.s, b = st.busy, c = st.cur, rows = ctx.rows();
      const step = s <= 1 ? 0 : s <= 3 ? 1 : s <= 5 ? 2 : rows.length >= 3 ? 6 : 3;
      ctx.steps(STEPS, step);
      ctx.ctrl(`<div class="ctrl"><label for="zm2">${L(["Салқын судың массасы, m₂", "Масса холодной воды, m₂", "Cold water mass, m₂"])}</label><output>${Math.round(st.m2 * 1000)} ${U("г")}</output><input id="zm2" type="range" min="50" max="150" step="5" value="${Math.round(st.m2 * 1000)}" ${s > 2 ? "disabled" : ""}></div>
        ${speedSel("zsp", speed)}
        <div class="btns">
          ${s === 0 && !b ? btn("a0", ["1. Калориметрге 100 г ыстық су құю", "1. Налить 100 г горячей воды в калориметр", "1. Pour 100 g of hot water"], true) : ""}
          ${s === 1 && !b ? btn("a1", ["t₁ көрсеткішін жазу", "Записать t₁", "Record t₁"], true) : ""}
          ${s === 2 && !b ? btn("a2", ["2. Стақанға салқын су құю", "2. Налить холодную воду в стакан", "2. Pour cold water into beaker"], true) : ""}
          ${s === 3 && !b ? btn("a3", ["t₂ көрсеткішін жазу", "Записать t₂", "Record t₂"], true) : ""}
          ${s === 4 && !b ? btn("a4", ["3. Салқын суды калориметрге құйып, араластыру", "3. Влить холодную воду в калориметр и перемешать", "3. Pour cold into calorimeter and stir"], true) : ""}
          ${s === 5 && !b ? btn("a5", ["t көрсеткішін жазу (тепе-теңдік орнағанда)", "Записать t (при равновесии)", "Record t (at equilibrium)"], true) : ""}
          ${s === 6 && !b ? btn("a6", rows.length < 3 ? ["4. Тәжірибені қайталау", "4. Повторить опыт", "4. Repeat the experiment"] : ["Тағы бір тәжірибе", "Ещё один опыт", "One more trial"], rows.length < 3) : ""}
        </div>
        <dl class="readout"><dt>${L(["Термометр (бөлік құны 1 °C)", "Термометр (цена деления 1 °C)", "Thermometer (1 °C division)"])}</dt><dd id="zT">–</dd>
          <dt>t₁</dt><dd>${c.t1 != null ? f(c.t1, 1) + " °C" : "–"}</dd><dt>t₂</dt><dd>${c.t2 != null ? f(c.t2, 1) + " °C" : "–"}</dd><dt>t</dt><dd>${c.t != null ? f(c.t, 1) + " °C" : "–"}</dd>
          <dt>${L(["Жазылған тәжірибелер", "Записано опытов", "Trials recorded"])}</dt><dd>${rows.length} / 3</dd></dl>`);
      const on = (id, fn) => { const e = $(id); if (e) e.addEventListener("click", fn); };
      on("a0", pourHot); on("a1", () => readT("t1")); on("a2", pourCold); on("a3", () => readT("t2")); on("a4", mix); on("a5", () => readT("t")); on("a6", newTrial);
      const m2 = $("zm2"); m2.addEventListener("input", e => { st.m2 = +e.target.value / 1000; e.target.previousElementSibling.textContent = e.target.value + " " + U("г"); });
      $("zsp").addEventListener("change", e => speed = +e.target.value);
      ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["термометр бірден көрсетпейді: көрсеткіш тұрақтанғанша күтіңіз. Ыстық су калориметр стақанын да жылытатынын байқаңыз.", "термометр показывает не сразу: дождитесь установления показаний. Заметьте, что горячая вода нагревает и стакан калориметра.", "the thermometer needs time: wait until the reading settles. Note that the hot water also warms the calorimeter cup."])}`);
    }
    ui(); show();
    let acc = 0;
    return {
      frame(dt) {
        const sdt = dt * speed; for (let i = 0; i < 4; i++) physics(sdt / 4); st.t += sdt;
        S.th.set(thermo.T); if (st.mw > 0) S.cal.inner.color(waterColor(st.Tw)); if (st.mb > 0) S.beaker.color(waterColor(st.Tb));
        S.kettle.steam.forEach(m => { m.userData.t = (m.userData.t + dt * 0.4) % 1; const u = m.userData.t; m.position.set(7 + u * 2, 8.6 + u * 6, Math.sin(u * 9 + m.id) * 0.6); m.scale.setScalar(0.6 + u * 2); });
        acc += sdt; if (acc > 1) { acc = 0; st.hist.push([st.t, thermo.T]); if (st.hist.length > 900) st.hist.shift(); }
        const e = $("zT"); if (e) e.textContent = f(thermo.read, 1) + " °C";
        const tm = Math.max(60, st.t);
        plot(ctx.gr, { series: [{ color: COL.hot, pts: st.hist, line: true, label: L(["термометр", "термометр", "thermometer"]) }, { color: COL.accent, pts: st.marks, dots: true, label: L(["жазылған мәндер", "записанные значения", "recorded values"]) }], xlab: U("t, с"), ylab: "T, °C", xmax: Math.ceil(tm / 60) * 60, ymax: 100 });
      },
      clear() { ctx.setRows("t0", []); show(); ui(); }
    };
  }
};

/* ======================================================================
   8-сынып, №2. Мұздың меншікті балқу жылуын анықтау
   ====================================================================== */
const LAMBDA = 334000;
const LAB8b = {
  id: "8-2", grade: 8, no: 2,
  title: ["Мұздың меншікті балқу жылуын анықтау", "Определение удельной теплоты плавления льда", "Specific latent heat of fusion of ice"],
  src: ["Оқулық: Б. Кронгардт, Ж. Насохова «Физика 8», «Мектеп», 2018, 221–222-беттер, 2-жұмыс (§11 «Меншікті балқу жылуы»). Зертханалық жинақ, 8-сынып, №2.", "Учебник: Б. Кронгардт, Ж. Насохова «Физика 8», «Мектеп», 2018, с. 221–222, работа 2 (§11). Сборник лабораторных работ, 8 класс, №2.", "Textbook: B. Krongart, Zh. Nasokhova, Physics 8, Mektep, 2018, pp. 221–222, work 2 (§11). Lab collection, grade 8, No. 2."],
  intro: ["Қатты заттың балқуы әрдайым энергияны жұту арқылы жүреді. Массасы m қатты заттың балқуы үшін қажетті жылу мөлшері Q = mλ формуласымен анықталады, мұндағы λ – меншікті балқу жылуы.", "Плавление всегда идёт с поглощением энергии. Теплота, нужная для плавления тела массой m: Q = mλ, где λ – удельная теплота плавления.", "Melting always absorbs energy. The heat needed to melt mass m is Q = mλ, where λ is the specific latent heat of fusion."],
  aim: ["Мұздың меншікті балқу жылуын анықтау.", "Определить удельную теплоту плавления льда.", "Determine the specific latent heat of fusion of ice."],
  equip: ["Калориметр, термометр, мензурка, ішінде еріп жатқан мұзы мен салқын суы бар стақан, сүзгіш қағаз, ыстық су құйылған шәйнек (бүкіл сыныпқа біреу).", "Калориметр, термометр, мензурка, стакан с тающим льдом и холодной водой, фильтровальная бумага, чайник с горячей водой (один на класс).", "Calorimeter, thermometer, measuring cylinder, a beaker of melting ice and cold water, filter paper, a kettle of hot water (one per class)."],
  theory: ["<p>Ыстық су t₁-ден қоспаның t₂ температурасына дейін суығанда Q₁ = c·m<sub>су</sub>(t₁ − t₂) жылу береді. Бұл жылу мұзды ерітуге және еріген суды 0 °C-тан t₂-ге дейін жылытуға жұмсалады: Q₂ = m<sub>мұз</sub>λ + c·m<sub>мұз</sub>(t₂ − 0 °C).</p><p class=\"zjf\">λ = [c m<sub>су</sub>(t₁ − t₂) − c m<sub>мұз</sub> t₂] / m<sub>мұз</sub> &nbsp; (1)</p><p class=\"small muted\">Кестелік мәні: λ = 3,3·10⁵ Дж/кг (3,4·10⁵ Дж/кг). Оқулықтың кестесінде қоспаның температурасы t₃ деп белгіленген.</p>",
    "<p>Горячая вода, остывая от t₁ до температуры смеси t₂, отдаёт Q₁ = c·m<sub>в</sub>(t₁ − t₂). Эта теплота идёт на плавление льда и нагревание талой воды от 0 °C до t₂: Q₂ = m<sub>л</sub>λ + c·m<sub>л</sub>(t₂ − 0 °C).</p><p class=\"zjf\">λ = [c m<sub>в</sub>(t₁ − t₂) − c m<sub>л</sub> t₂] / m<sub>л</sub> &nbsp; (1)</p><p class=\"small muted\">Табличное значение: λ = 3,3·10⁵ Дж/кг (3,4·10⁵ Дж/кг). В таблице учебника температура смеси обозначена t₃.</p>",
    "<p>Hot water cooling from t₁ to the mixture temperature t₂ gives Q₁ = c·m<sub>w</sub>(t₁ − t₂). This heat melts the ice and warms the meltwater from 0 °C to t₂: Q₂ = m<sub>ice</sub>λ + c·m<sub>ice</sub>(t₂ − 0 °C).</p><p class=\"zjf\">λ = [c m<sub>w</sub>(t₁ − t₂) − c m<sub>ice</sub> t₂] / m<sub>ice</sub> &nbsp; (1)</p><p class=\"small muted\">Table value: λ = 3.3·10⁵ J/kg (3.4·10⁵ J/kg). In the textbook table the mixture temperature is labelled t₃.</p>"],
  graph: ["Калориметрдегі судың температурасы және мұздың массасы", "Температура воды в калориметре и масса льда", "Water temperature in the calorimeter and ice mass"],
  concl: ["Жылу балансының теңдеуін пайдаланып, мұздың меншікті балқу жылуын анықтадық; алынған мән кестелік 3,3·10⁵ Дж/кг мәніне жақын. Айырмашылық калориметр стақанының жылу беруін ескермеуден, қоршаған ортаға жылу шығынынан, мұзға жабысқан судан және мензурканың бөлік құнынан (1 мл) туындайды.", "Используя уравнение теплового баланса, определили удельную теплоту плавления льда; значение близко к табличному 3,3·10⁵ Дж/кг. Различие вызвано неучтённой теплоёмкостью стакана калориметра, потерями теплоты, водой на поверхности льда и ценой деления мензурки (1 мл).", "Using the heat-balance equation we found λ for ice; it is close to the table value 3.3·10⁵ J/kg. The difference comes from ignoring the calorimeter cup, heat losses, water stuck to the ice and the 1 mL cylinder division."],
  questions: [
    [["Неліктен мұз кесегін калориметрге салмас бұрын сүзгіш қағазбен кептіреді?", "Зачем лёд перед опусканием в калориметр осушают фильтровальной бумагой?", "Why is the ice dried with filter paper first?"], ["Мұзға жабысқан су ерімейді, бірақ көлем бойынша мұздың массасына қосылып кетеді. Сонда m_мұз артық, ал λ кем шығады.", "Вода на льду не плавится, но по объёму засчитывается в массу льда. Тогда m_л завышена, а λ занижена.", "Water on the ice does not melt but is counted as ice by volume, so m_ice is too big and λ too small."]],
    [["Мұздың массасын көлем арқылы қалай табамыз?", "Как находят массу льда через объём?", "How is the ice mass found from volumes?"], ["Мұз толық ерігеннен кейін қоспаның көлемі V өлшенеді. V₂ = V − V₁ – еріген мұздан пайда болған судың көлемі, m₂ = ρ_су · V₂.", "После полного таяния измеряют объём смеси V. V₂ = V − V₁ – объём талой воды, m₂ = ρ_в · V₂.", "After melting, the mixture volume V is measured. V₂ = V − V₁ is the meltwater volume, m₂ = ρ_water · V₂."]],
    [["Калориметр стақанының жылу беруін ескерсек, λ қалай өзгереді?", "Как изменится λ, если учесть теплоту стакана калориметра?", "How does λ change if the calorimeter cup is included?"], ["Стақан да жылу береді, сондықтан Q₁ артады, ал λ үлкейеді. Ал жылу шығыны мен жабысқан су λ-ны кемітеді.", "Стакан тоже отдаёт теплоту, Q₁ растёт и λ увеличивается. Потери тепла и налипшая вода, наоборот, занижают λ.", "The cup also gives heat, so Q₁ and λ increase. Heat losses and stuck water lower λ."]]
  ],
  view: { box: [46, 22, 22], center: [-1, 7, 0], cam: [0.05, 0.4, 0.82] },
  mount(ctx) {
    const { K, $ } = ctx;
    const STEPS = [
      ["калориметрдің ішкі стақанына m₁ = 100 г ыстық су құйып, оны сыртқы ыдысқа салып, судың t₁ температурасын өлшеңдер;", "налейте во внутренний стакан калориметра m₁ = 100 г горячей воды, поставьте его во внешний сосуд и измерьте t₁;", "pour m₁ = 100 g of hot water into the inner cup, place it in the outer vessel and measure t₁;"],
      ["еріп жатқан мұзы мен салқын суы бар ыдыстан мұз кесегін алыңдар, оны сүзгіш қағазбен кептіріп, ыстық су құйылған калориметрге салыңдар;", "возьмите кусок льда из сосуда с тающим льдом, осушите его фильтровальной бумагой и опустите в калориметр;", "take a piece of ice from the vessel of melting ice, dry it with filter paper and put it into the calorimeter;"],
      ["суды термометрдің ұшымен мұқият араластырып, термометрдің көрсеткішін бақылаңдар. Калориметрдегі мұздың толық еріген кезіндегі температурасын t₂ анықтаңдар;", "аккуратно перемешивая воду термометром, следите за показаниями. Определите температуру t₂ в момент полного таяния льда;", "stir carefully with the thermometer and watch it. Find the temperature t₂ when the ice has fully melted;"],
      ["бастапқы судың көлемімен қоспаның көлемін ескере отырып, мұздың көлемін анықтаймыз: V = V₁ + V₂, V₂ = V − V₁;", "по начальному объёму воды и объёму смеси найдите объём льда: V = V₁ + V₂, V₂ = V − V₁;", "from the initial volume and the mixture volume find the ice volume: V = V₁ + V₂, V₂ = V − V₁;"],
      ["мұздың көлемін ескере отырып, массасын есептейік: m₂ = ρ<sub>су</sub> · V₂;", "по объёму вычислите массу льда: m₂ = ρ<sub>в</sub> · V₂;", "compute the ice mass: m₂ = ρ<sub>water</sub> · V₂;"],
      ["тәжірибенің нәтижелерін кестеге енгізіңдер;", "занесите результаты в таблицу;", "enter the results in the table;"],
      ["алынған өлшеу нәтижелерін (1) формулаға қойып, мұздың меншікті балқу жылуын анықтаңдар;", "подставив результаты в формулу (1), найдите удельную теплоту плавления льда;", "substitute into formula (1) to find λ;"],
      ["қорытынды жасаңдар.", "сделайте вывод.", "draw a conclusion."]
    ];
    const S = calScene(ctx, { kettle: true, beaker: false, mensur: true, iceBowl: true });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.82, roughness: 0.08 });
    const ice = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), iceMat); ice.visible = false; ctx.v3.root.add(ice);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), plainMat(0xfafafa, 0.95)); paper.rotation.x = -Math.PI / 2; paper.position.set(6.5, 0.02, 8); ctx.v3.root.add(paper);
    const st = { s: 0, Tk: rnd(66, 74), cupT: ROOM, cupC: 0.030 * 920, mw: 0, Tw: ROOM, mi: 0, mi0: 0, adh: 0, size: "mid", dry: true, t: 0, hist: [], mh: [], marks: [], cur: {}, busy: false };
    const thermo = new Thermo(ROOM, 3, 1); let speed = 5;
    S.th.g.position.set(-4, 0.45, 9); S.th.g.rotation.z = 1.5708;
    const side = Math.cbrt(1 / 0.917); // 1 г мұздың қыры, см
    function iceSize() { const a = Math.cbrt(st.mi * 1000) * side * 1.25 / Math.cbrt(1); ice.scale.set(a * 1.2, a * 0.8, a); }
    function moveTh(to) { const g = S.th.g, p0 = g.position.clone(), r0 = g.rotation.z, p1 = to === "cal" ? new THREE.Vector3(1.2, 1.2, 0.6) : new THREE.Vector3(-4, 0.45, 9), r1 = to === "cal" ? 0.14 : 1.5708;
      ctx.tw.run(0.8, u => { g.position.lerpVectors(p0, p1, u); g.position.y += Math.sin(u * Math.PI) * 10; g.rotation.z = r0 + (r1 - r0) * u; }); st.thIn = to === "cal"; }
    function physics(dt) {
      st.Tk -= (st.Tk - ROOM) * 0.0006 * dt;
      if (st.mw > 0) {
        const Cw = st.mw * c_w, P = 5 * (st.Tw - st.cupT), Pl = 0.12 * (st.Tw - ROOM);
        let Pi = 0;
        if (st.mi > 0 && st.inCal) { Pi = 2.4 * Math.pow(st.mi / 0.025, 2 / 3) * Math.max(0, st.Tw); const dm = Math.min(st.mi, Pi * dt / LAMBDA); st.mi -= dm; st.Tw = (st.mw * st.Tw) / (st.mw + dm); st.mw += dm; }
        st.Tw -= (P + Pl + Pi) * dt / Cw; st.cupT += P * dt / st.cupC;
      }
      thermo.step(st.thIn ? (st.mw > 0 ? st.Tw : st.cupT) : ROOM, dt);
    }
    async function pourHot() {
      st.busy = true; ui(); const m1 = 0.1 + 0.0005 * gauss();
      await pourFrom(ctx, S.kettle.g, { x: 0, y: S.cal.top - 1, z: 0 }, { onU: u => { S.cal.inner.volume(u * m1 * 1000); S.cal.inner.color(waterColor(st.Tk)); } });
      st.mw = m1; st.Tw = st.Tk; st.cur = { m1: 0.1, V1: 100 }; st.s = 1; st.busy = false; moveTh("cal"); st.hist = []; st.mh = []; st.marks = []; st.t = 0; ui();
    }
    function readT1() { st.cur.t1 = thermo.read; st.marks.push([st.t, thermo.T]); st.s = 2; ui(); }
    async function takeIce() {
      st.busy = true; ui();
      const base = { small: 0.016, mid: 0.024, big: 0.032 }[st.size]; st.mi = base * (1 + 0.08 * gauss()); st.mi0 = st.mi; st.adh = st.dry ? 0.0002 : 0.0018 + 0.0004 * Math.random();
      iceSize(); ice.visible = true; ice.position.set(13, 7, 1);
      const p1 = new THREE.Vector3(6.5, 0.8, 8);
      await ctx.tw.run(0.9, u => { ice.position.lerpVectors(new THREE.Vector3(13, 7, 1), p1, u); ice.position.y += Math.sin(u * Math.PI) * 6; });
      if (st.dry) await ctx.tw.run(0.8, u => { ice.rotation.y = u * Math.PI; });
      const p2 = new THREE.Vector3(0, S.cal.top - 1.5, 0);
      await ctx.tw.run(1.0, u => { ice.position.lerpVectors(p1, p2, u); ice.position.y += Math.sin(u * Math.PI) * 8; });
      st.inCal = true; st.mw += st.adh; st.Tw = (st.Tw * (st.mw - st.adh)) / st.mw; st.s = 3; st.busy = false; ui();
    }
    function readT2() {
      if (st.mi > 0.0002) ctx.msg(["Мұз әлі толық ерімеген! Нәтиже дұрыс болмайды.", "Лёд ещё не растаял полностью! Результат будет неверным.", "The ice has not fully melted yet – the result will be wrong."]);
      st.cur.t3 = thermo.read; st.marks.push([st.t, thermo.T]); st.s = 4; ui();
    }
    async function measureV() {
      st.busy = true; ui(); st.s = 4.5; moveTh("air");
      const Vtot = st.mw * 1000 + st.mi * 1000 / 0.917; const mg = S.mensur.g;
      const cal = S.cal.inner.g, p0 = cal.position.clone();
      await ctx.tw.run(0.9, u => { cal.position.set(p0.x + (2.4 - p0.x) * u, p0.y + 18 * u, p0.z + (-6 - p0.z) * u); cal.rotation.z = -1.3 * u; });
      const st2 = ctx.K.stream(0x8cc4ea); st2.show(12, 17.5, 1);
      await ctx.tw.run(1.4, u => { S.cal.inner.volume((1 - u) * Vtot); S.mensur.volume(u * Vtot); });
      st2.hide(); ctx.v3.root.remove(st2.m);
      await ctx.tw.run(0.9, u => { cal.position.set(2.4 + (p0.x - 2.4) * u, p0.y + 18 * (1 - u), -6 + (p0.z + 6) * u); cal.rotation.z = -1.3 * (1 - u); });
      cal.position.copy(p0); ice.visible = false; S.mensur.color(waterColor(st.Tw));
      st.cur.V = Math.round(Vtot + 0.3 * gauss()); st.s = 5; st.busy = false; ui();
    }
    function record() { const c = st.cur; c.V2 = c.V - c.V1; c.m2 = c.V2 * 1e-3; const rows = ctx.rows(); rows.push({ ...c }); ctx.persist(); st.s = 6; show(); ui(); }
    function newTrial() { st.mw = 0; st.mi = 0; st.inCal = false; st.cupT = ROOM; st.s = 0; st.cur = {}; st.Tk = Math.max(st.Tk, 66) + rnd(-1, 1); S.cal.inner.volume(0); S.mensur.volume(0); ice.visible = false; moveTh("air"); st.hist = []; st.mh = []; st.marks = []; st.t = 0; ui(); }
    function show() {
      const rows = ctx.rows();
      const H = [U("Ыстық судың массасы m₁, кг").replace("Ыстық судың массасы", L(["Ыстық судың массасы", "Масса горячей воды", "Hot water mass"])), U("Ыстық судың көлемі V₁, мл").replace("Ыстық судың көлемі", L(["Ыстық судың көлемі", "Объём горячей воды", "Hot water volume"])), U("Ыстық судың темп. t₁, °C").replace("Ыстық судың темп.", L(["Ыстық судың темп.", "Темп. горячей воды", "Hot water temp."])),
        U("Мұздың темп., °C").replace("Мұздың темп.", L(["Мұздың темп.", "Темп. льда", "Ice temp."])), U("Қоспаның темп. t₃, °C").replace("Қоспаның темп.", L(["Қоспаның темп.", "Темп. смеси", "Mixture temp."])), U("Қоспаның көлемі V, мл").replace("Қоспаның көлемі", L(["Қоспаның көлемі", "Объём смеси", "Mixture volume"])),
        U("Мұздың көлемі V₂, мл").replace("Мұздың көлемі", L(["Мұздың көлемі", "Объём льда", "Ice volume"])), U("Мұздың массасы m₂, кг").replace("Мұздың массасы", L(["Мұздың массасы", "Масса льда", "Ice mass"])), U("λ, Дж/кг")];
      const lam = r => (c_w * r.m1 * (r.t1 - r.t3) - c_w * r.m2 * r.t3) / r.m2;
      ctx.table(H, rows.map(r => [f(r.m1, 3), r.V1, f(r.t1, 1), "0", f(r.t3, 1), r.V, r.V2, f(r.m2, 3), r.m2 > 0 ? f(lam(r) / 1e5, 2) + "·10⁵" : "–"]));
      if (!rows.length) { ctx.calc(`<p class="muted">${L(["Әзірге өлшеу жоқ.", "Пока нет измерений.", "No measurements yet."])}</p>`); return; }
      const r = rows[rows.length - 1], l = lam(r), lk = ((c_w * r.m1 + 0.030 * 920) * (r.t1 - r.t3) - c_w * r.m2 * r.t3) / r.m2, avg = rows.filter(x => x.m2 > 0).reduce((a, x) => a + lam(x), 0) / rows.filter(x => x.m2 > 0).length;
      ctx.calc(`<p>V₂ = V − V₁ = ${r.V} − ${r.V1} = ${r.V2} ${U("мл")} = ${f(r.V2, 0)}·10⁻⁶ ${U("м³")}; &nbsp; m₂ = ρ V₂ = 1000 · ${f(r.V2, 0)}·10⁻⁶ = ${f(r.m2, 3)} ${U("кг")}</p>
        <p>λ = [c m₁(t₁ − t₃) − c m₂ t₃] / m₂ = [4200·${f(r.m1, 3)}·(${f(r.t1, 1)} − ${f(r.t3, 1)}) − 4200·${f(r.m2, 3)}·${f(r.t3, 1)}] / ${f(r.m2, 3)} = <b>${f(l / 1e5, 2)}·10⁵ ${U("Дж/кг")}</b></p>
        <p>${L(["Кестелік мәнмен салыстыру", "Сравнение с табличным", "Compared with the table value"])}: ε = |λ − 3,3·10⁵| / 3,3·10⁵ · 100 % = <b>${f(Math.abs(l - 3.3e5) / 3.3e5 * 100, 1)} %</b></p>
        ${rows.length > 1 ? `<p>λ<sub>${L(["орт", "ср", "avg"])}</sub> = ${f(avg / 1e5, 2)}·10⁵ ${U("Дж/кг")} (${rows.length} ${L(["тәжірибе", "опыта", "trials"])})</p>` : ""}
        <p class="small muted">${L(["Калориметр стақанының (алюминий, 30 г) жылуын ескерсек:", "С учётом стакана калориметра (алюминий, 30 г):", "Including the calorimeter cup (aluminium, 30 g):"])} λ ≈ ${f(lk / 1e5, 2)}·10⁵ ${U("Дж/кг")}</p>`);
    }
    function ui() {
      const s = st.s, b = st.busy;
      const step = [0, 0, 1, 2, 3, 5, 7][Math.floor(s)];
      ctx.steps(STEPS, step);
      ctx.ctrl(`<div><label class="label" for="zsz">${L(["Мұз кесегі", "Кусок льда", "Ice piece"])}</label><select id="zsz" ${s > 2 ? "disabled" : ""}><option value="small">${L(["кіші (~16 г)", "маленький (~16 г)", "small (~16 g)"])}</option><option value="mid" selected>${L(["орташа (~24 г)", "средний (~24 г)", "medium (~24 g)"])}</option><option value="big">${L(["үлкен (~32 г)", "большой (~32 г)", "large (~32 g)"])}</option></select></div>
        <label class="check"><input type="checkbox" id="zdry" ${st.dry ? "checked" : ""} ${s > 2 ? "disabled" : ""}> ${L(["Мұзды сүзгіш қағазбен кептіру", "Осушить лёд фильтровальной бумагой", "Dry the ice with filter paper"])}</label>
        ${speedSel("zsp", speed)}
        <div class="btns">
          ${s === 0 && !b ? btn("a0", ["1. Калориметрге 100 г ыстық су құю", "1. Налить 100 г горячей воды", "1. Pour 100 g of hot water"], true) : ""}
          ${s === 1 && !b ? btn("a1", ["t₁ көрсеткішін жазу", "Записать t₁", "Record t₁"], true) : ""}
          ${s === 2 && !b ? btn("a2", ["2. Мұз кесегін алып, калориметрге салу", "2. Взять лёд и опустить в калориметр", "2. Put a piece of ice in the calorimeter"], true) : ""}
          ${s === 3 && !b ? btn("a3", ["3. Мұз толық ерігенде t₂ жазу", "3. Записать t₂ при полном таянии", "3. Record t₂ when fully melted"], true) : ""}
          ${s === 4 && !b ? btn("a4", ["4. Қоспаны мензуркаға құйып, V өлшеу", "4. Перелить смесь в мензурку, измерить V", "4. Pour into the cylinder, measure V"], true) : ""}
          ${s === 5 && !b ? btn("a5", ["5–6. m₂ есептеп, кестеге жазу", "5–6. Вычислить m₂ и записать", "5–6. Compute m₂ and record"], true) : ""}
          ${s === 6 && !b ? btn("a6", ["Тәжірибені қайталау", "Повторить опыт", "Repeat"]) : ""}
        </div>
        <dl class="readout"><dt>${L(["Термометр (1 °C)", "Термометр (1 °C)", "Thermometer (1 °C)"])}</dt><dd id="zT">–</dd><dt>${L(["Калориметрдегі мұз", "Лёд в калориметре", "Ice in calorimeter"])}</dt><dd id="zI">–</dd>
          <dt>t₁</dt><dd>${st.cur.t1 != null ? f(st.cur.t1, 1) + " °C" : "–"}</dd><dt>${L(["t₂ (қоспа)", "t₂ (смесь)", "t₂ (mixture)"])}</dt><dd>${st.cur.t3 != null ? f(st.cur.t3, 1) + " °C" : "–"}</dd><dt>V</dt><dd>${st.cur.V != null ? st.cur.V + " " + U("мл") : "–"}</dd></dl>
        <p class="small muted" id="zjMsg" role="status"></p>`);
      const on = (id, fn) => { const e = $(id); if (e) e.addEventListener("click", fn); };
      on("a0", pourHot); on("a1", readT1); on("a2", takeIce); on("a3", readT2); on("a4", measureV); on("a5", record); on("a6", newTrial);
      $("zsz").value = st.size; $("zsz").addEventListener("change", e => st.size = e.target.value);
      $("zdry").addEventListener("change", e => st.dry = e.target.checked);
      $("zsp").addEventListener("change", e => speed = +e.target.value);
      ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["мұз еріген сайын термометр көрсеткіші төмендейді. Мұз толық ерігенде (ең төменгі температура) t₂ мәнін жазыңыз: кешіктірсеңіз, су ауадан жылу ала бастайды.", "по мере таяния льда показания термометра падают. Запишите t₂ в момент полного таяния (минимальная температура).", "as the ice melts the reading falls. Record t₂ when the ice has fully melted (the lowest temperature)."])}`);
    }
    ui(); show();
    let acc = 0;
    return {
      frame(dt) {
        const sdt = dt * speed; for (let i = 0; i < 6; i++) physics(sdt / 6); st.t += sdt;
        S.th.set(thermo.T); if (st.mw > 0 && st.s < 5) { S.cal.inner.volume(st.mw * 1000 + (st.inCal ? st.mi * 1000 : 0)); S.cal.inner.color(waterColor(st.Tw)); }
        if (st.inCal && ice.visible && st.s < 5) { if (st.mi > 1e-5) { iceSize(); ice.position.y = 0.6 + S.cal.inner.liq.scale.y * 0.9; ice.rotation.y += dt * 0.3; } else ice.visible = false; }
        S.kettle.steam.forEach(m => { m.userData.t = (m.userData.t + dt * 0.4) % 1; const u = m.userData.t; m.position.set(7 + u * 2, 8.6 + u * 6, Math.sin(u * 9 + m.id) * 0.6); m.scale.setScalar(0.6 + u * 2); });
        acc += sdt; if (acc > 1) { acc = 0; st.hist.push([st.t, thermo.T]); st.mh.push([st.t, st.inCal ? st.mi * 1000 * 2 : null]); if (st.hist.length > 900) { st.hist.shift(); st.mh.shift(); } }
        const e = $("zT"); if (e) e.textContent = f(thermo.read, 1) + " °C";
        const ei = $("zI"); if (ei) ei.textContent = st.inCal && st.s < 5 ? (st.mi > 0.0002 ? L(["ериді…", "тает…", "melting…"]) : L(["толық еріді", "растаял", "melted"])) : "–";
        const tm = Math.max(60, st.t);
        plot(ctx.gr, { series: [{ color: COL.hot, pts: st.hist, line: true, label: L(["T, °C (термометр)", "T, °C (термометр)", "T, °C (thermometer)"]) }, { color: COL.cold, pts: st.mh.filter(p => p[1] != null), line: true, dash: [5, 4], label: L(["мұздың массасы, г × 2", "масса льда, г × 2", "ice mass, g × 2"]) }, { color: COL.accent, pts: st.marks, dots: true }], xlab: U("t, с"), ylab: "T, °C", xmax: Math.ceil(tm / 60) * 60, ymax: 100 });
      },
      clear() { ctx.setRows("t0", []); show(); ui(); }
    };
  }
};

/* ======================================================================
   10-сынып, №4. Металдардың молярлық жылусыйымдылықтарын салыстыру
   ====================================================================== */
const METALS = {
  cu: { n: ["Мыс", "Медь", "Copper"], c: 385, M: 0.064, m: 0.100, col: 0xc27a45, h: 2.5, r: 1.2 },
  al: { n: ["Алюминий", "Алюминий", "Aluminium"], c: 900, M: 0.027, m: 0.100, col: 0xd3d7dc, h: 3.0, r: 2.0 },
  fe: { n: ["Темір", "Железо", "Iron"], c: 450, M: 0.056, m: 0.075, col: 0x6d7278, h: 2.1, r: 1.2 }
};
const LAB10a = {
  id: "10-4", grade: 10, no: 4,
  title: ["Металдардың молярлық жылусыйымдылықтарын салыстыру", "Сравнение молярных теплоёмкостей металлов", "Comparing the molar heat capacities of metals"],
  src: ["Зертханалық жинақ, 10-сынып, №4 жұмыс. Оқулық: Б. Кронгардт т.б. «Физика 10», 1-бөлім, «Мектеп», 2019, §35 «Жылу мөлшері. Ішкі энергияның өзгеру тәсілдері. Жылусыйымдылық».", "Сборник лабораторных работ, 10 класс, работа №4. Учебник: Б. Кронгардт и др. «Физика 10», ч. 1, «Мектеп», 2019, §35.", "Lab collection, grade 10, work No. 4. Textbook: B. Krongart et al., Physics 10, part 1, Mektep, 2019, §35."],
  aim: ["Металдардың жылусыйымдылықтарын салыстыру.", "Сравнить теплоёмкости металлов.", "Compare the heat capacities of metals."],
  equip: ["Калориметр, мензурка, суы бар ыдыс, электр плита, гірлері бар таразы, массалары 50–100 г болатын алюминий, мыс және темір денелер.", "Калориметр, мензурка, сосуд с водой, электроплитка, весы с гирями, алюминиевое, медное и железное тела массой 50–100 г.", "Calorimeter, measuring cylinder, a vessel of water, an electric hot plate, a balance, aluminium, copper and iron bodies of 50–100 g."],
  theory: ["<p>Жылусыйымдылықтың классикалық теориясы (Дюлонг – Пти заңы) бойынша қатты күйдегі барлық денелердің молярлық жылусыйымдылығы бірдей:</p><p class=\"zjf\">C = 3R ≈ 25 Дж/(моль·К) = 2,5·10⁴ Дж/(кмоль·К)</p><p>Мұны тексеру үшін массасы m дененің ΔT интервалында суығанда беретін ΔQ жылу мөлшерін анықтау жеткілікті:</p><p class=\"zjf\">ΔQ = (m<sub>к</sub>c<sub>к</sub> + m<sub>су</sub>c<sub>су</sub>)(Θ − t₁) &nbsp;(13.8)<br>C = ΔQ·M / (m·ΔT), &nbsp; ΔT = 100 °C − Θ</p><p class=\"small muted\">Калориметр алюминийден жасалған: c<sub>к</sub> = 920 Дж/(кг·К); c<sub>су</sub> = 4200 Дж/(кг·К).</p>",
    "<p>По классической теории теплоёмкости (закон Дюлонга – Пти) молярная теплоёмкость всех твёрдых тел одинакова:</p><p class=\"zjf\">C = 3R ≈ 25 Дж/(моль·К) = 2,5·10⁴ Дж/(кмоль·К)</p><p>Для проверки достаточно найти теплоту ΔQ, которую тело массой m отдаёт при остывании на ΔT:</p><p class=\"zjf\">ΔQ = (m<sub>к</sub>c<sub>к</sub> + m<sub>в</sub>c<sub>в</sub>)(Θ − t₁) &nbsp;(13.8)<br>C = ΔQ·M / (m·ΔT), &nbsp; ΔT = 100 °C − Θ</p><p class=\"small muted\">Калориметр алюминиевый: c<sub>к</sub> = 920 Дж/(кг·К); c<sub>в</sub> = 4200 Дж/(кг·К).</p>",
    "<p>By the classical theory of heat capacity (Dulong–Petit law) all solids have the same molar heat capacity:</p><p class=\"zjf\">C = 3R ≈ 25 J/(mol·K)</p><p>To test it, find the heat ΔQ given by a body of mass m when it cools by ΔT:</p><p class=\"zjf\">ΔQ = (m<sub>c</sub>c<sub>c</sub> + m<sub>w</sub>c<sub>w</sub>)(Θ − t₁) &nbsp;(13.8)<br>C = ΔQ·M / (m·ΔT), &nbsp; ΔT = 100 °C − Θ</p><p class=\"small muted\">The calorimeter is aluminium: c<sub>c</sub> = 920 J/(kg·K); c<sub>w</sub> = 4200 J/(kg·K).</p>"],
  graph: ["Молярлық жылусыйымдылық және 3R (Дюлонг – Пти)", "Молярная теплоёмкость и 3R (Дюлонг – Пти)", "Molar heat capacity and 3R (Dulong–Petit)"],
  concl: ["Мыс, темір және алюминийдің меншікті жылусыйымдылықтары бірнеше есе ерекшеленсе де, олардың молярлық жылусыйымдылықтары шамамен бірдей және 3R ≈ 25 Дж/(моль·К) мәніне жақын – Дюлонг – Пти заңы орындалады. Қателік термометрдің бөлік құнынан, дененің калориметрге тасымалдау кезінде суынуынан және жылу шығынынан туындайды.", "Удельные теплоёмкости меди, железа и алюминия различаются в разы, но молярные теплоёмкости почти одинаковы и близки к 3R ≈ 25 Дж/(моль·К) – закон Дюлонга – Пти выполняется. Погрешность связана с ценой деления термометра, остыванием тела при переносе и потерями теплоты.", "The specific heats of copper, iron and aluminium differ several times, but the molar heat capacities are nearly equal and close to 3R ≈ 25 J/(mol·K): the Dulong–Petit law holds. Errors come from the thermometer division, cooling during transfer and heat losses."],
  questions: [
    [["Неліктен денені калориметрге тез ауыстыру керек?", "Почему тело надо быстро переносить в калориметр?", "Why should the body be moved quickly?"], ["Ауада дене суиды, сонда оның температурасы 100 °C-тан кем болады, ал ΔT дұрыс есептелмейді.", "В воздухе тело остывает, его температура становится ниже 100 °C и ΔT вычисляется неверно.", "It cools in the air, so it is below 100 °C and ΔT is wrong."]],
    [["Қай металдың меншікті жылусыйымдылығы ең үлкен? Неліктен молярлықтары бірдей?", "У какого металла наибольшая удельная теплоёмкость? Почему молярные одинаковы?", "Which metal has the largest specific heat? Why are molar values equal?"], ["Алюминийдің (900 Дж/(кг·К)): оның молярлық массасы ең кіші, яғни 1 кг-да атомдар көп. Әр атомға бірдей энергия (3kT) келеді, сондықтан бір мольге шаққанда жылусыйымдылық бірдей.", "У алюминия (900 Дж/(кг·К)): его молярная масса наименьшая, в 1 кг больше атомов. На каждый атом приходится одинаковая энергия 3kT, поэтому на моль теплоёмкость одинакова.", "Aluminium (900 J/(kg·K)): it has the smallest molar mass, so 1 kg has more atoms. Each atom stores the same 3kT, so per mole the heat capacity is the same."]],
    [["Өлшеудің салыстырмалы қателігіне қай шама көбірек әсер етеді?", "Какая величина сильнее всего влияет на относительную погрешность?", "Which quantity affects the relative error most?"], ["Судың температурасының өзгерісі Θ − t₁ (бірнеше градус ғана), сондықтан термометрдің бөлік құнының әсері үлкен.", "Изменение температуры воды Θ − t₁ (всего несколько градусов), поэтому сильно влияет цена деления термометра.", "The water temperature change Θ − t₁ (only a few degrees), so the thermometer division matters most."]]
  ],
  view: { box: [50, 22, 26], center: [-1, 5, 2], cam: [0.05, 0.42, 0.85] },
  mount(ctx) {
    const { K, $, v3 } = ctx;
    const STEPS = [
      ["Таразының көмегімен калориметрдің m<sub>к</sub> және мыс, темір, алюминий денелердің массаларын өлшеңдер. Өлшеу нәтижелерін есеп беру кестесіне енгізіңдер.", "С помощью весов измерьте массу калориметра m<sub>к</sub> и массы медного, железного и алюминиевого тел. Занесите их в таблицу.", "Weigh the calorimeter m<sub>c</sub> and the copper, iron and aluminium bodies. Enter the values in the table."],
      ["Денені ыдыстағы қайнап жатқан суға батырыңдар.", "Опустите тело в кипящую воду.", "Put the body into the boiling water."],
      ["Калориметрге бөлме температурасындағы 100 см³ суды құйып, судың, калориметрдің t₁ температурасын өлшеңдер.", "Налейте в калориметр 100 см³ воды комнатной температуры и измерьте температуру t₁.", "Pour 100 cm³ of room-temperature water into the calorimeter and measure t₁."],
      ["Калориметрге 100 °С-қа дейін қыздырылған мыс денені салып, жылулық тепе-теңдік орнағаннан кейінгі Θ температураны өлшеңдер.", "Опустите в калориметр медное тело, нагретое до 100 °С, и измерьте температуру Θ после установления равновесия.", "Put the copper body heated to 100 °C into the calorimeter and measure Θ at equilibrium."],
      ["Калориметрдегі суды алмастырып, осы тәсілмен алюминий және темір денелермен тәжірибені қайталаңдар.", "Смените воду в калориметре и повторите опыт с алюминиевым и железным телами.", "Change the water and repeat with the aluminium and iron bodies."],
      ["Жылу балансының теңдеуін пайдаланып, үш дененің әрқайсысының су мен калориметрге берген ΔQ жылу мөлшерін есептеңдер: ΔQ = (m<sub>к</sub>c<sub>к</sub> + m<sub>су</sub>c<sub>су</sub>)(Θ − t₁).", "По уравнению теплового баланса вычислите теплоту ΔQ, отданную каждым телом: ΔQ = (m<sub>к</sub>c<sub>к</sub> + m<sub>в</sub>c<sub>в</sub>)(Θ − t₁).", "Compute the heat ΔQ given by each body: ΔQ = (m<sub>c</sub>c<sub>c</sub> + m<sub>w</sub>c<sub>w</sub>)(Θ − t₁)."],
      ["C = ΔQ·M / (m·ΔT) өрнегін пайдаланып, мыстың, темірдің және алюминийдің молярлық жылусыйымдылығын есептеңдер.", "По формуле C = ΔQ·M / (m·ΔT) вычислите молярные теплоёмкости меди, железа и алюминия.", "Compute the molar heat capacities C = ΔQ·M / (m·ΔT)."],
      ["Жүргізілген өлшеулердің қатесін бағалаңдар.", "Оцените погрешность измерений.", "Estimate the measurement error."]
    ];
    const S = calScene(ctx, { kettle: false, beaker: false });
    /* плита мен қайнап тұрған су */
    const plate = new THREE.Mesh(new THREE.BoxGeometry(11, 2, 11), plainMat(0x2b2f36, 0.5)); plate.position.set(-15, 1, 0); v3.root.add(plate);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.3, 8, 40), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3300, emissiveIntensity: 0.8 })); coil.rotation.x = Math.PI / 2; coil.position.set(-15, 2.05, 0); v3.root.add(coil);
    const pot = K.vessel(4.6, 9, { x: -15, y: 2.1, z: 0, mat: new THREE.MeshStandardMaterial({ color: 0xaeb4bb, metalness: 0.8, roughness: 0.3, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }) });
    pot.level(7); pot.color(waterColor(98));
    const bub = v3.particles(40, 0.25, "#ffffff", 8); const bubs = Array.from({ length: 40 }, () => ({ x: rnd(-3.8, 3.8), y: rnd(0, 7), z: rnd(-3.8, 3.8), v: rnd(3, 6) }));
    K.label(L(["қайнап жатқан су, 100 °C", "кипящая вода, 100 °C", "boiling water, 100 °C"]), COL.muted, 1.3, -15, 13.5, 0);
    const sc = K.scale({ x: 14, z: 3 }); sc.show("0,0 " + L(["г", "г", "g"]));
    K.label(L(["таразы", "весы", "balance"]), COL.muted, 1.3, 14, 6.5, 3);
    /* металл денелер */
    const home = { cu: [-6, 0, 9], al: [-2, 0, 9], fe: [2, 0, 9] };
    const B = {};
    for (const [k, m] of Object.entries(METALS)) {
      const g = new THREE.Group(); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(m.r, m.r, m.h, 32), metalMat(m.col, 0.35)); cyl.position.y = m.h / 2; g.add(cyl);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 16), metalMat(0x777777)); hook.position.y = m.h + 0.4; g.add(hook);
      g.position.set(...home[k]); v3.root.add(g);
      const lb = K.label(L(m.n), COL.ink, 1.1, home[k][0], m.h + 1.8, home[k][2]);
      B[k] = { g, T: ROOM, where: "home", lb };
    }
    const st = { s: 0, mk: null, masses: {}, cupT: ROOM, cupC: 0, mw: 0, Tw: ROOM, body: null, order: ["cu", "al", "fe"], t: 0, hist: [], marks: [], cur: {}, busy: false, div: 1 };
    const MK = 0.0412 + 0.002 * Math.random(); st.cupC = MK * 920;
    const thermo = new Thermo(ROOM, 3, 1); let speed = 5;
    S.th.g.position.set(-4, 0.45, 9); S.th.g.rotation.z = 1.5708; let thIn = false;
    function moveTh(to) { const g = S.th.g, p0 = g.position.clone(), r0 = g.rotation.z, p1 = to ? new THREE.Vector3(1.6, 1.2, -1.2) : new THREE.Vector3(-4, 0.45, 9), r1 = to ? 0.14 : 1.5708;
      ctx.tw.run(0.8, u => { g.position.lerpVectors(p0, p1, u); g.position.y += Math.sin(u * Math.PI) * 10; g.rotation.z = r0 + (r1 - r0) * u; }); thIn = to; }
    async function moveObj(g, to, up = 10, dur = 1.1) { const p0 = g.position.clone(), p1 = new THREE.Vector3(...to); await ctx.tw.run(dur, u => { g.position.lerpVectors(p0, p1, u); g.position.y += Math.sin(u * Math.PI) * up; }); }
    async function weigh() {
      st.busy = true; ui();
      const cal = S.cal.inner.g, cp = cal.position.clone();
      await moveObj(cal, [14, sc.top, 3]); st.mk = Math.round(MK * 1e4) / 1e4; sc.show(f(st.mk * 1000, 1) + " " + L(["г", "г", "g"])); await ctx.tw.run(1.2, () => { });
      await moveObj(cal, [cp.x, cp.y, cp.z]); sc.show("0,0 " + L(["г", "г", "g"]));
      for (const k of ["cu", "fe", "al"]) { const b = B[k]; b.lb.visible = false; await moveObj(b.g, [14, sc.top, 3]); const mm = METALS[k].m * (1 + 0.006 * gauss()); b.mass = mm; st.masses[k] = Math.round(mm * 1e4) / 1e4; sc.show(f(st.masses[k] * 1000, 1) + " " + L(["г", "г", "g"])); await ctx.tw.run(1.0, () => { }); await moveObj(b.g, home[k]); b.lb.visible = true; }
      sc.show("0,0 " + L(["г", "г", "g"])); st.s = 1; st.busy = false; ui(); show();
    }
    async function toBoil() {
      st.busy = true; ui();
      const spots = { cu: [-16.8, 2.3, -1.5], al: [-13.2, 2.3, -1.5], fe: [-15, 2.3, 1.8] };
      for (const k of ["cu", "al", "fe"]) { B[k].lb.visible = false; await moveObj(B[k].g, spots[k], 10, 0.8); B[k].where = "pot"; }
      st.s = 2; st.busy = false; ui();
    }
    async function pourWater() {
      st.busy = true; ui(); const T1 = ROOM - rnd(0.5, 1.5);
      S.cal.inner.color(waterColor(T1)); await ctx.tw.run(1.2, u => S.cal.inner.volume(u * 100));
      st.mw = 0.1 * (1 + 0.003 * gauss()); st.Tw = T1; st.cupT = ROOM; st.cur = {}; st.s = 3; st.busy = false; moveTh(true); st.hist = []; st.marks = []; st.t = 0; ui();
    }
    function readT1() { st.cur.t1 = roundTo(thermo.T, st.div / 2); st.marks.push([st.t, thermo.T]); st.s = 4; ui(); }
    async function drop() {
      const k2 = $("zb") ? $("zb").value : "cu";
      const b = B[k2]; if (b.where !== "pot") return; st.busy = true; ui();
      await moveObj(b.g, [0, S.cal.inner.g.position.y + 0.8, 0], 12, 1.4);
      b.T -= 0.6 + 0.3 * Math.random(); b.where = "cal"; st.body = k2; st.cur.k = k2; st.s = 5; st.busy = false; ui();
    }
    function readTh() { st.cur.th = roundTo(thermo.T, st.div / 2); st.marks.push([st.t, thermo.T]); st.cur.m = st.masses[st.cur.k]; st.cur.mk = st.mk; st.cur.mw = 0.1; st.cur.Tbody = B[st.cur.k].Tin;
      const rows = ctx.rows().filter(r => r.k !== st.cur.k); rows.push({ ...st.cur }); rows.sort((a, b) => ["cu", "fe", "al"].indexOf(a.k) - ["cu", "fe", "al"].indexOf(b.k)); ctx.setRows("t0", rows); st.s = 6; show(); ui(); }
    async function change() {
      st.busy = true; ui(); moveTh(false);
      const b = B[st.body]; await moveObj(b.g, home[st.body], 8); b.where = "used"; b.lb.visible = true; b.T = ROOM;
      await ctx.tw.run(0.8, u => S.cal.inner.volume((1 - u) * 100)); st.mw = 0; st.body = null; st.cupT = ROOM; st.s = 2; st.busy = false; ui();
    }
    function physics(dt) {
      for (const b of Object.values(B)) { if (b.where === "pot") { b.T += (100 - b.T) * (1 - Math.exp(-dt / 25)); b.Tin = b.T; } }
      if (st.mw > 0) {
        const Cw = st.mw * c_w, P = 5 * (st.Tw - st.cupT), Pl = 0.08 * (st.Tw - ROOM); let Pb = 0;
        if (st.body) { const b = B[st.body], Cb = b.mass * METALS[st.body].c; Pb = 4 * (b.T - st.Tw); b.T -= Pb * dt / Cb; }
        st.Tw += (Pb - P - Pl) * dt / Cw; st.cupT += P * dt / st.cupC;
      }
      thermo.step(thIn ? st.Tw : ROOM, dt);
    }
    function show() {
      const rows = ctx.rows("t0");
      const H = [["Зат", "Вещество", "Substance"], U("m, кг"), U("m_к, кг"), "t₁, °C", "Θ, °C", "ΔT = 100° − Θ", U("ΔQ, Дж"), U("M, кг/моль"), U("C = ΔQ·M/(m·ΔT), Дж/(моль·К)")];
      const calc = r => { const dQ = (r.mk * 920 + r.mw * c_w) * (r.th - r.t1), dT = 100 - r.th, C = dQ * METALS[r.k].M / (r.m * dT); return { dQ, dT, C }; };
      ctx.table(H, rows.map(r => { const c = calc(r); return [L(METALS[r.k].n), f(r.m, 4), f(r.mk, 4), f(r.t1, st.div < 1 ? 1 : 1), f(r.th, 1), f(c.dT, 1), f(c.dQ, 0), f(METALS[r.k].M, 3), f(c.C, 1)]; }));
      if (!st.mk && !rows.length) { ctx.calc(`<p class="muted">${L(["Алдымен денелерді таразыда өлшеңіз.", "Сначала взвесьте тела.", "Weigh the bodies first."])}</p>`); }
      else ctx.calc(`${st.mk ? `<p>${L(["Таразы көрсеткіштері", "Показания весов", "Balance readings"])}: m<sub>к</sub> = ${f(st.mk * 1000, 1)} ${U("г")}; ${Object.entries(st.masses).map(([k, v]) => `${L(METALS[k].n)} ${f(v * 1000, 1)} ${U("г")}`).join("; ")}</p>` : ""}
        ${rows.map(r => { const c = calc(r), e = Math.abs(c.C - 3 * 8.314) / (3 * 8.314) * 100, rel = st.div / 2 / (r.th - r.t1) * 2 + st.div / 2 / c.dT + 0.001 / r.m;
          return `<p><b>${L(METALS[r.k].n)}:</b> ΔQ = (${f(r.mk, 4)}·920 + ${f(r.mw, 3)}·4200)·(${f(r.th, 1)} − ${f(r.t1, 1)}) = ${f(c.dQ, 0)} ${U("Дж")}; C = ${f(c.dQ, 0)}·${f(METALS[r.k].M, 3)} / (${f(r.m, 4)}·${f(c.dT, 1)}) = <b>${f(c.C, 1)} ${U("Дж/(моль·К)")}</b>; ${L(["3R-ден ауытқу", "отклонение от 3R", "deviation from 3R"])} ${f(e, 0)} %; ${L(["өлшеудің салыстырмалы қателігі", "относительная погрешность", "relative error"])} ≈ ${f(rel * 100, 0)} %${r.Tbody != null && r.Tbody < 97 ? ` <span class="err">(${L(["дене 100 °C-қа дейін толық қызбаған", "тело не прогрелось до 100 °C", "body was not fully heated"])}: ${f(r.Tbody, 0)} °C)</span>` : ""}</p>`; }).join("")}
        <p class="small muted">c = C / M: ${L(["меншікті жылусыйымдылықтар әртүрлі (мыс 385, темір 450, алюминий 900 Дж/(кг·К)), ал молярлықтары бірдей.", "удельные теплоёмкости разные (медь 385, железо 450, алюминий 900 Дж/(кг·К)), а молярные одинаковы.", "specific heats differ (Cu 385, Fe 450, Al 900 J/(kg·K)) but molar ones are equal."])}</p>`);
      const items = ["cu", "fe", "al"].map(k => { const r = rows.find(x => x.k === k); return { label: L(METALS[k].n), v: r ? calc(r).C : 0, color: "#" + new THREE.Color(METALS[k].col).getHexString() }; });
      bars(ctx.gr, { items, ylab: U("C, Дж/(моль·К)"), ymax: 40, yd: 0, hlines: [{ y: 3 * 8.314, color: COL.hot, label: "3R = 24,9" }] });
    }
    function ui() {
      const s = st.s, b = st.busy, rows = ctx.rows("t0");
      const step = [0, 1, 2, 3, 3, 3, rows.length >= 3 ? 7 : 4][s];
      ctx.steps(STEPS, step);
      const avail = Object.keys(METALS).filter(k => B[k].where === "pot");
      ctx.ctrl(`<div><label class="label" for="zdv">${L(["Термометр", "Термометр", "Thermometer"])}</label><select id="zdv" ${s > 2 ? "disabled" : ""}><option value="1">${L(["зертханалық (бөлік құны 1 °C)", "лабораторный (цена деления 1 °C)", "lab (1 °C division)"])}</option><option value="0.1">${L(["сандық (0,1 °C)", "цифровой (0,1 °C)", "digital (0.1 °C)"])}</option></select></div>
        ${s === 4 ? `<div><label class="label" for="zb">${L(["Калориметрге салынатын дене", "Тело для калориметра", "Body to drop"])}</label><select id="zb">${avail.map(k => `<option value="${k}">${L(METALS[k].n)} · ${f(B[k].T, 0)} °C</option>`).join("")}</select></div>` : ""}
        ${speedSel("zsp", speed)}
        <div class="btns">
          ${s === 0 && !b ? btn("a0", ["1. Таразыда өлшеу", "1. Взвесить", "1. Weigh"], true) : ""}
          ${s === 1 && !b ? btn("a1", ["2. Денелерді қайнап жатқан суға батыру", "2. Опустить тела в кипяток", "2. Put bodies in boiling water"], true) : ""}
          ${s === 2 && !b ? btn("a2", ["3. Калориметрге 100 см³ су құю", "3. Налить 100 см³ воды", "3. Pour 100 cm³ of water"], true) : ""}
          ${s === 3 && !b ? btn("a3", ["t₁ жазу", "Записать t₁", "Record t₁"], true) : ""}
          ${s === 4 && !b && avail.length ? btn("a4", ["4. Қыздырылған денені калориметрге салу", "4. Опустить нагретое тело", "4. Drop the hot body in"], true) : ""}
          ${s === 5 && !b ? btn("a5", ["Θ жазу (тепе-теңдік)", "Записать Θ (равновесие)", "Record Θ (equilibrium)"], true) : ""}
          ${s === 6 && !b && rows.length < 3 ? btn("a6", ["5. Суды алмастырып, келесі дене", "5. Сменить воду, следующее тело", "5. Change water, next body"], true) : ""}
        </div>
        <dl class="readout"><dt>${L(["Термометр", "Термометр", "Thermometer"])}</dt><dd id="zT">–</dd>${Object.entries(METALS).map(([k, m]) => `<dt>${L(m.n)}</dt><dd id="zB${k}">–</dd>`).join("")}<dt>t₁ / Θ</dt><dd>${st.cur.t1 != null ? f(st.cur.t1, 1) : "–"} / ${st.cur.th != null ? f(st.cur.th, 1) : "–"} °C</dd></dl>
        <p class="small muted" id="zjMsg" role="status"></p>`);
      const on = (id, fn) => { const e = $(id); if (e) e.addEventListener("click", fn); };
      on("a0", weigh); on("a1", toBoil); on("a2", pourWater); on("a3", readT1); on("a4", drop); on("a5", readTh); on("a6", change);
      $("zdv").value = String(st.div); $("zdv").addEventListener("change", e => { st.div = +e.target.value; thermo.div = st.div; });
      $("zsp").addEventListener("change", e => speed = +e.target.value);
      ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["денелер қайнап жатқан суда кемінде 2–3 минут тұруы керек (уақытты жылдамдатуға болады). Сандық термометрмен нәтиже дәлірек шығатынын салыстырыңыз.", "тела должны пробыть в кипятке не менее 2–3 минут (время можно ускорить). Сравните точность с цифровым термометром.", "keep the bodies in boiling water for at least 2–3 minutes (you can speed time up). Compare the precision with the digital thermometer."])}`);
    }
    ui(); show();
    let acc = 0;
    return {
      frame(dt) {
        const sdt = dt * speed; for (let i = 0; i < 6; i++) physics(sdt / 6); st.t += sdt;
        S.th.set(thermo.T); if (st.mw > 0) S.cal.inner.color(waterColor(st.Tw));
        bubs.forEach((p, i) => { p.y += p.v * dt; if (p.y > 7) { p.y = 0; p.x = rnd(-3.8, 3.8); p.z = rnd(-3.8, 3.8); } bub.set(i, -15 + p.x, 2.1 + p.y, p.z); }); bub.done();
        acc += sdt; if (acc > 1 && thIn) { acc = 0; st.hist.push([st.t, thermo.T]); if (st.hist.length > 900) st.hist.shift(); }
        const e = $("zT"); if (e) e.textContent = thIn ? f(roundTo(thermo.T, st.div / 2), st.div < 1 ? 1 : 1) + " °C" : "–";
        for (const k of Object.keys(METALS)) { const d = $("zB" + k); if (d) d.textContent = (B[k].where === "pot" ? L(["қайнатуда", "в кипятке", "boiling"]) : B[k].where === "cal" ? L(["калориметрде", "в калориметре", "in calorimeter"]) : "") + " " + f(B[k].T, 0) + " °C"; }
      },
      clear() { ctx.setRows("t0", []); show(); ui(); }
    };
  }
};

/* ======================================================================
   10-сынып, №5. Судың беттік керілу коэффициентін өлшеу
   ====================================================================== */
const LIQ = {
  dist: { n: ["Тазартылған су", "Дистиллированная вода", "Distilled water"], s: 0.0728, rho: 1000, col: 0x8cc4ea },
  tap: { n: ["Құбыр суы", "Водопроводная вода", "Tap water"], s: 0.0700, rho: 1000, col: 0x9cc8e0 },
  soap: { n: ["Сабынды су", "Мыльная вода", "Soapy water"], s: 0.035, rho: 1000, col: 0xc9e3f2 },
  alc: { n: ["Спирт", "Спирт", "Ethanol"], s: 0.0223, rho: 790, col: 0xe8eef5 }
};
const LAB10b = {
  id: "10-5", grade: 10, no: 5,
  title: ["Судың беттік керілу коэффициентін тамшының үзілуі және сұйықтың капилляр бойымен көтерілуі әдістерімен өлшеу", "Измерение коэффициента поверхностного натяжения воды методами отрыва капель и подъёма в капилляре", "Measuring the surface tension of water by the drop and capillary-rise methods"],
  src: ["Зертханалық жинақ, 10-сынып, №5 жұмыс (13.4-сурет, (13.10), (13.11) формулалар). Оқулық: Б. Кронгардт т.б. «Физика 10», 1-бөлім, «Мектеп», 2019, §45 «Сұйықтың беттік керілуі», §46 «Жұғу және капиллярлық құбылыстар».", "Сборник лабораторных работ, 10 класс, работа №5. Учебник: Б. Кронгардт и др. «Физика 10», ч. 1, «Мектеп», 2019, §45, §46.", "Lab collection, grade 10, work No. 5. Textbook: B. Krongart et al., Physics 10, part 1, Mektep, 2019, §45, §46."],
  aim: ["Судың беттік керілу коэффициентін тамшының үзілуі әдісімен және сұйықтың капилляр бойымен көтерілуі әдісімен өлшеу, зерттеу.", "Измерить коэффициент поверхностного натяжения воды методом отрыва капель и методом подъёма жидкости в капилляре.", "Measure the surface tension of water by the drop method and the capillary-rise method."],
  equip: ["Зертханалық таразы, гірлер, штангенциркуль, өлшеуіш сына, ине, миллиметрлік бөліктері бар 30 см-лік сызғыш, конус тәріздес құты (колба), стақан, сабағы қысқа құйғы (воронка), шүмегі бар және ұшының диаметрі 3–4 мм шыны түтікті резеңке түтік, штатив, тазартылған су, капиллярлар.", "Лабораторные весы, разновес, штангенциркуль, мерный клин, игла, линейка 30 см, колба, стакан, воронка, резиновая трубка с краном и стеклянным наконечником (диаметр 3–4 мм), штатив, дистиллированная вода, капилляры.", "Lab balance, weights, vernier caliper, measuring wedge, needle, 30 cm ruler, flask, beaker, funnel, rubber tube with a tap and a glass tip (3–4 mm), stand, distilled water, capillaries."],
  theory: ["<p>Беттік керілу коэффициенті – беттік керілу күшінің шекара ұзындығына қатынасы: σ = F / ℓ.</p><p><b>1-әдіс.</b> Тамшы үзілер мезетте беттік керілу күші тамшының ауырлық күшіне тең: σπD = m₀g. n тамшының массасы M болса:</p><p class=\"zjf\">σ = M g / (π D n) &nbsp;(13.10)</p><p><b>2-әдіс.</b> Капиллярдағы сұйық бағанының ауырлық күшін беттік керілу күші ұстап тұрады (толық жұғу):</p><p class=\"zjf\">σ = ρ g h D / 4 &nbsp;(13.11)</p><p>Қателер: ε = ΔM/M + ΔD/D (1-әдіс), ε = Δh/h + ΔD/D (2-әдіс); Δσ = ε·σ. Кестелік мәні (20 °C): σ = 0,073 Н/м.</p>",
    "<p>Коэффициент поверхностного натяжения – отношение силы поверхностного натяжения к длине границы: σ = F / ℓ.</p><p><b>Метод 1.</b> В момент отрыва сила поверхностного натяжения равна силе тяжести капли: σπD = m₀g. Если масса n капель M:</p><p class=\"zjf\">σ = M g / (π D n) &nbsp;(13.10)</p><p><b>Метод 2.</b> Столб жидкости в капилляре удерживается силой поверхностного натяжения (полное смачивание):</p><p class=\"zjf\">σ = ρ g h D / 4 &nbsp;(13.11)</p><p>Погрешности: ε = ΔM/M + ΔD/D (метод 1), ε = Δh/h + ΔD/D (метод 2); Δσ = ε·σ. Табличное значение (20 °C): σ = 0,073 Н/м.</p>",
    "<p>Surface tension is the force per unit boundary length: σ = F / ℓ.</p><p><b>Method 1.</b> When a drop breaks off, the surface-tension force equals its weight: σπD = m₀g. If n drops have mass M:</p><p class=\"zjf\">σ = M g / (π D n) &nbsp;(13.10)</p><p><b>Method 2.</b> The liquid column in a capillary is held by surface tension (complete wetting):</p><p class=\"zjf\">σ = ρ g h D / 4 &nbsp;(13.11)</p><p>Errors: ε = ΔM/M + ΔD/D (method 1), ε = Δh/h + ΔD/D (method 2); Δσ = ε·σ. Table value (20 °C): σ = 0.073 N/m.</p>"],
  tasks: [["1-тапсырма. Тамшының үзілуі", "Задание 1. Отрыв капель", "Task 1. Drop method"], ["2-тапсырма. Капилляр", "Задание 2. Капилляр", "Task 2. Capillary"]],
  graph: ["Жиналған судың массасы, тамшылар саны бойынша", "Масса собранной воды в зависимости от числа капель", "Collected mass vs number of drops"],
  concl: ["Судың беттік керілу коэффициентін тамшының үзілуі және капилляр бойымен сұйықтың көтерілу әдістерімен өлшедік; екі әдіс те кестелік 0,073 Н/м мәніне жақын нәтиже береді. Капиллярлық көтерілу биіктігі диаметрге кері пропорционал (h ~ 1/D). Сұйыққа қоспа (сабын, спирт) қосылса, σ азаяды.", "Мы измерили коэффициент поверхностного натяжения воды методами отрыва капель и подъёма в капилляре; оба близки к табличному 0,073 Н/м. Высота подъёма обратно пропорциональна диаметру (h ~ 1/D). Примеси (мыло, спирт) уменьшают σ.", "We measured the surface tension of water by the drop and capillary methods; both are close to 0.073 N/m. The rise height is inversely proportional to the diameter (h ~ 1/D). Impurities (soap, alcohol) lower σ."],
  questions: [
    [["Тәжірибеде неліктен тазартылған су қолданылады?", "Почему в опыте используют дистиллированную воду?", "Why is distilled water used?"], ["Қоспалар (әсіресе сабын, май) беттік керілуді азайтады; таза су беттік керілу коэффициентінің нақты мәнін береді.", "Примеси (особенно мыло, жир) уменьшают поверхностное натяжение; чистая вода даёт точное значение.", "Impurities (soap, grease) lower the surface tension; pure water gives the true value."]],
    [["Қай әдіс беттік керілудің дәлірек мәнін береді?", "Какой метод даёт более точное значение?", "Which method is more precise?"], ["Жинақ бойынша – тамшының үзілу әдісі: көп тамшының массасы дәл өлшенеді. Капилляр әдісінде кішкентай D мен h-ты өлшеудің салыстырмалы қателігі үлкен.", "По сборнику – метод отрыва капель: масса многих капель измеряется точно. В методе капилляра велика относительная погрешность малых D и h.", "The drop method: the mass of many drops is measured precisely, while small D and h in the capillary method have large relative errors."]],
    [["Жұмыста өлшенген шамалардың қайсысы салыстырмалы қатеге көбірек әсер етеді?", "Какая величина больше всего влияет на относительную погрешность?", "Which measured quantity affects the relative error most?"], ["Ұштың немесе капиллярдың ішкі диаметрін өлшеу (D кіші, ал ΔD = 0,1 мм).", "Измерение внутреннего диаметра наконечника или капилляра (D мал, а ΔD = 0,1 мм).", "The inner diameter of the tip or capillary (D is small, ΔD = 0.1 mm)."]],
    [["Неліктен тамшылар минутына 30–40 тамшыдай болып ағуы керек?", "Почему капли должны падать с частотой 30–40 в минуту?", "Why should the rate be 30–40 drops per minute?"], ["Сонда ғана тамшы тек өз ауырлық күшінің әсерінен үзіледі. Жиі ақса, сұйық ағыны тамшыны «итеріп», оның массасы үлкейеді.", "Только тогда капля отрывается под действием силы тяжести. При частом падении поток «подталкивает» каплю и её масса растёт.", "Only then does a drop break off under its own weight. If faster, the flow pushes it and its mass grows."]]
  ],
  view: { box: [44, 44, 24], center: [2, 19, 0], cam: [0.15, 0.12, 1.4] },
  mount(ctx) {
    const { K, $, v3, tw } = ctx;
    const STEPS = [
      [["Дәптерге өлшеу нәтижелерін және есептеулерді жазатын кесте дайындаңдар (3-кесте).", "Подготовьте таблицу для результатов (таблица 3).", "Prepare a table for the results (table 3)."],
        ["13.4-сурет бойынша қондырғы жинаңдар.", "Соберите установку по рисунку 13.4.", "Assemble the setup (Fig. 13.4)."],
        ["Өлшеуіш сына мен штангенциркульдің көмегімен шыны ұшының ішкі диаметрін өлшеңдер.", "С помощью мерного клина и штангенциркуля измерьте внутренний диаметр наконечника.", "Measure the inner diameter of the glass tip with the wedge and caliper."],
        ["Бос стақанның массасын 0,01 г дейінгі дәлдікпен өлшеңдер.", "Измерьте массу пустого стакана с точностью до 0,01 г.", "Weigh the empty beaker to 0.01 g."],
        ["Кран жабылады да, құйғыға таза су құйылады. Түтіктің астына құты қойып, кранды жайлап ашып, судың жеке тамшы болып ағуы реттеледі, жиілігі минутына 30–40 тамшыдай болғаны дұрыс. Осы шарт орындалғанда ғана тамшының үзілуі ауырлық күшінің әрекетінен деп санауға болады.", "Закройте кран и налейте в воронку чистую воду. Подставив колбу, медленно откройте кран и добейтесь падения отдельных капель, 30–40 в минуту. Только тогда отрыв капли происходит под действием силы тяжести.", "Close the tap and fill the funnel. With a flask below, open the tap slowly to get separate drops, 30–40 per minute. Only then is the drop detached by gravity."],
        ["Түтіктің астына бос стақан қойып, 80–100 тамшыны санап, стақанға жинап алыңдар.", "Подставьте пустой стакан, отсчитайте и соберите 80–100 капель.", "Put the empty beaker under the tip and collect 80–100 drops, counting them."],
        ["Стақанды тағы да өлшеп, оған аққан тамшылардың массасын есептеңдер.", "Снова взвесьте стакан и найдите массу капель.", "Weigh the beaker again and find the mass of the drops."],
        ["(13.10) теңдеудің көмегімен судың беттік керілуін есептеңдер.", "По формуле (13.10) вычислите поверхностное натяжение.", "Compute σ with formula (13.10)."],
        ["Өлшеулердің абсолют және салыстырмалы қателерін есептеңдер.", "Вычислите абсолютную и относительную погрешности.", "Compute the absolute and relative errors."],
        ["Өлшеулер мен есептеулер нәтижесін 3-кестеге жазыңдар.", "Запишите результаты в таблицу 3.", "Record the results in table 3."]],
      [["Кесте дайындау.", "Подготовьте таблицу.", "Prepare a table."],
        ["Ине мен штангенциркульмен капиллярдың ішкі диаметрін өлшеңдер.", "Измерьте внутренний диаметр капилляра иглой и штангенциркулем.", "Measure the capillary's inner diameter with a needle and caliper."],
        ["Капиллярды суға батырып, оның бойымен көтерілген судың биіктігін өлшеңдер.", "Опустите капилляр в воду и измерьте высоту подъёма воды.", "Dip the capillary in water and measure the height of the rise."],
        ["(13.11) формуласымен судың беттік керілуін есептеңдер: σ = ρ g h D / 4.", "Вычислите σ по формуле (13.11): σ = ρ g h D / 4.", "Compute σ with (13.11): σ = ρ g h D / 4."],
        ["Өлшеуді бірнеше рет қайталап, σ<sub>орт</sub> орташа мәнін табыңдар.", "Повторите измерения несколько раз и найдите σ<sub>ср</sub>.", "Repeat several times and find the mean σ."],
        ["Өздерің алған мәнді оның кестелік мәнімен салыстырыңдар.", "Сравните полученное значение с табличным.", "Compare with the table value."]]
    ];
    K.table(44, 24, 0, 0);
    /* ---------- 1-тапсырма ---------- */
    const g1 = new THREE.Group(); v3.root.add(g1);
    const stand = K.stand({ x: -6, z: -3, h: 40 }); g1.add(stand.g);
    stand.clamp(34, 9); stand.clamp(19, 9);
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 0.6, 5, 32, 1, true), glassMat()); fun.position.set(-6, 35.5, -3); g1.add(fun);
    const funW = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 0.6, 4, 32), new THREE.MeshStandardMaterial({ color: 0x8cc4ea, transparent: true, opacity: 0.6 })); funW.position.set(-6, 35.2, -3); funW.visible = false; g1.add(funW);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 12, 16), plainMat(0x2a2a2a, 0.6)); tube.position.set(-6, 27, -3); g1.add(tube);
    const valve = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), metalMat(0x7d8894)); valve.position.set(-6, 22, -3); g1.add(valve);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.4, 10), plainMat(0xcc3333)); knob.rotation.z = Math.PI / 2; knob.position.set(-4.8, 22, -3); g1.add(knob);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.2, 4, 16, 1, true), glassMat()); tip.position.set(-6, 19.5, -3); g1.add(tip);
    const dropM = new THREE.MeshStandardMaterial({ color: 0x8cc4ea, transparent: true, opacity: 0.85, roughness: 0.05 });
    const drop = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), dropM); drop.position.set(-6, 17.3, -3); g1.add(drop);
    const falling = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), dropM); m.visible = false; g1.add(m); return { m, v: 0 }; });
    const sc1 = K.scale({ x: 10, z: 4 }); g1.add(sc1.g); sc1.show("0,00 " + L(["г", "г", "g"]));
    const bk = K.vessel(2.6, 6, { x: 10, y: sc1.top, z: 4 }); g1.add(bk.g);
    const flask = K.vessel(3, 8, { x: -6, y: 0, z: -3 }); g1.add(flask.g); flask.g.visible = false;
    /* ---------- 2-тапсырма ---------- */
    const g2 = new THREE.Group(); g2.visible = false; v3.root.add(g2);
    const dish = K.vessel(13, 4, { x: 0, z: 0 }); g2.add(dish.g); dish.level(2.5);
    const CAPS = [0.5, 0.8, 1.0, 1.5, 2.0];
    const caps = CAPS.map((D, i) => {
      const x = -10 + i * 5, vis = D / 10 * 4; // көрнекілік үшін диаметр 4 есе үлкейтілген
      const g = new THREE.Group(); g.position.set(x, 12, 0); g2.add(g);
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(vis / 2 + 0.12, vis / 2 + 0.12, 14, 16, 1, true), glassMat()); tb.position.y = 7; g.add(tb);
      const cg = new THREE.CylinderGeometry(vis / 2, vis / 2, 1, 12); cg.translate(0, 0.5, 0);
      const col = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x4f9fd8, transparent: true, opacity: 0.9 })); col.scale.y = 0.001; g.add(col);
      const lb = K.label(f(D, 1) + " " + U("мм"), COL.ink, 1.0, x, 17, 0); g2.add(lb);
      return { D, g, col, h: 0, lb };
    });
    const rul = K.ruler(14, { x: 0, y: 0, z: 1.6, w: 1.2, px: 160, unit: "см" }); g2.add(rul.g); rul.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
    g2.add(K.label(L(["диаметрлер көрнекілік үшін 4 есе үлкейтілген", "диаметры увеличены в 4 раза для наглядности", "diameters enlarged 4× for clarity"]), COL.muted, 1.1, 0, 19.5, 0));
    let dipped = false, capSel = 2;
    /* ---------- күй ---------- */
    let liq = "dist", tipD = 3.0, speed = 1;
    const st = { s: 2, D: null, m0: null, valve: 0, fill: false, collect: false, n: 0, coll: 0, mt: null, md: 0, grow: 0, f: 0, hist: [], cur: {}, D2: null, h2: null };
    const bm0 = rnd(46, 58) / 1000;
    const mDrop = () => { const l = LIQ[liq]; return l.s * Math.PI * tipD / 1000 / 9.81 * (1 + 0.006 * Math.max(0, st.f - 40)); };
    function setTask(t) {
      g1.visible = t === 0; g2.visible = t === 1;
      ctx.graphTag(t === 0 ? LAB10b.graph : ["Капиллярдағы көтерілу биіктігі h, 1/D бойынша (Жюрен заңы)", "Высота подъёма h в зависимости от 1/D (закон Жюрена)", "Rise height h vs 1/D (Jurin's law)"]);
      ui(); show();
    }
    function measD() { st.D = Math.round((tipD + 0.03 * gauss()) * 10) / 10; st.s = Math.max(st.s, 3); ui(); }
    async function weighEmpty() { st.m0 = Math.round(bm0 * 1e5) / 1e5; sc1.show(f(st.m0 * 1000, 2) + " " + L(["г", "г", "g"])); st.s = Math.max(st.s, 4); ui(); }
    function fill() { st.fill = true; funW.visible = true; flask.g.visible = true; st.s = Math.max(st.s, 4); ui(); }
    async function startCollect() {
      flask.g.visible = false; const p0 = bk.g.position.clone(); sc1.show("–");
      await tw.run(1, u => { bk.g.position.set(p0.x + (-6 - p0.x) * u, p0.y * (1 - u) + Math.sin(u * Math.PI) * 6, p0.z + (-3 - p0.z) * u); });
      st.collect = true; st.n = 0; st.coll = 0; st.hist = [[0, 0]]; st.s = 5; ui();
    }
    async function stopCollect() {
      st.collect = false; flask.g.visible = true; const p0 = bk.g.position.clone();
      await tw.run(1, u => { bk.g.position.set(p0.x + (10 - p0.x) * u, sc1.top * u + Math.sin(u * Math.PI) * 6, p0.z + (4 - p0.z) * u); });
      st.s = 6; ui();
    }
    function weighFull() { st.mt = Math.round((bm0 + st.coll) * 1e5) / 1e5; sc1.show(f(st.mt * 1000, 2) + " " + L(["г", "г", "g"])); st.s = 7; ui(); }
    function record1() {
      const M = st.mt - st.m0, D = st.D / 1000, sg = M * 9.81 / (Math.PI * D * st.n), e = 0.00002 / M + 0.1 / st.D;
      const rows = ctx.rows("t0"); rows.push({ D: st.D, n: st.n, M, s: sg, e, liq }); ctx.persist();
      bk.volume(0); st.coll = 0; st.n = 0; st.mt = null; sc1.show(f(st.m0 * 1000, 2) + " " + L(["г", "г", "g"])); st.s = 4; show(); ui();
    }
    async function dip() {
      dipped = !dipped; const L0 = LIQ[liq];
      caps.forEach(c => c.h = dipped ? 4 * L0.s / (L0.rho * 9.81 * c.D / 1000) * 100 : 0); // см
      await tw.run(0.8, u => caps.forEach(c => c.g.position.y = dipped ? 12 - 11 * u : 1 + 11 * u));
      ui();
    }
    function measD2() { st.D2 = Math.round((CAPS[capSel] + 0.03 * gauss()) * 10) / 10; ui(); }
    function measH() { if (!dipped) { ctx.msg(["Алдымен капиллярды суға батырыңыз.", "Сначала опустите капилляр в воду.", "Dip the capillary first."]); return; } st.h2 = Math.max(1, Math.round(caps[capSel].h * 10 + 0.3 * gauss())); ui(); }
    function record2() {
      if (st.D2 == null || st.h2 == null) { ctx.msg(["D және h өлшеңіз.", "Измерьте D и h.", "Measure D and h."]); return; }
      const L0 = LIQ[liq], sg = L0.rho * 9.81 * st.h2 / 1000 * st.D2 / 1000 / 4, e = 1 / st.h2 + 0.1 / st.D2;
      const rows = ctx.rows("t1"); rows.push({ rho: L0.rho, h: st.h2, D: st.D2, s: sg, e, liq }); ctx.persist(); st.D2 = null; st.h2 = null; show(); ui();
    }
    function show() {
      if (ctx.task === 0) {
        const rows = ctx.rows("t0");
        ctx.table([["Тәжірибе №", "Опыт №", "Trial No."], U("D, мм"), "n", U("M, г"), U("σ, Н/м"), U("Δσ, Н/м"), "ε = Δσ/σ"], rows.map((r, i) => [i + 1, f(r.D, 1), r.n, f(r.M * 1000, 2), f(r.s, 4), f(r.s * r.e, 4), f(r.e * 100, 1) + " %"]),
          rows.length > 1 ? [[L(["Орташа", "Среднее", "Mean"]), "", "", "", f(rows.reduce((a, r) => a + r.s, 0) / rows.length, 4), "", ""]] : null);
        const r = rows[rows.length - 1];
        ctx.calc(r ? `<p>σ = M g / (π D n) = ${f(r.M, 5)} · 9,81 / (3,14 · ${f(r.D / 1000, 4)} · ${r.n}) = <b>${f(r.s, 4)} ${U("Н/м")}</b></p>
          <p>ε = ΔM/M + ΔD/D = 0,02 ${U("г")} / ${f(r.M * 1000, 2)} ${U("г")} + 0,1 ${U("мм")} / ${f(r.D, 1)} ${U("мм")} = ${f(r.e * 100, 1)} %; Δσ = ε σ = ${f(r.s * r.e, 4)} ${U("Н/м")}</p>
          <p>σ = (${f(r.s, 3)} ± ${f(r.s * r.e, 3)}) ${U("Н/м")}; ${L(["кестелік мән", "табличное значение", "table value"])} ${L(LIQ[r.liq].n).toLowerCase()}: ${f(LIQ[r.liq].s, 3)} ${U("Н/м")}</p>` : `<p class="muted">${L(["Әзірге өлшеу жоқ.", "Пока нет измерений.", "No measurements yet."])}</p>`);
      } else {
        const rows = ctx.rows("t1");
        ctx.table(["№", U("ρ, кг/м³"), U("h, мм"), U("D, мм"), U("σ, Н/м"), U("Δσ, Н/м"), "ε = Δσ/σ"], rows.map((r, i) => [i + 1, r.rho, r.h, f(r.D, 1), f(r.s, 4), f(r.s * r.e, 4), f(r.e * 100, 1) + " %"]),
          rows.length > 1 ? [[L(["σ орт", "σ ср", "σ mean"]), "", "", "", f(rows.reduce((a, r) => a + r.s, 0) / rows.length, 4), "", ""]] : null);
        const r = rows[rows.length - 1];
        ctx.calc(r ? `<p>σ = ρ g h D / 4 = ${r.rho} · 9,81 · ${f(r.h / 1000, 3)} · ${f(r.D / 1000, 4)} / 4 = <b>${f(r.s, 4)} ${U("Н/м")}</b></p><p>ε = Δh/h + ΔD/D = 1/${r.h} + 0,1/${f(r.D, 1)} = ${f(r.e * 100, 1)} %</p>
          ${rows.length > 1 ? `<p>σ<sub>${L(["орт", "ср", "avg"])}</sub> = ${f(rows.reduce((a, x) => a + x.s, 0) / rows.length, 4)} ${U("Н/м")}; ${L(["кестелік мән", "табличное значение", "table value"])}: 0,073 ${U("Н/м")}</p>` : ""}` : `<p class="muted">${L(["Әзірге өлшеу жоқ.", "Пока нет измерений.", "No measurements yet."])}</p>`);
        const L0 = LIQ[liq], kk = 4 * L0.s / (L0.rho * 9.81) * 1e6; // h[мм] = kk / D[мм]
        plot(ctx.gr, { series: [{ color: COL.muted, pts: Array.from({ length: 21 }, (_, i) => [i * 0.1, kk * i * 0.1]), line: true, dash: [5, 4], width: 1.2, label: L(["теория: h = 4σ/(ρgD)", "теория: h = 4σ/(ρgD)", "theory: h = 4σ/(ρgD)"]) }, { color: COL.accent, pts: rows.map(r => [1 / r.D, r.h]), dots: true, label: L(["өлшеулер", "измерения", "measurements"]) }], xlab: U("1/D, 1/мм"), ylab: U("h, мм"), xmax: 2, ymax: 80, xd: 1 });
      }
    }
    function ui() {
      if (ctx.task === 0) {
        const s = st.s;
        ctx.steps(STEPS[0], s);
        ctx.ctrl(`<div><label class="label" for="zl">${L(["Сұйық", "Жидкость", "Liquid"])}</label><select id="zl" ${st.collect ? "disabled" : ""}>${Object.entries(LIQ).map(([k, v]) => `<option value="${k}"${k === liq ? " selected" : ""}>${L(v.n)}</option>`).join("")}</select></div>
          <div><label class="label" for="ztp">${L(["Шыны ұшы", "Стеклянный наконечник", "Glass tip"])}</label><select id="ztp" ${st.collect ? "disabled" : ""}>${[2, 3, 4].map(v => `<option value="${v}"${v === tipD ? " selected" : ""}>≈ ${v} ${U("мм")}</option>`).join("")}</select></div>
          <div class="ctrl"><label for="zv">${L(["Кран (ашылуы)", "Кран (открытие)", "Tap opening"])}</label><output id="zvo">${st.valve} %</output><input id="zv" type="range" min="0" max="100" value="${st.valve}" ${st.fill ? "" : "disabled"}></div>
          ${speedSel("zsp", speed)}
          <div class="btns">
            ${btn("b3", ["3. Ұштың D диаметрін өлшеу", "3. Измерить D", "3. Measure D"], s === 2)}
            ${btn("b4", ["4. Бос стақанды өлшеу", "4. Взвесить пустой стакан", "4. Weigh the empty beaker"], s === 3)}
            ${!st.fill ? btn("b5", ["5. Құйғыға су құю", "5. Налить воду в воронку", "5. Fill the funnel"], s === 4) : ""}
            ${!st.collect && st.m0 != null && st.fill && st.mt == null && s <= 5 ? btn("b6", ["6. Стақанды түтік астына қою", "6. Подставить стакан", "6. Put the beaker under"], s === 4) : ""}
            ${st.collect ? btn("b6s", ["Тамшы жинауды тоқтату", "Остановить сбор капель", "Stop collecting"], st.n >= 80) : ""}
            ${s === 6 ? btn("b7", ["7. Стақанды қайта өлшеу", "7. Снова взвесить стакан", "7. Weigh again"], true) : ""}
            ${s === 7 ? btn("b8", ["8–10. Есептеп, кестеге жазу", "8–10. Вычислить и записать", "8–10. Compute and record"], true) : ""}
          </div>
          <dl class="readout"><dt>D</dt><dd>${st.D != null ? f(st.D, 1) + " " + U("мм") : "–"}</dd><dt>${L(["Бос стақан", "Пустой стакан", "Empty beaker"])}</dt><dd>${st.m0 != null ? f(st.m0 * 1000, 2) + " " + U("г") : "–"}</dd>
            <dt>${L(["Тамшы жиілігі", "Частота капель", "Drop rate"])}</dt><dd id="zf">–</dd><dt>${L(["Саналған тамшылар, n", "Отсчитано капель, n", "Drops counted, n"])}</dt><dd id="zn">${st.n}</dd><dt>${L(["Стақан + су", "Стакан + вода", "Beaker + water"])}</dt><dd>${st.mt != null ? f(st.mt * 1000, 2) + " " + U("г") : "–"}</dd></dl>
          <p class="small muted" id="zjMsg" role="status"></p>`);
        const on = (id, fn) => { const e = $(id); if (e) e.addEventListener("click", fn); };
        on("b3", measD); on("b4", weighEmpty); on("b5", fill); on("b6", startCollect); on("b6s", stopCollect); on("b7", weighFull); on("b8", record1);
        $("zl").addEventListener("change", e => { liq = e.target.value; dropM.color.setHex(LIQ[liq].col); });
        $("ztp").addEventListener("change", e => { tipD = +e.target.value; st.D = null; st.s = 2; ui(); });
        $("zv").addEventListener("input", e => { st.valve = +e.target.value; $("zvo").textContent = st.valve + " %"; knob.rotation.x = st.valve / 100 * Math.PI / 2; });
        $("zsp").addEventListener("change", e => speed = +e.target.value);
        ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["кранды жайлап ашып, жиілікті минутына 30–40 тамшыға келтіріңіз. Жиілік тым үлкен болса, тамшылар ауыр шығып, σ артық болады. 80–100 тамшы жинау үшін уақытты жылдамдатуға болады.", "медленно открывайте кран до 30–40 капель в минуту. При большой частоте капли тяжелее и σ завышено. Для сбора 80–100 капель можно ускорить время.", "open the tap slowly to 30–40 drops per minute. Faster flow makes heavier drops and σ too large. Speed up time to collect 80–100 drops."])}`);
      } else {
        const rows = ctx.rows("t1");
        ctx.steps(STEPS[1], st.h2 != null ? 3 : st.D2 != null ? 2 : rows.length >= 3 ? 5 : rows.length ? 4 : 1);
        ctx.ctrl(`<div><label class="label" for="zl2">${L(["Сұйық", "Жидкость", "Liquid"])}</label><select id="zl2" ${dipped ? "disabled" : ""}>${Object.entries(LIQ).map(([k, v]) => `<option value="${k}"${k === liq ? " selected" : ""}>${L(v.n)}</option>`).join("")}</select></div>
          <div><label class="label" for="zc">${L(["Өлшенетін капилляр", "Измеряемый капилляр", "Capillary to measure"])}</label><select id="zc">${CAPS.map((d, i) => `<option value="${i}"${i === capSel ? " selected" : ""}>${L(["капилляр", "капилляр", "capillary"])} ${i + 1}</option>`).join("")}</select></div>
          <div class="btns">${btn("c2", ["2. D өлшеу (ине + штангенциркуль)", "2. Измерить D", "2. Measure D"], st.D2 == null)}${btn("c3", dipped ? ["Капиллярларды көтеру", "Поднять капилляры", "Lift capillaries"] : ["3. Капиллярларды суға батыру", "3. Опустить капилляры в воду", "3. Dip the capillaries"], !dipped)}${btn("c4", ["h өлшеу (сызғыш)", "Измерить h", "Measure h"], dipped && st.h2 == null)}${btn("c5", ["4. σ есептеп, кестеге жазу", "4. Вычислить σ и записать", "4. Compute σ and record"], st.h2 != null && st.D2 != null)}</div>
          <dl class="readout"><dt>D</dt><dd>${st.D2 != null ? f(st.D2, 1) + " " + U("мм") : "–"}</dd><dt>h</dt><dd>${st.h2 != null ? st.h2 + " " + U("мм") : "–"}</dd></dl>
          <p class="small muted" id="zjMsg" role="status"></p>`);
        const on = (id, fn) => { const e = $(id); if (e) e.addEventListener("click", fn); };
        on("c2", measD2); on("c3", dip); on("c4", measH); on("c5", record2);
        $("zl2").addEventListener("change", e => { liq = e.target.value; dish.color(LIQ[liq].col); caps.forEach(c => c.col.material.color.setHex(liq === "dist" || liq === "tap" ? 0x4f9fd8 : LIQ[liq].col)); });
        $("zc").addEventListener("change", e => { capSel = +e.target.value; st.D2 = null; st.h2 = null; placeRuler(); ui(); });
        ctx.inst(`<b>${L(["Нұсқау:", "Подсказка:", "Hint:"])}</b> ${L(["барлық капиллярды бірге батырып, жіңішкесінде су жоғары көтерілетінін байқаңыз. Сызғыш таңдалған капиллярдың жанына қойылады; h – ыдыстағы су деңгейінен бағана биіктігі.", "опустите все капилляры и заметьте, что в тонком вода поднимается выше. Линейка ставится у выбранного капилляра; h отсчитывают от уровня воды в сосуде.", "dip all capillaries and see that water rises higher in the thinner ones. The ruler stands next to the chosen capillary; h is measured from the water level in the dish."])}`);
      }
    }
    function placeRuler() { rul.g.position.set(-10 + capSel * 5 + 1.4, 2.5, 0.6); }
    placeRuler(); dropM.color.setHex(LIQ[liq].col);
    setTask(0);
    let tSim = 0;
    return {
      setTask,
      frame(dt) {
        const sdt = dt * speed; tSim += sdt;
        /* тамшы */
        st.f = st.fill ? st.valve * 1.1 : 0; // тамшы/мин
        const md = mDrop(); st.md = md;
        if (st.f > 0) {
          st.grow += st.f / 60 * sdt;
          while (st.grow >= 1) { st.grow -= 1; const fl = falling.find(x => !x.m.visible); if (fl) { fl.m.visible = true; fl.m.position.set(-6, 17.3, -3); fl.m.scale.setScalar(Math.cbrt(md * 1e6 / 1000 * 3 / (4 * Math.PI)) * 2.5); fl.v = 0; }
            if (st.collect) { st.n++; st.coll += md * (1 + 0.01 * gauss()); st.hist.push([st.n, st.coll * 1000]); bk.volume(st.coll * 1000 * 2.5); } }
        }
        const r = Math.cbrt(md * 1e6 / 1000 * 3 / (4 * Math.PI)) * 2.5 * Math.cbrt(Math.max(0.05, st.grow));
        drop.visible = st.f > 0; drop.scale.set(r, r * (1 + 0.3 * st.grow), r); drop.position.y = 17.4 - r * (1 + 0.3 * st.grow);
        const floor = st.collect ? 0.5 + bk.liq.scale.y : 1;
        falling.forEach(x => { if (!x.m.visible) return; x.v += 300 * dt; x.m.position.y -= x.v * dt; if (x.m.position.y < floor) x.m.visible = false; });
        if (st.fill) funW.scale.y = 1;
        const zf = $("zf"); if (zf) zf.textContent = st.f > 0 ? (st.f > 100 ? L(["үздіксіз ағын!", "сплошная струя!", "continuous jet!"]) : "≈ " + Math.round(st.f) + " " + L(["тамшы/мин", "кап/мин", "drops/min"])) : "–";
        const zn = $("zn"); if (zn) zn.textContent = st.n;
        if (st.collect && st.n >= 80 && !st._hint) { st._hint = true; ui(); }
        if (!st.collect) st._hint = false;
        /* капилляр */
        caps.forEach(c => { const tgt = dipped ? c.h + 1.5 : 0.001; c.col.scale.y += (tgt - c.col.scale.y) * Math.min(1, dt * 2); c.col.position.y = dipped ? 0 : 0; });
        if (ctx.task === 0) plot(ctx.gr, { series: [{ color: COL.accent, pts: st.hist, line: true, label: L(["стақандағы су массасы", "масса воды в стакане", "water in beaker"]) }], xlab: "n", ylab: U("M, г"), xmax: 120, ymax: 12 });
      },
      clear() { ctx.setRows("t" + ctx.task, []); show(); ui(); }
    };
  }
};

export const LABS = [LAB7, LAB8a, LAB8b, LAB10a, LAB10b];
