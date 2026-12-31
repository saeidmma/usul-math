{
/* ---------- الحالة والتخزين ---------- */
const KEY = "usul-math-app-v1";
let S = { xp: 0, sound: true, L: {}, stopsOK: 0, speedBest: 0, memBest: 0, chBest: 0, perfect: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const LS = n => (S.L[n] ||= { video: false, stops: {}, ex: {}, quiz: 0, stars: 0, speed: 0, mem: 0, played: false });

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M = s => esc(s).replace(/\$([^$]+)\$/g, '<span class="m" dir="ltr">$1</span>');
const fmt = v => { const r = Math.round(v * 100) / 100; return String(r); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toSec = t => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
const LESSON = n => LESSONS.find(l => l.n === n);
const STAR = k => `<span class="stars">${[1, 2, 3].map(i => `<span class="${i <= k ? "on" : ""}">★</span>`).join("")}</span>`;

/* ---------- الصوت والمؤثرات ---------- */
let AC;
function beep(ok) {
  if (!S.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [660, 880] : [220, 180];
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = ok ? "triangle" : "sawtooth"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, AC.currentTime + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.12, AC.currentTime + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + i * 0.09 + 0.18);
      o.connect(g).connect(AC.destination); o.start(AC.currentTime + i * 0.09); o.stop(AC.currentTime + i * 0.09 + 0.2);
    });
  } catch (e) {}
}
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#fx"), x = c.getContext("2d"); c.hidden = false;
  c.width = innerWidth; c.height = innerHeight;
  const cols = ["#ff4f00", "#111111", "#ffb38f", "#9aa0a6"];
  const P = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.4, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * 4)], a: Math.random() * 6 }));
  let f = 0;
  (function tick() {
    x.clearRect(0, 0, c.width, c.height);
    P.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += 0.1; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else { x.clearRect(0, 0, c.width, c.height); c.hidden = true; }
  })();
}
let toastT;
function toast(msg) {
  document.querySelector(".toast")?.remove();
  const d = document.createElement("div"); d.className = "toast"; d.innerHTML = M(msg);
  document.body.append(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 2600);
}

/* ---------- النقاط والمستوى والأوسمة ---------- */
const level = () => Math.floor(S.xp / 250) + 1;
function addXP(n) {
  const before = level(); S.xp += n; save(); hud();
  if (level() > before) { toast(`أَحْسَنْتَ! وَصَلْتَ إِلَى المُسْتَوَى ${level()}`); confetti(); }
  checkBadges();
}
function hud() {
  $("#xp").innerHTML = `<b>${S.xp}</b> نُقْطَةً`;
  $("#lvl").innerHTML = `المُسْتَوَى <b>${level()}</b>`;
}
const unitDone = u => u.lessons.every(n => (S.L[n]?.stars || 0) >= 2);
const lessonDone = n => { const l = S.L[n]; return !!l && l.video && l.stars >= 1; };
const BADGES = [
  { id: "start", t: "البِدَايَةُ", d: "شَاهِدْ أَوَّلَ فِيدْيُو كَامِلًا", ok: () => Object.values(S.L).some(l => l.video) },
  { id: "think", t: "المُفَكِّرُ", d: "أَجِبْ $10$ أَسْئِلَةِ تَوَقُّفٍ صَحِيحَةً", ok: () => S.stopsOK >= 10 },
  { id: "perfect", t: "العَلَامَةُ الكَامِلَةُ", d: "اخْتِبَارٌ بِلَا خَطَإٍ", ok: () => S.perfect },
  { id: "fast", t: "سَرِيعُ البَدِيهَةِ", d: "$150$ نُقْطَةً فِي سِبَاقِ السِّتِّينَ", ok: () => S.speedBest >= 150 },
  { id: "mem", t: "ذَاكِرَةٌ حَدِيدِيَّةٌ", d: "أَنْهِ لُعْبَةَ الذَّاكِرَةِ فِي $10$ مُحَاوَلَاتٍ أَوْ أَقَلَّ", ok: () => S.memBest > 0 && S.memBest <= 10 },
  ...UNITS.map(u => ({ id: "u-" + u.id, t: "بَطَلُ " + u.name, d: "نَجْمَتَانِ أَوْ أَكْثَرُ فِي كُلِّ دُرُوسِ الوَحْدَةِ", ok: () => unitDone(u) })),
  { id: "all", t: "خَتَمْتُ المَنْهَجَ", d: "أَكْمِلِ الدُّرُوسَ الخَمْسَةَ عَشَرَ", ok: () => LESSONS.every(l => lessonDone(l.n)) }
];
function checkBadges() {
  S.badges ||= {};
  BADGES.forEach(b => { if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = 1; save(); toast("وِسَامٌ جَدِيدٌ: " + b.t); confetti(); } });
}
const medal = on => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h16l-4 14h-8z" fill="${on ? "#111" : "none"}" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="30" r="13" fill="${on ? "#ff4f00" : "none"}" stroke="${on ? "#ff4f00" : "currentColor"}" stroke-width="2"/><path d="M24 22l2.4 5 5.4.6-4 3.7 1.1 5.3L24 34l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" fill="${on ? "#fff" : "none"}" stroke="${on ? "none" : "currentColor"}"/></svg>`;

/* ---------- تقدّم الدرس ---------- */
function progress(n) {
  const l = S.L[n]; if (!l) return 0;
  const ex = Object.keys(l.ex).length / 3;
  return Math.round(((l.video ? 1 : 0) + ex + (l.played ? 1 : 0) + l.stars / 3) / 4 * 100);
}

/* ---------- الصفحة الرئيسية ---------- */
const ART = `<svg class="art" viewBox="0 0 520 360" role="img" aria-label="منحنى عليه قاطع يدور حتى يصير مماسًا">
  <rect x="0" y="0" width="520" height="360" rx="24" fill="var(--bg)"/>
  <g stroke="var(--line)" stroke-width="1">${Array.from({ length: 12 }, (_, i) => `<line x1="${40 + i * 40}" y1="20" x2="${40 + i * 40}" y2="330"/>`).join("")}${Array.from({ length: 8 }, (_, i) => `<line x1="20" y1="${30 + i * 40}" x2="500" y2="${30 + i * 40}"/>`).join("")}</g>
  <line x1="40" y1="310" x2="500" y2="310" stroke="var(--ink)" stroke-width="2"/><line x1="60" y1="330" x2="60" y2="20" stroke="var(--ink)" stroke-width="2"/>
  <path d="M60 310 Q 260 300 470 40" fill="none" stroke="var(--ink)" stroke-width="4"/>
  <line x1="120" y1="380" x2="470" y2="10" stroke="var(--acc)" stroke-width="2" opacity=".35"/>
  <line x1="150" y1="370" x2="470" y2="30" stroke="var(--acc)" stroke-width="2" opacity=".6"/>
  <line id="tan" x1="170" y1="360" x2="480" y2="60" stroke="var(--acc)" stroke-width="4"><animate attributeName="x2" values="470;480;470" dur="4s" repeatCount="indefinite"/></line>
  <circle cx="300" cy="219" r="9" fill="var(--ink)"/><circle cx="400" cy="128" r="9" fill="var(--acc)"/>
  <text x="312" y="246" font-family="IBM Plex Sans Arabic" font-size="22" font-weight="600" fill="var(--ink)">P</text>
  <text x="412" y="152" font-family="IBM Plex Sans Arabic" font-size="22" font-weight="600" fill="var(--acc)">Q</text>
  <text x="440" y="300" font-family="IBM Plex Sans Arabic" font-size="20" fill="var(--mute)">t</text>
  <text x="72" y="44" font-family="IBM Plex Sans Arabic" font-size="20" fill="var(--mute)">f(t)</text>
</svg>`;

function home() {
  const done = LESSONS.filter(l => lessonDone(l.n)).length;
  const stars = LESSONS.reduce((a, l) => a + (S.L[l.n]?.stars || 0), 0);
  const next = LESSONS.find(l => !lessonDone(l.n)) || LESSONS[0];
  const pct = Math.round(LESSONS.reduce((a, l) => a + progress(l.n), 0) / LESSONS.length);
  $("#view").innerHTML = `
  <section class="hero"><div class="wrap">
    <div>
      <h1>كُلُّ قَانُونٍ بَدَأَ بِمُشْكِلَةٍ حَقِيقِيَّةٍ</h1>
      <p>خَمْسَةَ عَشَرَ دَرْسًا لِلصَّفِّ الثَّالِثِ الثَّانَوِيِّ. شَاهِدِ الفِيدْيُو وَأَجِبْ عَنْ أَسْئِلَتِهِ، ثُمَّ تَدَرَّبْ وَالْعَبْ وَاخْتَبِرْ نَفْسَكَ، وَاجْمَعِ النُّجُومَ وَالأَوْسِمَةَ.</p>
      <div class="stats">
        <div class="stat"><div class="big">${done}<small style="font-size:20px;color:var(--mute)"> / 15</small></div><span>دَرْسًا مُكْتَمِلًا</span></div>
        <div class="stat"><div class="big">${stars}<small style="font-size:20px;color:var(--mute)"> / 45</small></div><span>نَجْمَةً</span></div>
        <div class="stat"><div class="big">${S.xp}</div><span>نُقْطَةً</span></div>
      </div>
      <div class="bar" aria-label="التقدم الكلي"><i style="width:${pct}%"></i></div>
      <p class="small" style="margin:6px 0 18px">التَّقَدُّمُ الكُلِّيُّ <span class="m">${pct}%</span></p>
      <div class="row"><a class="btn acc" href="#lesson-${next.n}">${done ? "أَكْمِلْ" : "ابْدَأْ"}: الدَّرْسُ ${next.n}</a><a class="btn ghost" href="#challenge">التَّحَدِّي الشَّامِلُ</a></div>
      <div id="installbar"></div>
    </div>
    <div>${ART}</div>
  </div></section>
  <div class="wrap">
    ${UNITS.map(u => `<section class="unit"><h2>${u.name} <small>${u.lessons.length} ${u.lessons.length > 2 ? "دُرُوسٍ" : u.lessons.length === 2 ? "دَرْسَانِ" : "دَرْسٌ"}</small></h2>
      <div class="grid">${u.lessons.map(n => { const l = LESSON(n), p = progress(n), st = S.L[n]?.stars || 0;
        return `<a class="card ${lessonDone(n) ? "done" : ""}" href="#lesson-${n}"><span class="num">${n}</span><h3>${M(l.title)}</h3><p>${M(l.hook)}</p>
        <div class="foot">${STAR(st)}<div class="bar" style="flex:1"><i style="width:${p}%"></i></div><span class="small m">${p}%</span></div></a>`; }).join("")}</div></section>`).join("")}
    <section class="cta"><div><h2>التَّحَدِّي الشَّامِلُ</h2><p>سِتُّونَ ثَانِيَةً مِنْ أَسْئِلَةٍ مُخْتَلِطَةٍ مِنْ كُلِّ الدُّرُوسِ. أَفْضَلُ نَتِيجَةٍ لَكَ: ${S.chBest}</p></div><a class="btn acc" href="#challenge">ابْدَأِ التَّحَدِّيَ</a></section>
    <section class="unit"><h2>الأَوْسِمَةُ <small>${Object.keys(S.badges || {}).length} مِنْ ${BADGES.length}</small></h2>
      <div class="badges">${BADGES.map(b => { const on = S.badges?.[b.id]; return `<div class="badge ${on ? "on" : ""}">${medal(on)}<b>${M(b.t)}</b>${M(b.d)}</div>`; }).join("")}</div></section>
  </div>
  <footer><div class="wrap"><p style="margin:0 0 6px">تَصْمِيمُ وَتَنْفِيذُ: سَعِيد مُحَمَّد مُصْطَفَى · <span class="m">EGYPTALUM</span> · <a href="#about">حَوْلَ البَرْنَامَجِ</a></p>يُحْفَظُ تَقَدُّمُكَ فِي هَذَا المُتَصَفِّحِ فَقَطْ. <button class="btn ghost" id="reset" style="min-height:36px;padding:2px 12px;margin-inline-start:8px">بَدْءٌ مِنْ جَدِيدٍ</button></div></footer>`;
  installBar();
  $("#reset").onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.sure) { const snd = S.sound, set = S.set; S = { xp: 0, sound: snd, set, L: {}, stopsOK: 0, speedBest: 0, memBest: 0, chBest: 0, perfect: false }; save(); hud(); home(); toast("بَدَأْتَ مِنْ جَدِيدٍ"); }
    else { b.dataset.sure = 1; b.textContent = "اضْغَطْ مَرَّةً أُخْرَى لِلتَّأْكِيدِ"; }
  };
}

/* ---------- صفحة الدرس ---------- */
const TABS = [["video", "الفِيدْيُو"], ["sum", "الخُلَاصَةُ"], ["ex", "التَّمَارِينُ"], ["games", "الأَلْعَابُ"], ["quiz", "الاخْتِبَارُ"]];
let curTab = "video", stopTimer = null;
function tabDone(n, t) {
  const l = S.L[n]; if (!l) return false;
  return { video: l.video, sum: l.sum, ex: Object.keys(l.ex).length === 3, games: l.played, quiz: l.stars > 0 }[t];
}
function lesson(n, tab) {
  const L = LESSON(n); if (!L) return home();
  curTab = tab || curTab;
  S.last = n; save();
  $("#view").innerHTML = `
  <section class="lhead"><div class="wrap">
    <a class="crumb" href="#home">→ الرُّجُوعُ إِلَى الدُّرُوسِ</a>
    <h1>${n}. ${M(L.title)}</h1>
    <p class="hook">${M(L.hook)}</p>
    <div class="lnav">${LESSON(n - 1) ? `<a class="btn ghost" href="#lesson-${n - 1}" title="${esc(LESSON(n - 1).title)}">→ الدَّرْسُ السَّابِقُ</a>` : "<span></span>"}${LESSON(n + 1) ? `<a class="btn ghost" href="#lesson-${n + 1}" title="${esc(LESSON(n + 1).title)}">الدَّرْسُ التَّالِي ←</a>` : ""}</div>
    <div class="tabs" role="tablist">${TABS.map(([k, t], i) => `<button role="tab" data-t="${k}" aria-selected="${k === curTab}"><span class="tick ${tabDone(n, k) ? "on" : ""}">${tabDone(n, k) ? "✓" : i + 1}</span>${t}</button>`).join("")}</div>
  </div></section>
  <div class="wrap pane" id="pane"></div>`;
  document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { curTab = b.dataset.t; lesson(n); });
  const sel = document.querySelector('.tabs [aria-selected=true]'), tb = document.querySelector('.tabs');
  if (sel && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = sel.offsetLeft - tb.clientWidth / 2 + sel.offsetWidth / 2;
  ({ video: paneVideo, sum: paneSum, ex: paneEx, games: paneGames, quiz: paneQuiz })[curTab](L);
}
const nextBtn = (L, t, label) => `<div class="row" style="margin-top:18px"><button class="btn acc" data-next="${t}">${label} ←</button></div>`;
function bindNext(L) { document.querySelectorAll("[data-next]").forEach(b => b.onclick = () => { curTab = b.dataset.next; lesson(L.n); scrollTo({ top: 0 }); }); }

/* الفيديو مع أسئلة التوقف */
function paneVideo(L) {
  const st = LS(L.n);
  $("#pane").innerHTML = `
  <div class="vwrap"><div class="vbox"><video id="vid" src="videos/${String(L.n).padStart(2, "0")}.mp4" controls playsinline preload="metadata"></video></div><div class="stop" id="stop" hidden></div></div>
  <p class="small" style="margin-top:10px">يَتَوَقَّفُ الفِيدْيُو تِلْقَائِيًّا عِنْدَ كُلِّ سُؤَالٍ. فَكِّرْ وَأَجِبْ، ثُمَّ يُكْمِلُ. يُمْكِنُكَ أَيْضًا فَتْحُ أَيِّ سُؤَالٍ مِنْ هُنَا:</p>
  <div class="stoplist">${L.stops.map((s, i) => `<button data-s="${i}" class="${st.stops[i] ? "ok" : ""}">${st.stops[i] ? "✓ " : ""}السُّؤَالُ ${i + 1} · <span class="m">${s[0]}</span></button>`).join("")}</div>
  ${L.link ? `<p class="small" style="margin-top:14px">لِهَذَا الدَّرْسِ صَفْحَةٌ تَفَاعُلِيَّةٌ كَامِلَةٌ أَيْضًا: <a href="${L.link}" target="_blank" rel="noopener">افْتَحِ الدَّرْسَ التَّفَاعُلِيَّ</a></p>` : ""}
  ${nextBtn(L, "sum", "إِلَى الخُلَاصَةِ")}`;
  bindNext(L);
  const v = $("#vid"), box = $("#stop");
  const asked = {};
  v.addEventListener("timeupdate", () => {
    if (!box.hidden) return;
    L.stops.forEach((s, i) => {
      const t = toSec(s[0]);
      if (!asked[i] && v.currentTime >= t - 0.3 && v.currentTime < t + 1.5) { asked[i] = 1; showStop(i, true); }
    });
    if (!st.video && v.duration && v.currentTime > v.duration * 0.92) markWatched();
  });
  v.addEventListener("seeked", () => { L.stops.forEach((s, i) => { if (v.currentTime < toSec(s[0]) - 1) asked[i] = 0; }); });
  v.addEventListener("ended", markWatched);
  v.addEventListener("error", () => {
    if ($("#vpick")) return;
    const nn = String(L.n).padStart(2, "0");
    $("#stop").insertAdjacentHTML("afterend", `<div class="panel" id="vpick" style="margin-top:12px"><b>لَمْ يُفْتَحِ الفِيدْيُو تِلْقَائِيًّا عَلَى هَذَا الجِهَازِ.</b>
      <p class="small" style="margin:4px 0 10px">اضْغَطِ الزِّرَّ وَاخْتَرِ المِلَفَّ <span class="m">${nn}.mp4</span> مِنْ مَجَلَّدِ <span class="m">videos</span>.</p>
      <label class="btn acc" style="cursor:pointer">اخْتَرْ فِيدْيُو الدَّرْسِ<input type="file" accept="video/mp4,video/*" hidden></label></div>`);
    $("#vpick input").onchange = e => { const f = e.target.files[0]; if (!f) return; v.src = URL.createObjectURL(f); v.load(); $("#vpick").remove(); };
  });
  function markWatched() { if (st.video) return; st.video = true; save(); addXP(30); toast("شَاهَدْتَ الفِيدْيُو كَامِلًا: $+30$"); refreshTicks(L.n); }
  document.querySelectorAll(".stoplist button").forEach(b => b.onclick = () => { v.pause(); showStop(+b.dataset.s, false); });
  function showStop(i, auto) {
    v.pause();
    try { if (document.fullscreenElement) document.exitFullscreen(); if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); } catch (e) {}
    const [, q, opts, a] = L.stops[i];
    const order = shuffle(opts.map((o, k) => k));
    box.hidden = false;
    if (innerWidth <= 700) setTimeout(() => box.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
    box.innerHTML = `<div class="q"><span class="tag">أَوْقِفِ الفِيدْيُو وَفَكِّرْ</span><div class="qtext">${M(q)}</div>
      <div class="opts">${order.map(k => `<button class="opt" data-k="${k}">${M(opts[k])}</button>`).join("")}</div>
      <div id="sfb"></div></div>`;
    box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k === a;
      beep(ok);
      if (ok) {
        box.querySelectorAll(".opt").forEach(x => x.disabled = true);
        b.classList.add("ok");
        if (!st.stops[i]) { st.stops[i] = 1; S.stopsOK++; save(); addXP(10); }
        $("#sfb").innerHTML = `<div class="fb ok">إِجَابَةٌ صَحِيحَةٌ! ${auto ? "" : ""}</div><div class="row" style="margin-top:10px"><button class="btn acc" id="go">${auto ? "أَكْمِلِ الفِيدْيُو" : "إِغْلَاقٌ"}</button></div>`;
        $("#go").onclick = () => { box.hidden = true; const sb = document.querySelector(`.stoplist [data-s="${i}"]`); if (sb) { sb.classList.add("ok"); sb.innerHTML = `✓ السُّؤَالُ ${i + 1} · <span class="m">${L.stops[i][0]}</span>`; } if (auto) v.play().catch(() => {}); };
        $("#go").focus();
      } else {
        b.classList.add("bad", "shake"); b.disabled = true;
        $("#sfb").innerHTML = `<div class="fb bad">لَيْسَ هَذَا. فَكِّرْ مَرَّةً أُخْرَى، أَوْ أَعِدِ المَقْطَعَ.</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="rw">أَعِدْ آخِرَ $30$ ثَانِيَةً</button></div>`;
        $("#rw").innerHTML = M("أَعِدْ آخِرَ $30$ ثَانِيَةً");
        $("#rw").onclick = () => { box.hidden = true; asked[i] = 0; v.currentTime = Math.max(0, toSec(L.stops[i][0]) - 30); v.play().catch(() => {}); };
      }
    });
  }
}
function refreshTicks(n) {
  document.querySelectorAll(".tabs button").forEach((b, i) => { const k = b.dataset.t, d = tabDone(n, k), t = b.querySelector(".tick"); t.classList.toggle("on", !!d); t.textContent = d ? "✓" : i + 1; });
}

/* الخلاصة */
function paneSum(L) {
  const st = LS(L.n);
  if (!st.sum) { st.sum = true; save(); addXP(5); }
  $("#pane").innerHTML = `
  <div class="two">
    <div class="panel"><h2>مَاذَا اكْتَشَفْنَا؟</h2><ol class="pts">${L.pts.map(p => `<li><span>${M(p)}</span></li>`).join("")}</ol>
    <p class="note">${M(L.hist)}</p></div>
    <div><div class="panel"><h2>القَانُونُ</h2><div class="formula">${M(L.f)}</div>
    <p class="small" style="margin-bottom:0">جَاءَ القَانُونُ فِي النِّهَايَةِ، تَلْخِيصًا لِمَا اكْتَشَفْنَاهُ، لَا نُقْطَةَ بِدَايَةٍ.</p></div>
    <div class="panel"><h2>بِطَاقَةٌ سَرِيعَةٌ</h2>${L.pairs.slice(0, 4).map(p => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:6px 0"><span>${M(p[0])}</span><b>${M(p[1])}</b></div>`).join("")}</div></div>
  </div>
  ${nextBtn(L, "ex", "إِلَى التَّمَارِينِ")}`;
  bindNext(L); refreshTicks(L.n);
}

/* التمارين */
const close = (x, a) => Math.abs(x - a) <= Math.max(0.011, Math.abs(a) * 0.01);
function paneEx(L) {
  const st = LS(L.n);
  $("#pane").innerHTML = L.ex.map(([q, a, u, h, sol], i) => `
  <div class="panel ex" data-i="${i}">
    <div class="row" style="justify-content:space-between"><b class="small">التَّمْرِينُ ${i + 1}</b>${st.ex[i] ? `<span class="small" style="color:var(--ok)">✓ مَحْلُولٌ</span>` : ""}</div>
    <div class="qtext">${M(q)}</div>
    <div class="ans"><input id="in${i}" inputmode="decimal" autocomplete="off" aria-label="الإجابة" placeholder="?"> ${u ? `<span class="m">${esc(u)}</span>` : ""}
      <button class="btn" data-a="check">تَحَقَّقْ</button><button class="btn ghost" data-a="hint">تَلْمِيحٌ</button><button class="btn ghost" data-a="sol">الحَلُّ</button></div>
    <div class="out"></div>
  </div>`).join("") + nextBtn(L, "games", "إِلَى الأَلْعَابِ");
  bindNext(L);
  document.querySelectorAll(".ex").forEach(box => {
    const i = +box.dataset.i, [, a, u, h, sol] = L.ex[i], inp = box.querySelector("input"), out = box.querySelector(".out");
    const check = () => {
      const x = parseFloat(inp.value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace("٫", ".").replace(",", ".").replace("−", "-"));
      if (isNaN(x)) { out.innerHTML = `<div class="fb hint">اكْتُبْ عَدَدًا أَوَّلًا.</div>`; return; }
      const ok = close(Math.abs(x), Math.abs(a)) && (Math.sign(x) === Math.sign(a) || L.n === 3);
      beep(ok);
      if (ok) { out.innerHTML = `<div class="fb ok">صَحِيحٌ! ${M(sol)}</div>`; if (!st.ex[i]) { st.ex[i] = 1; save(); addXP(15); refreshTicks(L.n); } }
      else { out.innerHTML = `<div class="fb bad">لَيْسَتْ صَحِيحَةً بَعْدُ. جَرِّبِ التَّلْمِيحَ.</div>`; box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
    };
    box.querySelector('[data-a="check"]').onclick = check;
    inp.onkeydown = e => { if (e.key === "Enter") check(); };
    box.querySelector('[data-a="hint"]').onclick = () => out.innerHTML = `<div class="fb hint">${M(h)}</div>`;
    box.querySelector('[data-a="sol"]').onclick = () => out.innerHTML = `<div class="fb hint"><b>الحَلُّ:</b> ${M(sol)} <span class="small">(الجَوَابُ: <span class="m">${fmt(a)} ${esc(u)}</span>)</span></div>`;
  });
}

/* ---------- الألعاب ---------- */
const ICON_RACE = `<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="31" r="20" fill="none" stroke="currentColor" stroke-width="3"/><path d="M28 31V18" stroke="#ff4f00" stroke-width="4" stroke-linecap="round"/><rect x="23" y="4" width="10" height="5" rx="2" fill="currentColor"/></svg>`;
const ICON_MEM = `<svg viewBox="0 0 56 56" aria-hidden="true"><rect x="5" y="9" width="20" height="26" rx="4" fill="currentColor"/><rect x="31" y="21" width="20" height="26" rx="4" fill="none" stroke="#ff4f00" stroke-width="3"/><path d="M37 34h8" stroke="#ff4f00" stroke-width="3"/></svg>`;
function paneGames(L) {
  const st = LS(L.n);
  $("#pane").innerHTML = `
  <div class="gpick">
    <button class="gcard" id="g1">${ICON_RACE}<h3>سِبَاقُ السِّتِّينَ ثَانِيَةً</h3><span>أَسْئِلَةٌ سَرِيعَةٌ لَا تَتَكَرَّرُ. كُلُّ إِجَابَةٍ صَحِيحَةٍ مُتَتَالِيَةٍ تُضَاعِفُ نِقَاطَكَ حَتَّى $×5$.</span><span class="small">أَفْضَلُ نَتِيجَةٍ: $${st.speed}$</span></button>
    <button class="gcard" id="g2">${ICON_MEM}<h3>لُعْبَةُ الذَّاكِرَةِ</h3><span>اقْلِبِ البِطَاقَاتِ وَطَابِقْ كُلَّ مَفْهُومٍ بِقَانُونِهِ أَوْ قِيمَتِهِ بِأَقَلِّ عَدَدٍ مِنَ المُحَاوَلَاتِ.</span><span class="small">أَفْضَلُ نَتِيجَةٍ: ${st.mem ? `$${st.mem}$ مُحَاوَلَةً` : "لَمْ تَلْعَبْ بَعْدُ"}</span></button>
  </div>
  <div id="arena" style="margin-top:16px"></div>
  ${nextBtn(L, "quiz", "إِلَى الاخْتِبَارِ")}`;
  document.querySelectorAll(".gcard span").forEach(s => s.innerHTML = M(s.textContent));
  bindNext(L);
  $("#g1").onclick = () => race($("#arena"), [L.n], sc => { st.played = true; if (sc > st.speed) st.speed = sc; if (sc > S.speedBest) S.speedBest = sc; save(); refreshTicks(L.n); });
  $("#g2").onclick = () => memory($("#arena"), L, mv => { st.played = true; if (!st.mem || mv < st.mem) st.mem = mv; if (!S.memBest || mv < S.memBest) S.memBest = mv; save(); refreshTicks(L.n); });
}

function numOpts(a, u) {
  const step = Math.max(1, Math.round(Math.abs(a) * 0.25));
  const c = shuffle([a * 2, a / 2, a + step, a - step, a * 3, a + 2 * step, a * 1.5].map(x => Math.round(x * 100) / 100))
    .filter(x => x !== a && (a <= 0 || x > 0));
  const d = [...new Set(c)].slice(0, 3);
  return shuffle([a, ...d]).map(x => ({ t: `$${fmt(x)}${u ? " " + u : ""}$`, ok: x === a }));
}

let raceTimer;
function race(box, lessons, onEnd, isChallenge) {
  clearInterval(raceTimer);
  let score = 0, combo = 0, left = 60, right = 0, total = 0;
  box.innerHTML = `<div class="arena"><div class="hud"><span class="chip">النِّقَاطُ <b id="rs">0</b></span><span class="chip">صَحِيحٌ <b id="rr">0</b></span><span class="sp"></span><span class="combo" id="rc"></span><span class="chip"><b id="rt">60</b> ث</span></div>
    <div class="timer"><i id="rbar" style="width:100%"></i></div><div class="gq" id="rq"></div><div class="gopts" id="ro"></div></div>`;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  const ask = () => {
    const n = lessons[Math.floor(Math.random() * lessons.length)], g = GEN[n]();
    $("#rq").innerHTML = (isChallenge ? `<span class="small">الدَّرْسُ ${n}</span><br>` : "") + M(g.q);
    $("#ro").innerHTML = numOpts(g.a, g.u).map(o => `<button class="opt" data-ok="${o.ok ? 1 : 0}">${M(o.t)}</button>`).join("");
    $("#ro").querySelectorAll(".opt").forEach(b => b.onclick = e => {
      const ok = b.dataset.ok === "1"; total++; beep(ok);
      if (ok) {
        combo = Math.min(combo + 1, 5); right++; const pts = 10 * combo; score += pts;
        const p = document.createElement("div"); p.className = "pop"; p.textContent = "+" + pts;
        const r = box.firstChild.getBoundingClientRect(), br = b.getBoundingClientRect();
        p.style.left = (br.left - r.left + br.width / 2 - 20) + "px"; p.style.top = (br.top - r.top) + "px"; box.firstChild.append(p); setTimeout(() => p.remove(), 800);
      } else { combo = 0; b.classList.add("bad", "shake"); $("#ro").querySelector('[data-ok="1"]').classList.add("ok"); }
      $("#rs").textContent = score; $("#rr").textContent = right; $("#rc").textContent = combo > 1 ? "×" + combo : "";
      $("#ro").querySelectorAll(".opt").forEach(x => x.disabled = true);
      setTimeout(() => { if (left > 0) ask(); }, ok ? 250 : 900);
    });
  };
  ask();
  raceTimer = setInterval(() => {
    left--; const t = $("#rt"); if (!t) return clearInterval(raceTimer);
    t.textContent = left; $("#rbar").style.width = (left / 60 * 100) + "%";
    if (left <= 0) {
      clearInterval(raceTimer);
      const xp = Math.round(score / 5);
      const prevBest = isChallenge ? S.chBest : (S.L[lessons[0]]?.speed || 0);
      onEnd(score);
      if (xp) addXP(xp);
      const best = score > prevBest && score > 0;
      if (best) confetti();
      box.innerHTML = `<div class="arena end"><div class="small">انْتَهَى الوَقْتُ!</div><div class="big">${score}</div><div>${right} إِجَابَةً صَحِيحَةً مِنْ ${total}</div>
        ${best ? `<p style="color:var(--acc);font-weight:600">رَقْمٌ قِيَاسِيٌّ جَدِيدٌ!</p>` : `<p class="small">أَفْضَلُ نَتِيجَةٍ لَكَ: ${prevBest}</p>`}
        <p class="small">${M(`كَسَبْتَ $+${xp}$ نُقْطَةً`)}</p>
        <div class="result"><button class="btn acc" id="again">الْعَبْ مَرَّةً أُخْرَى</button></div></div>`;
      $("#again").onclick = () => race(box, lessons, onEnd, isChallenge);
    }
  }, 1000);
}

function memory(box, L, onEnd) {
  clearInterval(raceTimer);
  const cards = shuffle(L.pairs.flatMap((p, i) => [{ i, t: p[0] }, { i, t: p[1] }]));
  let open = [], got = 0, moves = 0, lock = false;
  const t0 = Date.now();
  box.innerHTML = `<div class="arena"><div class="hud"><span class="chip">المُحَاوَلَاتُ <b id="mm">0</b></span><span class="chip">الأَزْوَاجُ <b id="mg">0</b> / 6</span></div>
    <div class="mem">${cards.map((c, k) => `<button class="mcard" data-k="${k}" aria-label="بطاقة ${k + 1}"><span class="back">؟</span></button>`).join("")}</div></div>`;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  box.querySelectorAll(".mcard").forEach(b => b.onclick = () => {
    const k = +b.dataset.k;
    if (lock || b.classList.contains("open") || b.classList.contains("got")) return;
    b.classList.add("open"); b.innerHTML = M(cards[k].t); open.push(b);
    if (open.length === 2) {
      moves++; $("#mm").textContent = moves;
      const [x, y] = open, ok = cards[+x.dataset.k].i === cards[+y.dataset.k].i;
      beep(ok);
      if (ok) { x.classList.add("got"); y.classList.add("got"); open = []; got++; $("#mg").textContent = got;
        if (got === 6) {
          const sec = Math.round((Date.now() - t0) / 1000), xp = Math.max(10, 60 - moves * 3);
          onEnd(moves); addXP(xp); confetti();
          setTimeout(() => {
            box.innerHTML = `<div class="arena end"><div class="small">طَابَقْتَ كُلَّ الأَزْوَاجِ!</div><div class="big">${moves}</div><div>مُحَاوَلَةً فِي ${sec} ثَانِيَةً</div><p class="small">${M(`كَسَبْتَ $+${xp}$ نُقْطَةً`)}</p><div class="result"><button class="btn acc" id="again">الْعَبْ مَرَّةً أُخْرَى</button></div></div>`;
            $("#again").onclick = () => memory(box, L, onEnd);
          }, 700);
        }
      } else { lock = true; setTimeout(() => { [x, y].forEach(c => { c.classList.remove("open"); c.innerHTML = '<span class="back">؟</span>'; }); open = []; lock = false; }, 950); }
    }
  });
}

/* ---------- الاختبار ---------- */
function paneQuiz(L) {
  const st = LS(L.n);
  const qs = shuffle([
    ...L.quiz.map(([q, o, a]) => ({ q, o: o.map((t, k) => ({ t, ok: k === a })) })),
    ...[0, 1, 2].map(() => { const g = GEN[L.n](); return { q: g.q, o: numOpts(g.a, g.u) }; })
  ]).map(x => ({ ...x, o: shuffle(x.o) }));
  let i = 0, right = 0;
  $("#pane").innerHTML = `<div class="panel" style="max-width:760px;margin-inline:auto" id="qz"></div>`;
  const show = () => {
    const x = qs[i];
    $("#qz").innerHTML = `<div class="row" style="justify-content:space-between"><b class="small">السُّؤَالُ ${i + 1} مِنْ ${qs.length}</b><span class="small">صَحِيحٌ: ${right}</span></div>
      <div class="bar" style="margin:8px 0 4px"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="qtext">${M(x.q)}</div><div class="opts">${x.o.map((o, k) => `<button class="opt" data-k="${k}">${M(o.t)}</button>`).join("")}</div><div id="qfb"></div>`;
    $("#qz").querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const o = x.o[+b.dataset.k]; beep(o.ok);
      $("#qz").querySelectorAll(".opt").forEach((y, k) => { y.disabled = true; if (x.o[k].ok) y.classList.add("ok"); });
      if (o.ok) right++; else b.classList.add("bad", "shake");
      $("#qfb").innerHTML = `<div class="fb ${o.ok ? "ok" : "bad"}">${o.ok ? "أَحْسَنْتَ!" : "الإِجَابَةُ الصَّحِيحَةُ مُعَلَّمَةٌ بِالأَخْضَرِ."}</div><div class="row" style="margin-top:10px"><button class="btn acc" id="qn">${i + 1 < qs.length ? "السُّؤَالُ التَّالِي" : "النَّتِيجَةُ"}</button></div>`;
      $("#qn").focus();
      $("#qn").onclick = () => { i++; i < qs.length ? show() : finish(); };
    });
  };
  const finish = () => {
    const pct = Math.round(right / qs.length * 100), stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
    const prev = st.stars;
    if (pct > st.quiz) st.quiz = pct;
    if (stars > st.stars) st.stars = stars;
    if (pct === 100) S.perfect = true;
    save(); addXP(right * 5);
    if (stars >= 2) confetti();
    const nx = LESSON(L.n + 1);
    $("#qz").innerHTML = `<div class="end"><div class="small">نَتِيجَتُكَ</div><div class="big">${right} / ${qs.length}</div><div style="font-size:34px">${STAR(stars)}</div>
      <p>${stars === 3 ? "مُمْتَازٌ! أَتْقَنْتَ الدَّرْسَ." : stars === 2 ? "جَيِّدٌ جِدًّا! حَاوِلْ مَرَّةً أُخْرَى لِلنَّجْمَةِ الثَّالِثَةِ." : stars === 1 ? "بِدَايَةٌ طَيِّبَةٌ. رَاجِعِ الخُلَاصَةَ ثُمَّ أَعِدِ المُحَاوَلَةَ." : "رَاجِعِ الفِيدْيُو وَالخُلَاصَةَ، ثُمَّ جَرِّبْ مَرَّةً أُخْرَى."}</p>
      ${stars > prev ? `<p style="color:var(--acc);font-weight:600">نُجُومٌ جَدِيدَةٌ!</p>` : ""}
      <div class="result"><button class="btn ghost" id="qa">أَعِدِ الاخْتِبَارَ</button>${nx ? `<a class="btn acc" href="#lesson-${nx.n}">الدَّرْسُ التَّالِي: ${M(nx.title)}</a>` : `<a class="btn acc" href="#home">العَوْدَةُ إِلَى الدُّرُوسِ</a>`}</div></div>`;
    $("#qa").onclick = () => paneQuiz(L);
    refreshTicks(L.n);
    if (nx) curTabNext = true;
  };
  show();
}
let curTabNext = false;

/* ---------- التحدي الشامل ---------- */
function challenge() {
  $("#view").innerHTML = `<section class="lhead"><div class="wrap" style="padding-bottom:18px"><a class="crumb" href="#home">→ الرُّجُوعُ إِلَى الدُّرُوسِ</a><h1>التَّحَدِّي الشَّامِلُ</h1><p class="hook">اخْتَرِ الوَحَدَاتِ، ثُمَّ أَجِبْ أَكْبَرَ عَدَدٍ مِنَ الأَسْئِلَةِ فِي سِتِّينَ ثَانِيَةً. أَفْضَلُ نَتِيجَةٍ: ${S.chBest}</p></div></section>
  <div class="wrap pane"><div class="panel"><div class="row" id="units">${UNITS.map(u => `<label class="chip" style="border-color:var(--line);color:var(--ink);min-height:44px;cursor:pointer"><input type="checkbox" id="u-${u.id}" value="${u.id}" checked> ${u.name}</label>`).join("")}</div>
  <div class="row" style="margin-top:14px"><button class="btn acc" id="go">ابْدَأْ</button></div></div><div id="arena"></div></div>`;
  $("#go").onclick = () => {
    const ls = UNITS.filter(u => $("#u-" + u.id).checked).flatMap(u => u.lessons);
    if (!ls.length) return toast("اخْتَرْ وَحْدَةً وَاحِدَةً عَلَى الأَقَلِّ");
    race($("#arena"), ls, sc => { if (sc > S.chBest) S.chBest = sc; if (sc > S.speedBest) S.speedBest = sc; save(); }, true);
  };
}

/* ---------- التوجيه ---------- */
const TRAIL = [];
function route() {
  clearInterval(raceTimer);
  const h = location.hash.slice(1);
  if (TRAIL.at(-1) !== (h || "home")) TRAIL.push(h || "home");
  if (TRAIL.length > 50) TRAIL.shift();
  const m = h.match(/^lesson-(\d+)$/);
  if (m) { const n = +m[1]; if (S._lastRoute !== h) curTab = "video"; S._lastRoute = h; lesson(n); }
  else if (h === "challenge") { S._lastRoute = h; challenge(); }
  else if (h === "about") { S._lastRoute = h; about(); }
  else { S._lastRoute = h; home(); }
  scrollTo({ top: 0 });
  const cur = m ? "" : (h || "home");
  document.querySelectorAll(".nav [data-nav]").forEach(a => a.classList.toggle("cur", a.dataset.nav === cur));
}
addEventListener("hashchange", route);

/* ---------- الإعدادات: الخلفية والخط وحجمه ---------- */
const BGS = [["auto", "تِلْقَائِيٌّ", "linear-gradient(90deg,#fff 50%,#111 50%)"], ["white", "أَبْيَضُ", "#ffffff"], ["alu", "أَلُومِنْيُومٌ", "#e9ebee"], ["warm", "دَافِئٌ", "#f5efe6"], ["mint", "نَعْنَاعِيٌّ", "#e8f3ee"], ["dark", "دَاكِنٌ", "#111213"], ["navy", "لَيْلِيٌّ أَزْرَقُ", "#0d1b2a"]];
const FONTS = [["plex", "بْلِكْس", '"IBM Plex Sans Arabic"', '"Cairo"'], ["cairo", "القَاهِرَةُ", '"Cairo"', '"Cairo"'], ["tajawal", "تَجَوَّلْ", '"Tajawal"', '"Tajawal"'], ["almarai", "المَرَاعِي", '"Almarai"', '"Almarai"'], ["naskh", "النَّسْخُ", '"Noto Naskh Arabic"', '"Noto Naskh Arabic"']];
const SIZES = [[15, "صَغِيرٌ"], [17, "مُتَوَسِّطٌ"], [19, "كَبِيرٌ"], [21, "كَبِيرٌ جِدًّا"]];
S.set ||= { bg: "auto", font: "plex", size: 17 };
function applySet() {
  const r = document.documentElement, t = S.set;
  if (t.bg === "auto") delete r.dataset.bg; else r.dataset.bg = t.bg;
  const f = FONTS.find(x => x[0] === t.font) || FONTS[0];
  r.style.setProperty("--fb", f[2]); r.style.setProperty("--fh", f[3]); r.style.setProperty("--fs", t.size + "px");
}
const dlg = $("#dlg");
function openDlg(html) { dlg.innerHTML = `<div class="dlg">${html}</div>`; try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
function closeDlg() { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } }
dlg.addEventListener("click", e => { if (e.target === dlg) closeDlg(); });
function settings() {
  const t = S.set;
  const seg = (k, list, lab) => `<div class="seg" data-k="${k}">${list.map(x => `<button data-v="${x[0]}" aria-pressed="${t[k] == x[0]}">${lab(x)}</button>`).join("")}</div>`;
  openDlg(`<div class="row" style="justify-content:space-between"><h2>الإِعْدَادَاتُ</h2><button class="btn ghost" id="dx" aria-label="إغلاق" style="min-height:40px;padding:2px 14px">إِغْلَاقٌ ×</button></div>
    <p class="small" style="margin:0">تُحْفَظُ اخْتِيَارَاتُكَ تِلْقَائِيًّا فِي هَذَا الجِهَازِ.</p>
    <h3>لَوْنُ الخَلْفِيَّةِ</h3>${seg("bg", BGS, x => `<span class="sw" style="background:${x[2]}"></span>${x[1]}`)}
    <h3>نَوْعُ الخَطِّ</h3>${seg("font", FONTS, x => `<span style="font-family:${x[2].replace(/"/g, "'")}">${x[1]}</span>`)}
    <h3>حَجْمُ الخَطِّ</h3>${seg("size", SIZES, x => `<span style="font-size:${x[0] - 2}px">${x[1]}</span>`)}
    <h3>الأَصْوَاتُ</h3><div class="seg" data-k="sound"><button data-v="1" aria-pressed="${!!S.sound}">مُفَعَّلَةٌ</button><button data-v="0" aria-pressed="${!S.sound}">مُطْفَأَةٌ</button></div>
    ${OFF.sw ? `<h3>العَمَلُ دُونَ إِنْتَرْنِت</h3><p class="small" style="margin:0 0 8px">يُحْفَظُ كُلُّ فِيدْيُو تُشَاهِدُهُ تِلْقَائِيًّا. وَلِحِفْظِ الدُّرُوسِ كُلِّهَا مَرَّةً وَاحِدَةً اضْغَطْ هُنَا وَأَنْتَ مُتَّصِلٌ (نَحْوَ ${M("$40 MB$")}).</p>
    <div class="row"><button class="btn" id="dl">نَزِّلْ كُلَّ الدُّرُوسِ</button><span class="small" id="dlp">${OFF.done ? "✓ الدُّرُوسُ كُلُّهَا مَحْفُوظَةٌ" : ""}</span></div>` : ""}
    ${OFF.prompt ? `<div class="row" style="margin-top:10px"><button class="btn acc" id="inst">ثَبِّتِ التَّطْبِيقَ عَلَى الشَّاشَةِ الرَّئِيسِيَّةِ</button></div>` : ""}
    <div class="preview">مُعَايَنَةٌ: كُلُّ قَانُونٍ بَدَأَ بِمُشْكِلَةٍ حَقِيقِيَّةٍ. ${M("$f′(t) = 10t$")}</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="dr">الإِعْدَادَاتُ الأَصْلِيَّةُ</button></div>`);
  dlg.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    const k = b.parentElement.dataset.k, v = b.dataset.v;
    if (k === "sound") S.sound = v === "1"; else t[k] = k === "size" ? +v : v;
    b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    save(); applySet(); if (k === "sound" && S.sound) beep(true);
  });
  $("#dx").onclick = closeDlg;
  if ($("#dl")) $("#dl").onclick = () => { navigator.serviceWorker.controller?.postMessage("cache-all"); GC("download-all", "تنزيل كل الدروس", true); $("#dlp").textContent = "جَارٍ التَّنْزِيلُ…"; };
  if ($("#inst")) $("#inst").onclick = async () => { OFF.prompt.prompt(); await OFF.prompt.userChoice.catch(() => {}); OFF.prompt = null; settings(); };
  $("#dr").onclick = () => { S.set = { bg: "auto", font: "plex", size: 17 }; S.sound = true; save(); applySet(); settings(); };
}
function exitApp() {
  openDlg(`<h2>الخُرُوجُ مِنَ البَرْنَامَجِ</h2><p>تَقَدُّمُكَ وَنِقَاطُكَ مَحْفُوظَةٌ، وَسَتَجِدُهَا كَمَا هِيَ عِنْدَ عَوْدَتِكَ.</p>
    <div class="row"><button class="btn acc" id="ey">خُرُوجٌ</button><button class="btn ghost" id="en">البَقَاءُ</button></div>`);
  $("#en").onclick = closeDlg;
  $("#ey").onclick = () => {
    closeDlg(); clearInterval(raceTimer); document.querySelectorAll("video").forEach(v => { v.pause(); v.removeAttribute("src"); v.load(); }); save();
    const tryClose = () => { try { window.close(); } catch (e) {} try { if (window.top !== window) window.top.close(); } catch (e) {} };
    tryClose();
    setTimeout(() => {
      if (window.closed) return;
      const standalone = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone;
      let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
      const touch = matchMedia("(pointer: coarse)").matches;
      const how = standalone
        ? (/iphone|ipad/i.test(navigator.userAgent) ? "اسْحَبْ مِنْ أَسْفَلِ الشَّاشَةِ إِلَى أَعْلَى، ثُمَّ اسْحَبِ التَّطْبِيقَ إِلَى أَعْلَى لِإِغْلَاقِهِ." : "اضْغَطْ زِرَّ الرُّجُوعِ فِي هَاتِفِكَ، أَوِ افْتَحْ قَائِمَةَ التَّطْبِيقَاتِ المَفْتُوحَةِ وَاسْحَبِ التَّطْبِيقَ لِإِغْلَاقِهِ.")
        : framed ? "البَرْنَامَجُ مَفْتُوحٌ دَاخِلَ صَفْحَةٍ أُخْرَى، فَأَغْلِقْ تِلْكَ الصَّفْحَةَ أَوْ عَلَامَةَ التَّبْوِيبِ."
        : touch ? "المُتَصَفِّحُ لَا يَسْمَحُ لِلصَّفْحَةِ بِإِغْلَاقِ نَفْسِهَا. أَغْلِقْ عَلَامَةَ التَّبْوِيبِ مِنْ زِرِّ التَّبْوِيبَاتِ فِي المُتَصَفِّحِ."
        : `المُتَصَفِّحُ لَا يَسْمَحُ لِلصَّفْحَةِ بِإِغْلَاقِ نَفْسِهَا. اضْغَطْ ${M("$Ctrl + W$")} أَوْ زِرَّ × عَلَى عَلَامَةِ التَّبْوِيبِ.`;
      if (standalone && history.length > 1) { try { history.go(-(history.length - 1)); } catch (e) {} }
      $("#view").innerHTML = `<div class="bye"><div><h1>إِلَى اللِّقَاءِ!</h1><p>حُفِظَ تَقَدُّمُكَ، وَأُوقِفَ الفِيدْيُو وَالأَلْعَابُ.</p>
        <div class="panel" style="text-align:start;max-width:520px;margin:14px auto"><b>لِإِغْلَاقِ البَرْنَامَجِ تَمَامًا:</b><p style="margin:6px 0 0">${how}</p></div>
        <p class="small">${M(`مَعَكَ $${S.xp}$ نُقْطَةً وَ $${LESSONS.reduce((a, l) => a + (S.L[l.n]?.stars || 0), 0)}$ نَجْمَةً`)}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="again-close">أَغْلِقِ النَّافِذَةَ</button><a class="btn acc" href="#home" id="back">العَوْدَةُ إِلَى البَرْنَامَجِ</a></div></div></div>`;
      $("#again-close").onclick = tryClose;
      $("#back").onclick = e => { e.preventDefault(); location.hash === "#home" ? route() : (location.hash = "home"); };
      scrollTo({ top: 0 });
    }, 350);
  };
}
document.querySelector('[data-nav="settings"]').onclick = settings;
document.querySelector('[data-nav="exit"]').onclick = exitApp;
document.querySelector('[data-nav="back"]').onclick = () => { TRAIL.pop(); const prev = TRAIL.pop() || "home"; if ((location.hash.slice(1) || "home") === prev) route(); else location.hash = prev; };

/* ---------- حول البرنامج ---------- */
function about() {
  $("#view").innerHTML = `<section class="lhead"><div class="wrap" style="padding-bottom:18px"><a class="crumb" href="#home">→ الرُّجُوعُ إِلَى الدُّرُوسِ</a><h1>حَوْلَ البَرْنَامَجِ</h1>
    <p class="hook">«رياضيات ثالثة ثانوي»: رِيَاضِيَّاتُ الصَّفِّ الثَّالِثِ الثَّانَوِيِّ كَمَا نَشَأَتْ، مِنْ مُشْكِلَاتٍ حَقِيقِيَّةٍ.</p></div></section>
  <div class="wrap pane about"><div class="two">
    <div>
      <div class="panel"><h2>الفِكْرَةُ</h2><p>لَمْ تَبْدَأِ الرِّيَاضِيَّاتُ بِمُعَادَلَاتٍ، بَلْ بِمُشْكِلَاتٍ احْتَاجَ النَّاسُ إِلَى حَلِّهَا: عَدَّادُ سُرْعَةٍ، وَعُلْبَةٌ مِنْ كَرْتُونٍ، وَحُقُولٌ يَمْحُو النِّيلُ حُدُودَهَا، وَمُعْجَمٌ لِلُّغَةِ العَرَبِيَّةِ. لِذَلِكَ يَبْدَأُ كُلُّ دَرْسٍ هُنَا بِالمُشْكِلَةِ، ثُمَّ نُجَرِّبُ بِالأَرْقَامِ، وَيَأْتِي القَانُونُ فِي النِّهَايَةِ تَلْخِيصًا لِمَا اكْتَشَفْنَاهُ.</p></div>
      <div class="panel"><h2>كَيْفَ تَسْتَخْدِمُهُ؟</h2><ol class="pts">
        <li><span><b>الفِيدْيُو:</b> يَتَوَقَّفُ وَحْدَهُ عِنْدَ كُلِّ سُؤَالٍ، فَفَكِّرْ وَأَجِبْ ثُمَّ أَكْمِلْ.</span></li>
        <li><span><b>الخُلَاصَةُ:</b> الأَفْكَارُ الثَّلَاثُ، وَالقَانُونُ، وَقِصَّتُهُ.</span></li>
        <li><span><b>التَّمَارِينُ:</b> ثَلَاثَةُ تَمَارِينَ، لِكُلٍّ مِنْهَا تَلْمِيحٌ وَحَلٌّ.</span></li>
        <li><span><b>الأَلْعَابُ:</b> سِبَاقُ السِّتِّينَ ثَانِيَةً، وَلُعْبَةُ الذَّاكِرَةِ.</span></li>
        <li><span><b>الاخْتِبَارُ:</b> ثَمَانِيَةُ أَسْئِلَةٍ، وَتَحْصُلُ عَلَى نَجْمَةٍ إِلَى ثَلَاثِ نُجُومٍ.</span></li>
      </ol></div>
    </div>
    <div>
      <div class="panel"><h2>المُحْتَوَى</h2><ul>${UNITS.map(u => `<li><b>${u.name}:</b> ${u.lessons.map(n => M(LESSON(n).title)).join("، ")}</li>`).join("")}</ul></div>
      <div class="panel"><h2>الأَدَوَاتُ</h2><ul>
        <li>أَيْقُونَاتُ التَّنَقُّلِ: رُجُوعٌ، وَالرَّئِيسِيَّةُ، وَالتَّحَدِّي، وَالإِعْدَادَاتُ، وَحَوْلَ، وَخُرُوجٌ. وَفِي كُلِّ دَرْسٍ زِرَّا «الدَّرْسُ السَّابِقُ» وَ«الدَّرْسُ التَّالِي».</li>
        <li>مِنَ الإِعْدَادَاتِ تَخْتَارُ لَوْنَ الخَلْفِيَّةِ، وَنَوْعَ الخَطِّ، وَحَجْمَهُ، وَتُشَغِّلُ الأَصْوَاتَ أَوْ تُطْفِئُهَا.</li>
        <li>يُحْفَظُ تَقَدُّمُكَ وَإِعْدَادَاتُكَ فِي هَذَا المُتَصَفِّحِ فَقَطْ.</li>
      </ul><div class="row" style="margin-top:12px"><button class="btn" id="ab-set">افْتَحِ الإِعْدَادَاتِ</button><a class="btn acc" href="#home">ابْدَأِ التَّعَلُّمَ</a></div></div>
      <div class="panel" style="border:2px solid var(--acc)"><h2>تَصْمِيمُ البَرْنَامَجِ وَتَنْفِيذُهُ</h2>
        <p style="margin:0;font-size:1.15em;font-weight:600">سَعِيد مُحَمَّد مُصْطَفَى</p>
        <p style="margin:4px 0" id="credit-mail"></p>
        <p style="margin:0">الشَّرِكَةُ: <span class="m" style="font-family:Cairo;font-weight:800;letter-spacing:1px">EGYPTALUM</span></p></div>
      <p class="small">الإِصْدَارُ ${M("$1.2$")} · مَنْهَجُ الثَّانَوِيَّةِ العَامَّةِ، شُعْبَةُ عِلْمِيٍّ رِيَاضِيَّاتٍ.</p>
    </div>
  </div></div>`;
  $("#ab-set").onclick = settings;
}
applySet();

/* ---------- نسخة الهاتف: التثبيت والعمل دون إنترنت ---------- */
const OFF = { sw: false, prompt: null, done: !!S.allCached };
try {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/claude\.ai|claudeusercontent/.test(location.hostname)) {
    navigator.serviceWorker.register("sw.js").then(() => { OFF.sw = true; }).catch(() => {});
    navigator.serviceWorker.addEventListener("message", e => {
      const n = e.data?.cached; if (!n) return;
      const el = $("#dlp"); if (el) el.innerHTML = n < 15 ? M(`جَارٍ التَّنْزِيلُ: $${n} / 15$`) : "✓ الدُّرُوسُ كُلُّهَا مَحْفُوظَةٌ";
      if (n === 15) { S.allCached = OFF.done = true; save(); toast("حُفِظَتِ الدُّرُوسُ كُلُّهَا لِلْعَمَلِ دُونَ إِنْتَرْنِت"); }
    });
  }
} catch (e) {}
function isStandalone() { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; }
function installHelp() {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    if (/crios|fxios|edgios/i.test(ua)) return "افْتَحْ هَذَا الرَّابِطَ فِي مُتَصَفِّحِ Safari، ثُمَّ اضْغَطْ زِرَّ المُشَارَكَةِ (مُرَبَّعٌ يَخْرُجُ مِنْهُ سَهْمٌ) وَاخْتَرْ «إِضَافَةٌ إِلَى الشَّاشَةِ الرَّئِيسِيَّةِ».";
    return "اضْغَطْ زِرَّ المُشَارَكَةِ (مُرَبَّعٌ يَخْرُجُ مِنْهُ سَهْمٌ) أَسْفَلَ الشَّاشَةِ، ثُمَّ اخْتَرْ «إِضَافَةٌ إِلَى الشَّاشَةِ الرَّئِيسِيَّةِ»، ثُمَّ «إِضَافَةٌ».";
  }
  if (/samsungbrowser/i.test(ua)) return "اضْغَطْ زِرَّ القَائِمَةِ (ثَلَاثَةُ خُطُوطٍ) أَسْفَلَ الشَّاشَةِ، ثُمَّ «إِضَافَةُ صَفْحَةٍ إِلَى»، ثُمَّ «الشَّاشَةُ الرَّئِيسِيَّةُ».";
  if (/firefox/i.test(ua)) return "اضْغَطْ زِرَّ القَائِمَةِ (ثَلَاثُ نِقَاطٍ)، ثُمَّ اخْتَرْ «تَثْبِيتٌ» أَوْ «إِضَافَةٌ إِلَى الشَّاشَةِ الرَّئِيسِيَّةِ».";
  if (/android/i.test(ua)) return "فِي Chrome: اضْغَطِ النِّقَاطَ الثَّلَاثَ أَعْلَى الشَّاشَةِ، ثُمَّ اخْتَرْ «إِضَافَةٌ إِلَى الشَّاشَةِ الرَّئِيسِيَّةِ» أَوْ «تَثْبِيتُ التَّطْبِيقِ». وَإِذَا كَانَ المُتَصَفِّحُ دَاخِلَ تَطْبِيقٍ آخَرَ (مِثْلَ فِيسْبُوك أَوْ وَاتْسَاب) فَافْتَحِ الرَّابِطَ فِي Chrome أَوَّلًا.";
  return "فِي Chrome أَوْ Edge عَلَى الحَاسُوبِ: اضْغَطْ أَيْقُونَةَ التَّثْبِيتِ فِي آخِرِ شَرِيطِ العُنْوَانِ، أَوْ مِنَ القَائِمَةِ اخْتَرْ «تَثْبِيتُ رياضيات ثالثة ثانوي».";
}
function installBar() {
  const el = $("#installbar"); if (!el) return;
  let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
  if (isStandalone() || framed || location.protocol === "file:") { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="panel" style="margin:16px 0 0;border:2px solid var(--acc)"><b>ثَبِّتِ البَرْنَامَجَ عَلَى جِهَازِكَ</b>
    <p class="small" style="margin:4px 0 10px">يُفْتَحُ مِنْ أَيْقُونَةٍ عَلَى الشَّاشَةِ الرَّئِيسِيَّةِ، وَيَعْمَلُ دُونَ إِنْتَرْنِت.</p>
    ${OFF.prompt ? `<button class="btn acc" id="inst2">ثَبِّتِ الآنَ</button>` : `<p style="margin:0">${installHelp()}</p>`}</div>`;
  if ($("#inst2")) $("#inst2").onclick = async () => { const pr = OFF.prompt; if (!pr) return; pr.prompt(); const r = await pr.userChoice.catch(() => ({})); OFF.prompt = null; if (r.outcome === "accepted") toast("ثُبِّتَ البَرْنَامَجُ"); installBar(); };
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); OFF.prompt = e; installBar(); });
addEventListener("appinstalled", () => { OFF.prompt = null; installBar(); toast("ثُبِّتَ البَرْنَامَجُ عَلَى جِهَازِكَ"); });
/* نافذة التثبيت: تفتح عند الوصول من زر «ثبّت على جهازك» في صفحة التطبيقات (?install) */
if (new URLSearchParams(location.search).has("install") && !((() => { try { return window.top !== window; } catch (e) { return true; } })() || isStandalone() || location.protocol === "file:")) {
  const U = location.origin + location.pathname + "?install", D = document.createElement("dialog"); let ok = false;
  D.setAttribute("aria-label", "ثَبِّتْ تَطْبِيقَ الرِّيَاضِيَّاتِ عَلَى جِهَازِكَ"); D.style.cssText = "border:0;border-radius:20px;padding:22px 18px;width:min(460px,calc(100vw - 24px));background:var(--card);color:var(--ink);text-align:center;box-shadow:0 30px 80px #0007";
  const BT = "display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:12px;padding:8px 16px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;";
  const away = /FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(navigator.userAgent) || (/iphone|ipad|ipod/i.test(navigator.userAgent) && /crios|fxios|edgios/i.test(navigator.userAgent));
  const paint = () => {
    D.innerHTML = `<img src="icon-192.png" alt="" width="76" height="76" style="border-radius:18px"><h2 style="margin:8px 0 4px;font-size:22px;line-height:1.4">ثَبِّتْ تَطْبِيقَ الرِّيَاضِيَّاتِ عَلَى جِهَازِكَ</h2><p style="margin:0 0 6px;color:var(--mute,var(--soft))">تَطْبِيقٌ مَجَّانِيٌّ، يُفْتَحُ مِنْ أَيْقُونَةٍ عَلَى جِهَازِكَ وَيَعْمَلُ دُونَ إِنْتَرْنِت بَعْدَ تَنْزِيلِ الدُّرُوسِ.</p>`
      + (ok ? `<p role="status" style="margin:12px 0 0;font-weight:700">ثُبِّتَ التَّطْبِيقُ. افْتَحْهُ مِنْ أَيْقُونَتِهِ عَلَى جِهَازِكَ.</p>`
        : OFF.prompt ? `<button data-i="go" style="${BT}border:0;background:var(--acc);color:#fff;font-size:18px">ثَبِّتِ الآنَ</button>`
        : `<div style="text-align:start;border:2px solid var(--acc);border-radius:14px;padding:12px 14px;margin-top:12px"><b>خُطُوَاتُ التَّثْبِيتِ:</b><p style="margin:4px 0 0">${installHelp()}</p></div>`
          + (away ? `<button data-i="cp" style="${BT}border:0;background:var(--acc);color:#fff">انْسَخِ الرَّابِطَ</button><p dir="ltr" style="margin:6px 0 0;font-size:14px;overflow-wrap:anywhere;user-select:all">${U}</p>` : `<p style="margin:10px 0 0;font-size:15px;color:var(--mute,var(--soft))">${/iphone|ipad|ipod|macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "" : "قَدْ يَظْهَرُ هُنَا زِرُّ «ثَبِّتِ الآنَ» بَعْدَ ثَوَانٍ. "}وَإِنْ كَانَ التَّطْبِيقُ مُثَبَّتًا مِنْ قَبْلُ فَافْتَحْهُ مِنْ أَيْقُونَتِهِ.</p>`))
      + `<button data-i="x" style="${BT}border:2px solid var(--line);background:transparent;color:inherit">مُتَابَعَةٌ إِلَى التَّطْبِيقِ</button>`;
  };
  D.onclick = async e => {
    const a = e.target.closest("[data-i]")?.dataset.i;
    if (a === "x") D.close();
    if (a === "cp") { const b = e.target; try { await navigator.clipboard.writeText(U); b.textContent = "نُسِخَ الرَّابِطُ"; } catch (x) { getSelection().selectAllChildren(b.nextElementSibling); } }
    if (a === "go") { const q = OFF.prompt; OFF.prompt = null; if (q) { q.prompt(); const r = await q.userChoice.catch(() => null); ok = r?.outcome === "accepted"; } paint(); }
  };
  D.addEventListener("close", () => D.remove());
  addEventListener("beforeinstallprompt", paint);
  addEventListener("appinstalled", () => { ok = true; paint(); });
  document.body.append(D); paint(); D.showModal();
  try { history.replaceState(history.state, "", location.pathname + location.hash); } catch (e) {}
}
hud(); route(); checkBadges();
}

/* إحصائيات مجهولة الهوية (GoatCounter): عدد الزيارات ونوع الجهاز والتثبيت، بلا كوكيز ولا بيانات شخصية. على نسخة GitHub فقط */
const GC = (path, title, event) => { try { window.goatcounter?.count?.({ path: "math/" + path, title, event: !!event }); } catch (e) {} };
if (/github\.io$/.test(location.hostname)) {
  window.goatcounter = { no_onload: true };
  const gs = document.createElement("script"); gs.async = true; gs.src = "https://gc.zgo.at/count.js"; gs.dataset.goatcounter = "https://saeidmma.goatcounter.com/count";
  gs.onload = () => { GC(location.hash.slice(1) || "home"); if (matchMedia("(display-mode: standalone)").matches) GC("open-installed-app", "فتح التطبيق المثبت", true); };
  document.head.appendChild(gs);
  addEventListener("hashchange", () => GC(location.hash.slice(1) || "home"));
  addEventListener("appinstalled", () => GC("install", "تثبيت التطبيق", true));
}
