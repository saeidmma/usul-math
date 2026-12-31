{
/* ---------- الحالة والتخزين ---------- */
const KEY = "usul-en-app-v1";
let S = { xp: 0, sound: true, L: {}, stopsOK: 0, speedBest: 0, memBest: 0, chBest: 0, perfect: false };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const LS = n => (S.L[n] ||= { video: false, stops: {}, ex: {}, quiz: 0, stars: 0, speed: 0, mem: 0, played: false });

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* الإنجليزي داخل العربي بين علامتي $، والنص الإنجليزي الخالص يعرض كله من اليسار. و$*كلمة*$ للإبراز، و… فراغ */
const FX = t => t.replace(/\*([^*]+)\*/g, '<b class="hi">$1</b>').replace(/…/g, '<span class="gap">…</span>');
const HAS = /[\u0600-\u06FF]/;
const LTR = t => `<span class="m${t.length > 18 ? " lg" : ""}" dir="ltr">${FX(esc(t))}</span>`;
const M = s => { s = String(s); if (!HAS.test(s) && /[A-Za-zÀ-ÿ]/.test(s)) return `<span class="frl" dir="ltr" lang="en">${FX(esc(s.replace(/\$/g, "")))}</span>`;
  return s.split(/\$([^$]+)\$/).map((t, i) => i % 2 ? LTR(t) : t.split(/([A-Za-zÀ-ÿœŒ](?:[A-Za-zÀ-ÿœŒ'’… -]*[A-Za-zÀ-ÿœŒ])?)/).map((u, k) => k % 2 ? LTR(u) : esc(u)).join("")).join(""); };
/* نطق الكلمات: ملف صوت لكل درس يحمل عند أول طلب */
const SNDS = {}, WAIT = {}; let PLAYER;
globalThis.SND = (n, a) => { SNDS[n] = a; (WAIT[n] || []).forEach(f => f()); delete WAIT[n]; };
const loadSnd = n => new Promise((ok, no) => {
  if (SNDS[n]) return ok();
  if (WAIT[n]) return WAIT[n].push(ok);
  WAIT[n] = [ok]; const x = document.createElement("script"); x.src = `audio/${String(n).padStart(2, "0")}.js`; x.onerror = () => { delete WAIT[n]; x.remove(); no(); }; document.head.append(x);
});
async function speak(n, i, btn) {
  try {
    await loadSnd(n); const b = SNDS[n][i]; if (!b) return;
    if (PLAYER) PLAYER.pause();
    document.querySelectorAll(".say.on").forEach(x => x.classList.remove("on"));
    btn?.classList.add("on"); const off = () => btn?.classList.remove("on");
    PLAYER = new Audio("data:audio/mpeg;base64," + b); PLAYER.onended = off;
    try { await PLAYER.play(); }
    catch (e) { /* إن منعت الصفحة هذا المشغل نستعمل مشغل المتصفح الداخلي */
      if (e.name === "AbortError") return;
      AC ||= new (window.AudioContext || window.webkitAudioContext)(); await AC.resume();
      const buf = await AC.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer), src = AC.createBufferSource(); src.buffer = buf; src.connect(AC.destination); src.onended = off; src.start(); }
  } catch (e) { btn?.classList.remove("on"); toast("لم يفتح الصوت. تأكد من الاتصال ثم حاول مرة أخرى."); }
}
const SAY = (n, i) => `<button class="say" data-n="${n}" data-i="${i}" aria-label="استمع إلى النطق" title="استمع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg></button>`;
document.addEventListener("click", e => { const b = e.target.closest(".say"); if (b) speak(+b.dataset.n, +b.dataset.i, b); });
const docHtml = d => `<div class="doc" dir="ltr" lang="en">${d.t ? `<h3>${esc(d.t)}</h3>` : ""}${d.l.map(x => `<p>${esc(x)}</p>`).join("")}</div>`;
const fmt = v => { const r = Math.round(v * 100) / 100; return String(r); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toSec = t => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
const LESSON = n => LESSONS.find(l => l.n === n);
const NEXT = n => LESSON(ORDER[ORDER.indexOf(n) + 1]), PREV = n => LESSON(ORDER[ORDER.indexOf(n) - 1]);
const NL = LESSONS.length, exDone = n => Object.keys((S.L[n] || {}).ex || {}).length;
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
  if (level() > before) { toast(`أحسنت! وصلت إلى المستوى ${level()}`); confetti(); }
  checkBadges();
}
function hud() {
  $("#xp").innerHTML = `<b>${S.xp}</b> نقطة`;
  $("#lvl").innerHTML = `المستوى <b>${level()}</b>`;
}
const unitDone = u => u.lessons.every(n => (S.L[n]?.stars || 0) >= 2);
const lessonDone = n => { const l = S.L[n]; return !!l && l.video && l.stars >= 1; };
const BADGES = [
  { id: "start", t: "البداية", d: "شاهد أول فيديو كاملا", ok: () => Object.values(S.L).some(l => l.video) },
  { id: "think", t: "المفكر", d: "أجب $10$ أسئلة توقف صحيحة", ok: () => S.stopsOK >= 10 },
  { id: "perfect", t: "العلامة الكاملة", d: "اختبار بلا خطإ", ok: () => S.perfect },
  { id: "fast", t: "سريع البديهة", d: "$150$ نقطة في سباق الستين", ok: () => S.speedBest >= 150 },
  { id: "mem", t: "ذاكرة حديدية", d: "أنه لعبة الذاكرة في $10$ محاولات أو أقل", ok: () => S.memBest > 0 && S.memBest <= 10 },
  ...UNITS.map(u => ({ id: "u-" + u.id, t: "بطل " + u.name, d: "نجمتان أو أكثر في كل دروس الوحدة", ok: () => unitDone(u) })),
  { id: "all", t: "ختمت المنهج", d: "أكمل كل دروس المنهج", ok: () => LESSONS.every(l => lessonDone(l.n)) }
];
function checkBadges() {
  S.badges ||= {};
  BADGES.forEach(b => { if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = 1; save(); toast("وسام جديد: " + b.t); confetti(); } });
}
const medal = on => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h16l-4 14h-8z" fill="${on ? "#111" : "none"}" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="30" r="13" fill="${on ? "#ff4f00" : "none"}" stroke="${on ? "#ff4f00" : "currentColor"}" stroke-width="2"/><path d="M24 22l2.4 5 5.4.6-4 3.7 1.1 5.3L24 34l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" fill="${on ? "#fff" : "none"}" stroke="${on ? "none" : "currentColor"}"/></svg>`;

/* ---------- تقدم الدرس ---------- */
function progress(n) {
  const l = S.L[n]; if (!l) return 0;
  const ex = Math.min(1, exDone(n) / LESSON(n).ex.length);
  return Math.round(((l.video ? 1 : 0) + ex + (l.played ? 1 : 0) + l.stars / 3) / 4 * 100);
}

/* ---------- الصفحة الرئيسية ---------- */
const QN = LESSONS.reduce((a, l) => a + l.stops.length + l.ex.length + l.quiz.length + l.bank.length + l.hard.length + l.xhard.length + l.wr.length, 0) + [...PAPERS, ...MODELS].reduce((a, p) => a + p.q.length, 0);
const ART = `<svg class="art" viewBox="0 0 520 360" role="img" aria-label="برج ساعة، وفقاعتا حوار بالإنجليزية والعربية"><rect width="520" height="360" rx="24" fill="var(--bg)"/>
  <g fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M160 314V108H244V314"/><path d="M150 108H254M202 40L244 100H160Z"/><path d="M202 40V22M188 214V290M216 214V290"/><circle cx="202" cy="154" r="27"/></g><path d="M202 154V137M202 154L214 162" stroke="var(--acc)" stroke-width="7" stroke-linecap="round"/><path d="M160 198H244" stroke="var(--acc)" stroke-width="9" stroke-linecap="round"/><path d="M80 318H480" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="M296 62H466Q482 62 482 78V128Q482 144 466 144H340L312 168V144H296Q280 144 280 128V78Q280 62 296 62Z" fill="var(--acc)"/><text x="381" y="117" text-anchor="middle" font-family="Cairo,sans-serif" font-weight="900" font-size="42" fill="#fff" direction="ltr">Hello!</text>
  <path d="M328 186H452Q468 186 468 202V246Q468 262 452 262V286L424 262H328Q312 262 312 246V202Q312 186 328 186Z" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linejoin="round"/><text x="390" y="236" text-anchor="middle" font-family="Cairo,sans-serif" font-weight="900" font-size="32" fill="var(--ink)">أهلا!</text></svg>`;

function home() {
  const done = LESSONS.filter(l => lessonDone(l.n)).length;
  const stars = LESSONS.reduce((a, l) => a + (S.L[l.n]?.stars || 0), 0);
  const next = LESSONS.find(l => !lessonDone(l.n)) || LESSONS[0];
  const pct = Math.round(LESSONS.reduce((a, l) => a + progress(l.n), 0) / LESSONS.length);
  $("#view").innerHTML = `
  <section class="hero"><div class="wrap">
    <div>
      <h1>وراء كل قاعدة موقف حقيقي</h1>
      <p>${NL} درسا للصف الثالث الثانوي تغطي الوحدات الاثنتي عشرة والقصة ومهارات الامتحان، وأكثر من ${Math.floor(QN / 100) * 100} سؤال متدرج من السهل إلى الصعب جدا، ونطق مسموع لكل كلمة، وامتحانات حقيقية من السنوات السابقة. شاهد الفيديو وأجب عن أسئلته، ثم تدرب والعب واختبر نفسك، واجمع النجوم والأوسمة.</p>
      <div class="stats">
        <div class="stat"><div class="big" dir="ltr" style="text-align:right">${done}<small style="font-size:20px;color:var(--mute)"> / ${NL}</small></div><span>درسا مكتملا</span></div>
        <div class="stat"><div class="big" dir="ltr" style="text-align:right">${stars}<small style="font-size:20px;color:var(--mute)"> / ${NL * 3}</small></div><span>نجمة</span></div>
        <div class="stat"><div class="big">${S.xp}</div><span>نقطة</span></div>
      </div>
      <div class="bar" aria-label="التقدم الكلي"><i style="width:${pct}%"></i></div>
      <p class="small" style="margin:6px 0 18px">التقدم الكلي <span class="m">${pct}%</span></p>
      <div class="row"><a class="btn acc" href="#lesson-${next.n}">${done ? "أكمل" : "ابدأ"}: الدرس ${next.n}</a><a class="btn ghost" href="#exam">الامتحانات</a><a class="btn ghost" href="#challenge">التحدي الشامل</a></div>
      <div id="installbar"></div>
    </div>
    <div>${ART}</div>
  </div></section>
  <div class="wrap">
    ${UNITS.map(u => `<section class="unit"><h2>${u.name} <small>${u.lessons.length} ${u.lessons.length > 2 ? "دروس" : u.lessons.length === 2 ? "درسان" : "درس"}</small></h2>
      <div class="grid">${u.lessons.map(n => { const l = LESSON(n), p = progress(n), st = S.L[n]?.stars || 0;
        return `<a class="card ${lessonDone(n) ? "done" : ""}" href="#lesson-${n}"><span class="num">${n}</span><h3>${M(l.title)}</h3><p>${M(l.hook)}</p>
        <div class="foot">${STAR(st)}<div class="bar" style="flex:1"><i style="width:${p}%"></i></div><span class="small m">${p}%</span></div></a>`; }).join("")}</div></section>`).join("")}
    <section class="cta"><div><h2>امتحانات كاملة</h2><p>${REAL.length} امتحانا حقيقيا من 2021 إلى 2026، ومعها نماذج تجريبية سابقة و${EXN} نماذج من تأليفنا، وكلها بالتصحيح والحلول.</p></div><a class="btn acc" href="#exam">افتح الامتحانات</a></section>
    <section class="cta"><div><h2>التحدي الشامل</h2><p>ستون ثانية من أسئلة مختلطة من كل الدروس. أفضل نتيجة لك: ${S.chBest}</p></div><a class="btn acc" href="#challenge">ابدأ التحدي</a></section>
    <section class="unit"><h2>الأوسمة <small>${Object.keys(S.badges || {}).length} من ${BADGES.length}</small></h2>
      <div class="badges">${BADGES.map(b => { const on = S.badges?.[b.id]; return `<div class="badge ${on ? "on" : ""}">${medal(on)}<b>${M(b.t)}</b>${M(b.d)}</div>`; }).join("")}</div></section>
  </div>
  <footer><div class="wrap"><p style="margin:0 0 6px">تصميم وتنفيذ: سعيد محمد مصطفى · <span class="m">EGYPTALUM</span> · <a href="#about">حول البرنامج</a></p>يحفظ تقدمك في هذا المتصفح فقط. <button class="btn ghost" id="reset" style="min-height:44px;padding:2px 12px;margin-inline-start:8px">بدء من جديد</button></div></footer>`;
  installBar();
  $("#reset").onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.sure) { const snd = S.sound, set = S.set; S = { xp: 0, sound: snd, set, L: {}, stopsOK: 0, speedBest: 0, memBest: 0, chBest: 0, perfect: false }; save(); hud(); home(); toast("بدأت من جديد"); }
    else { b.dataset.sure = 1; b.textContent = "اضغط مرة أخرى للتأكيد"; }
  };
}

/* ---------- صفحة الدرس ---------- */
const TABS = [["video", "الفيديو"], ["sum", "الخلاصة"], ["ex", "التمارين"], ["games", "الألعاب"], ["quiz", "الاختبار"]];
let curTab = "video", stopTimer = null;
function tabDone(n, t) {
  const l = S.L[n]; if (!l) return false;
  return { video: l.video, sum: l.sum, ex: exDone(n) >= LESSON(n).ex.length, games: l.played, quiz: l.stars > 0 }[t];
}
function lesson(n, tab) {
  const L = LESSON(n); if (!L) return home();
  curTab = tab || curTab;
  S.last = n; save();
  $("#view").innerHTML = `
  <section class="lhead"><div class="wrap">
    <a class="crumb" href="#home">→ الرجوع إلى الدروس</a>
    <h1>${n}. ${M(L.title)}</h1>
    <p class="hook">${M(L.hook)}</p>
    <div class="lnav">${PREV(n) ? `<a class="btn ghost" href="#lesson-${PREV(n).n}" title="${esc(PREV(n).title)}">→ الدرس السابق</a>` : "<span></span>"}${NEXT(n) ? `<a class="btn ghost" href="#lesson-${NEXT(n).n}" title="${esc(NEXT(n).title)}">الدرس التالي ←</a>` : ""}</div>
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
  <p class="small" style="margin-top:10px">يتوقف الفيديو تلقائيا عند كل سؤال. فكر وأجب، ثم يكمل. يمكنك أيضا فتح أي سؤال من هنا:</p>
  <div class="stoplist">${L.stops.map((s, i) => `<button data-s="${i}" class="${st.stops[i] ? "ok" : ""}">${st.stops[i] ? "✓ " : ""}السؤال ${i + 1} · <span class="m">${s[0]}</span></button>`).join("")}</div>
  ${L.link ? `<p class="small" style="margin-top:14px">لهذا الدرس صفحة تفاعلية كاملة أيضا: <a href="${L.link}" target="_blank" rel="noopener">افتح الدرس التفاعلي</a></p>` : ""}
  ${nextBtn(L, "sum", "إلى الخلاصة")}`;
  bindNext(L);
  const v = $("#vid"), box = $("#stop");
  const asked = {};
  v.addEventListener("timeupdate", () => {
    if (!box.hidden) return;
    L.stops.forEach((s, i) => {
      const t = s[4];
      if (!asked[i] && v.currentTime >= t - 0.3 && v.currentTime < t + 1.5) { asked[i] = 1; showStop(i, true); }
    });
    if (!st.video && v.duration && v.currentTime > v.duration * 0.92) markWatched();
  });
  v.addEventListener("seeked", () => { L.stops.forEach((s, i) => { if (v.currentTime < s[4] - 1) asked[i] = 0; }); });
  v.addEventListener("ended", markWatched);
  /* في أول زيارة يتسلم عامل الخدمة الصفحة أثناء التحميل فينقطع الفيديو: نعيد فتحه من الموضع نفسه قبل أن نعد ذلك عطلا */
  let tries = 0, was = 0, playing = false;
  v.addEventListener("play", () => { playing = true; }); v.addEventListener("pause", () => { if (!v.error) playing = false; }); v.addEventListener("timeupdate", () => { if (v.currentTime) was = v.currentTime; });
  v.addEventListener("error", () => {
    if (tries++ < 2) { const at = was || v.currentTime, go = playing; setTimeout(() => { if (!v.isConnected) return; v.src = `videos/${String(L.n).padStart(2, "0")}.mp4?r=${tries}`; v.load(); v.addEventListener("loadedmetadata", () => { v.currentTime = at; if (go && box.hidden) v.play().catch(() => {}); }, { once: true }); }, 400); return; }
    if ($("#vpick")) return;
    const nn = String(L.n).padStart(2, "0");
    if (!$("#stop")) return; $("#stop").insertAdjacentHTML("afterend", `<div class="panel" id="vpick" style="margin-top:12px"><b>لم يفتح الفيديو تلقائيا على هذا الجهاز.</b>
      <p class="small" style="margin:4px 0 10px">اضغط الزر واختر الملف <span class="m">${nn}.mp4</span> من مجلد <span class="m">videos</span>.</p>
      <label class="btn acc" style="cursor:pointer">اختر فيديو الدرس<input type="file" accept="video/mp4,video/*" hidden></label></div>`);
    $("#vpick input").onchange = e => { const f = e.target.files[0]; if (!f) return; v.src = URL.createObjectURL(f); v.load(); $("#vpick").remove(); };
  });
  function markWatched() { if (st.video) return; st.video = true; save(); addXP(30); toast("شاهدت الفيديو كاملا: $+30$"); refreshTicks(L.n); }
  document.querySelectorAll(".stoplist button").forEach(b => b.onclick = () => { v.pause(); showStop(+b.dataset.s, false); });
  function showStop(i, auto) {
    v.pause();
    try { if (document.fullscreenElement) document.exitFullscreen(); if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); } catch (e) {}
    const [, q, opts, a] = L.stops[i];
    const order = shuffle(opts.map((o, k) => k));
    box.hidden = false;
    if (innerWidth <= 700) setTimeout(() => box.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
    box.innerHTML = `<div class="q"><span class="tag">أوقف الفيديو وفكر</span><div class="qtext">${M(q)}</div>
      <div class="opts">${order.map(k => `<button class="opt" data-k="${k}">${M(opts[k])}</button>`).join("")}</div>
      <div id="sfb"></div></div>`;
    box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k === a;
      beep(ok);
      if (ok) {
        box.querySelectorAll(".opt").forEach(x => x.disabled = true);
        b.classList.add("ok");
        if (!st.stops[i]) { st.stops[i] = 1; S.stopsOK++; save(); addXP(10); }
        $("#sfb").innerHTML = `<div class="fb ok">إجابة صحيحة! ${auto ? "" : ""}</div><div class="row" style="margin-top:10px"><button class="btn acc" id="go">${auto ? "أكمل الفيديو" : "إغلاق"}</button></div>`;
        $("#go").onclick = () => { box.hidden = true; const sb = document.querySelector(`.stoplist [data-s="${i}"]`); if (sb) { sb.classList.add("ok"); sb.innerHTML = `✓ السؤال ${i + 1} · <span class="m">${L.stops[i][0]}</span>`; } if (auto) v.play().catch(() => {}); };
        $("#go").focus();
      } else {
        b.classList.add("bad", "shake"); b.disabled = true;
        $("#sfb").innerHTML = `<div class="fb bad">ليس هذا. فكر مرة أخرى، أو أعد المقطع.</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="rw">أعد آخر $30$ ثانية</button></div>`;
        $("#rw").innerHTML = M("أعد آخر $30$ ثانية");
        $("#rw").onclick = () => { box.hidden = true; asked[i] = 0; v.currentTime = Math.max(0, L.stops[i][4] - 30); v.play().catch(() => {}); };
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
    <div class="panel"><h2>ماذا اكتشفنا؟</h2><ol class="pts">${L.pts.map(p => `<li><span>${M(p)}</span></li>`).join("")}</ol>
    <p class="note">${M(L.hist)}</p></div>
    <div><div class="panel"><h2>الفكرة المحورية</h2><div class="formula">${L.f.split(/\s+،\s+/).map(x => `<div>${M(x)}</div>`).join("")}</div>
    <p class="small" style="margin-bottom:0">استعملنا القاعدة في الموقف أولا، ثم جاءت هنا تلخيصا.</p></div>
    <div class="panel"><h2>بطاقة سريعة</h2>${L.pairs.slice(0, 4).map(p => `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:6px 0"><span>${M(p[0])}</span><b>${M(p[1])}</b></div>`).join("")}</div></div>
  </div>
  <div class="panel"><h2>كلمات الدرس</h2><p class="small">اضغط على السماعة لتسمع النطق، ثم كرر بصوت مسموع.</p><div class="voc">${L.voc.map((x, i) => `<div>${SAY(L.n, i)}<b class="m">${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div></div>
  <div class="panel"><h2>جمل للاستماع</h2><div class="voc wide">${L.dit.map((x, i) => `<div>${SAY(L.n, L.voc.length + i)}<span class="tx"><b class="frl" dir="ltr" lang="en">${esc(x[0])}</b><span>${esc(x[1])}</span></span></div>`).join("")}</div></div>
  ${nextBtn(L, "ex", "إلى التمارين")}`;
  bindNext(L); refreshTicks(L.n);
}

/* التمارين: أقسام متدرجة */
const SECS = [["ex", "تمارين أساسية"], ["num", "تدريب متجدد"], ["hard", "أسئلة صعبة"], ["xhard", "أسئلة صعبة جدا"], ["wr", "أسئلة مكتوبة"], ["past", "امتحانات سابقة"], ["bank", "بنك الأسئلة"]];
let curSec = "ex";
const PAGE = 16;
/* سؤال مكتوب: يكتب الطالب ثم يكشف الإجابة النموذجية ويقيم نفسه */
const wrBox = ([q, , ], i, done) => `<div class="panel wr" data-w="${i}"><div class="row" style="justify-content:space-between"><b class="small">سؤال مكتوب ${i + 1}</b><span class="small dn" style="color:var(--ok)">${done ? "✓ راجعته" : ""}</span></div><div class="qtext">${M(q)}</div>
  <textarea dir="${HAS.test(q) || !/into Arabic/.test(q) ? "ltr" : "rtl"}" rows="5" spellcheck="false" aria-label="اكتب إجابتك"></textarea><div class="row" style="margin-top:10px"><button class="btn acc" data-a="show">قارن بالإجابة النموذجية</button></div><div class="out" aria-live="polite"></div></div>`;
function bindWr(list, keep, win, old) {
  document.querySelectorAll(".wr").forEach(box => {
    const i = +box.dataset.w, [, a, tip] = list[i], t = box.querySelector("textarea"); t.value = old[i] || ""; t.oninput = () => keep(i, t.value);
    box.querySelector('[data-a="show"]').onclick = () => {
      const w = t.value.trim().split(/\s+/).filter(Boolean).length;
      box.querySelector(".out").innerHTML = `${w ? `<p class="small">كتبت ${M(`$${w}$`)} كلمة.</p>` : `<p class="small">حاول أن تكتب أولا في المرة القادمة، فالكتابة هي التدريب الحقيقي.</p>`}<div class="fb hint"><b>إجابة نموذجية:</b> ${M(a)}</div><div class="trap">${M(tip)}</div>`;
      box.querySelector(".dn").textContent = "✓ راجعته"; if (w > 2) win(i);
    };
  });
}
const exList = (L, k) => L[k];
function paneEx(L) {
  const st = LS(L.n);
  const secs = SECS.filter(([k]) => !["past", "wr"].includes(k) || L[k].length);
  if (!secs.some(x => x[0] === curSec)) curSec = "ex";
  const cnt = k => k === "num" ? "" : k === "bank" ? `${Object.keys(st.bk || {}).length}/${L.bank.length}` : `${Object.keys(st[k] || {}).length}/${exList(L, k).length}`;
  $("#pane").innerHTML = `<div class="seg secs" role="group" aria-label="أقسام التمارين">${secs.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === curSec}">${t}${cnt(k) ? ` <span class="m small">${cnt(k)}</span>` : ""}</button>`).join("")}</div><div id="sec"></div>` + nextBtn(L, "games", "إلى الألعاب");
  bindNext(L);
  document.querySelectorAll(".secs button").forEach(b => b.onclick = () => { curSec = b.dataset.k; paneEx(L); });
  if (curSec === "bank") { $("#sec").innerHTML = `<div class="panel" id="bk"></div>`; return bankIntro(L); }
  if (curSec === "num") return numPane(L);
  if (curSec === "wr") { $("#sec").innerHTML = `<p class="small">اكتب إجابتك أولا، ثم قارنها بالإجابة النموذجية. قد تختلف كلماتك وتبقى إجابتك صحيحة.</p>` + L.wr.map((x, i) => wrBox(x, i, (st.wr ||= {})[i])).join(""); bindWr(L.wr, (i, t) => { st.wrt ||= {}; st.wrt[i] = t; save(); }, i => { if (!st.wr[i]) { st.wr[i] = 1; save(); addXP(20); } }, st.wrt || {}); return; }
  const list = exList(L, curSec), done = st[curSec] ||= {}, hard = curSec === "hard" || curSec === "xhard", past = curSec === "past", pts = { ex: 15, hard: 20, xhard: 30, past: 20 }[curSec];
  $("#sec").innerHTML = (past ? `<p class="small">أسئلة حقيقية من امتحانات الثانوية العامة، ومع كل سؤال سنته ودوره وحل مشروح.${list.some(x => x[5] != null) ? " اقرأ القطعة أولا ثم أجب عن أسئلتها. وهنا قطع أحدث ورقتين، وبقية القطع في صفحة الامتحانات." : ""}</p>` : "") + list.map(([q, o, a, x4, x5, dc], i) => `${past && dc != null && (!i || list[i - 1][5] !== dc) ? `<div class="panel dp" data-i="${i}" ${i >= PAGE ? "hidden" : ""}>${docHtml(DOCS[dc])}</div>` : ""}
  <div class="panel ex" data-i="${i}" ${i >= PAGE ? "hidden" : ""}>
    <div class="row" style="justify-content:space-between"><b class="small">${past ? M(x5) : `السؤال ${i + 1} من ${list.length}`}</b><span class="small dn" style="color:var(--ok)">${done[i] ? "✓ محلول" : ""}</span></div>
    <div class="qtext">${M(q)}</div>
    <div class="opts">${o.map((t, k) => `<button class="opt" data-k="${k}">${M(t)}</button>`).join("")}</div>
    <div class="row" style="margin-top:10px">${curSec === "ex" ? `<button class="btn ghost" data-a="hint">تلميح</button>` : ""}<button class="btn ghost" data-a="sol">الحل</button></div>
    <div class="out" aria-live="polite"></div>
  </div>`).join("") + (list.length > PAGE ? `<div class="row"><button class="btn" id="more"></button></div>` : "");
  if ($("#more")) { let upto = PAGE; const lab = () => { $("#more").textContent = `اعرض ${Math.min(PAGE, list.length - upto)} سؤالا آخر`; }; lab(); $("#more").onclick = () => { upto += PAGE; document.querySelectorAll("#sec [data-i]").forEach(x => { x.hidden = +x.dataset.i >= upto; }); if (upto >= list.length) $("#more").parentElement.remove(); else lab(); }; }
  document.querySelectorAll(".ex").forEach(box => {
    const i = +box.dataset.i, [, o, a, x4, x5, , alt] = list[i], out = box.querySelector(".out");
    const sol = curSec === "ex" ? x5 : x4, more = hard ? `<div class="trap"><b>الخطأ الشائع:</b> ${M(x5)}</div>` : "";
    box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const ok = +b.dataset.k === a || (past && +b.dataset.k === alt); beep(ok);
      box.querySelectorAll(".opt").forEach(x => x.classList.remove("ok", "bad"));
      if (ok) { b.classList.add("ok"); out.innerHTML = `<div class="fb ok">صحيح! ${M(sol)}</div>${more}`; if (!done[i]) { done[i] = 1; box.querySelector(".dn").textContent = "✓ محلول"; save(); addXP(pts); refreshTicks(L.n); } }
      else { b.classList.add("bad"); out.innerHTML = `<div class="fb bad">ليست صحيحة بعد. ${curSec === "ex" ? "جرب التلميح." : "أعد قراءة السؤال كلمة كلمة، ثم حاول مرة أخرى أو افتح الحل."}</div>`; box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
    });
    const h = box.querySelector('[data-a="hint"]'); if (h) h.onclick = () => out.innerHTML = `<div class="fb hint">${M(x4)}</div>`;
    box.querySelector('[data-a="sol"]').onclick = () => out.innerHTML = `<div class="fb hint"><b>الجواب:</b> ${M(o[a])}<br><b>الحل:</b> ${M(sol)}</div>${more}`;
  });
}
/* تدريب متجدد: صيغ الأفعال، واستمع واختر، واستمع واكتب، ورتب الجملة */
const PLAIN = t => t.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").replace(/\s*[.!?]+$/, "").trim();
function numPane(L) {
  const st = LS(L.n), cnt = k => `<span class="small">أنجزت من هذا النوع: ${(st.nm || {})[k] || 0}</span>`;
  const win = (k, box) => { st.nm ||= {}; st.nm[k] = (st.nm[k] || 0) + 1; save(); addXP(10); box.querySelector(".cn").innerHTML = cnt(k); };
  $("#sec").innerHTML = ["cj", "ls", "dw", "od"].map(k => `<div class="panel ex" id="d-${k}"></div>`).join("");
  const head = (t, k) => `<div class="row" style="justify-content:space-between"><b>${t}</b><span class="cn">${cnt(k)}</span></div>`;
  const cj = () => {
    const box = $("#d-cj"), [q, a, why, sj, ttl] = conj(L.n); let paid = false;
    box.innerHTML = `${head(ttl, 0)}<div class="qtext">${M(q)}</div>
      <form class="ans" dir="ltr">${sj ? `<span class="m">${sj}</span>` : ""}<input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en" aria-label="اكتب الإجابة بالإنجليزية"></form>
      <div class="row" style="margin-top:10px"><button class="btn acc" data-a="ok">تحقق</button><button class="btn ghost" data-a="sol">الحل</button><button class="btn ghost" data-a="new">سؤال آخر</button></div><div class="out" aria-live="polite"></div>`;
    const inp = box.querySelector("input"), out = box.querySelector(".out");
    const go = () => {
      let v = PLAIN(inp.value); if (!v) { out.innerHTML = `<div class="fb hint">اكتب الإجابة أولا.</div>`; return; }
      if (sj && v.startsWith(sj.toLowerCase() + " ")) v = v.slice(sj.length).trim();
      const full = v === PLAIN(a) || PLAIN(a).split("/").includes(v); beep(full);
      out.innerHTML = full ? `<div class="fb ok">صحيح! ${M(why)}</div>` : `<div class="fb bad">ليست هذه الصيغة. راجع السؤال والهجاء ثم حاول مرة أخرى.</div>`;
      if (full && !paid) { paid = true; win(0, box); }
    };
    box.querySelector("form").onsubmit = e => { e.preventDefault(); go(); };
    box.querySelector('[data-a="ok"]').onclick = go;
    box.querySelector('[data-a="sol"]').onclick = () => { paid = true; out.innerHTML = `<div class="fb hint"><b>الجواب:</b> ${M(`$${a}$`)}<br>${M(why)}</div>`; };
    box.querySelector('[data-a="new"]').onclick = cj;
  };
  const ALL = [...L.voc, ...L.dit]; let lastL = -1, lastO = -1;
  const ls = () => {
    const box = $("#d-ls"); let i; do i = Math.floor(Math.random() * ALL.length); while (i === lastL); lastL = i;
    const same = i < L.voc.length ? L.voc : L.dit, o = shuffle([ALL[i], ...shuffle(same.filter(x => x !== ALL[i] && x[1] !== ALL[i][1])).slice(0, 3)]);
    let done = false;
    box.innerHTML = `${head("استمع واختر المعنى", 1)}<div class="row" style="margin:10px 0">${SAY(L.n, i)}<span class="small">اضغط لتسمع، ويمكنك الإعادة.</span></div>
      <div class="opts">${o.map((x, k) => `<button class="opt" data-k="${k}">${M(x[1])}</button>`).join("")}</div><div class="row" style="margin-top:10px"><button class="btn ghost" data-a="new">مقطع آخر</button></div><div class="out" aria-live="polite"></div>`;
    box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const ok = o[+b.dataset.k] === ALL[i]; beep(ok); b.classList.add(ok ? "ok" : "bad");
      if (ok) { box.querySelectorAll(".opt").forEach(x => x.disabled = true); box.querySelector(".out").innerHTML = `<div class="fb ok">صحيح! ${M(`$${ALL[i][0]}$`)}</div>`; if (!done) win(1, box); } else { b.disabled = true; done = true; }
    });
    box.querySelector('[data-a="new"]').onclick = ls;
  };
  /* إملاء: يسمع الكلمة ويكتبها، ونقبلها بأداة أو بدونها */
  const BARE = t => PLAIN(t).replace(/^(to|an?|the) (?=\S)/, ""); let lastD = -1;
  const dw = () => {
    const box = $("#d-dw"); let i, paid = false; do i = Math.floor(Math.random() * L.voc.length); while (i === lastD); lastD = i;
    const [w, ar] = L.voc[i];
    box.innerHTML = `${head("استمع واكتب", 3)}<div class="row" style="margin:10px 0">${SAY(L.n, i)}<span>${M(ar)}</span></div>
      <form class="ans" dir="ltr"><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="en" aria-label="اكتب الكلمة التي سمعتها"></form>
      <div class="row" style="margin-top:10px"><button class="btn acc" data-a="ok">تحقق</button><button class="btn ghost" data-a="sol">الحل</button><button class="btn ghost" data-a="new">كلمة أخرى</button></div><div class="out" aria-live="polite"></div>`;
    const inp = box.querySelector("input"), out = box.querySelector(".out"), go = () => {
      const v = BARE(inp.value); if (!v) { out.innerHTML = `<div class="fb hint">اكتب الكلمة أولا.</div>`; return; }
      const ok = v === BARE(w); beep(ok); let k = 0; const g = BARE(w); while (k < v.length && v[k] === g[k]) k++;
      out.innerHTML = ok ? `<div class="fb ok">صحيح! ${M(`$${w}$`)}</div>` : `<div class="fb bad">${k ? `البداية صحيحة حتى ${M(`$${g.slice(0, k)}$`)}، فراجع ما بعدها.` : "استمع مرة أخرى وانتبه إلى أول حرف."}</div>`;
      if (ok && !paid) { paid = true; win(3, box); }
    };
    box.querySelector("form").onsubmit = e => { e.preventDefault(); go(); };
    box.querySelector('[data-a="ok"]').onclick = go;
    box.querySelector('[data-a="sol"]').onclick = () => { paid = true; out.innerHTML = `<div class="fb hint"><b>الجواب:</b> ${M(`$${w}$`)}</div>`; };
    box.querySelector('[data-a="new"]').onclick = dw;
  };
  const od = () => {
    const box = $("#d-od"), cut = x => x[0].split(" "), pool = L.dit.filter(x => cut(x).length > 2 && cut(x).length < 11);
    let i; do i = Math.floor(Math.random() * pool.length); while (pool.length > 1 && i === lastO); lastO = i;
    const good = cut(pool[i]); let w; do w = shuffle(good.map((t, k) => ({ t, k }))); while (w.map(x => x.t).join(" ") === good.join(" "));
    const pick = []; let paid = false;
    box.innerHTML = `${head("رتب الجملة", 2)}<div class="qtext">${M(pool[i][1])}</div><div class="line" dir="ltr" aria-live="polite"></div><div class="words" dir="ltr"></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-a="sol">الحل</button><button class="btn ghost" data-a="new">جملة أخرى</button></div><div class="out" aria-live="polite"></div>`;
    const out = box.querySelector(".out"), draw = () => {
      box.querySelector(".line").innerHTML = pick.map((x, j) => `<button data-j="${j}">${esc(x.t)}</button>`).join("") || `<span class="small" dir="rtl">اضغط على الكلمات بالترتيب</span>`;
      box.querySelector(".words").innerHTML = w.map((x, j) => pick.includes(x) ? "" : `<button data-j="${j}">${esc(x.t)}</button>`).join("");
      box.querySelectorAll(".line button").forEach(b => b.onclick = () => { pick.splice(+b.dataset.j, 1); out.innerHTML = ""; draw(); });
      box.querySelectorAll(".words button").forEach(b => b.onclick = () => {
        pick.push(w[+b.dataset.j]); draw(); if (pick.length < w.length) return;
        const ok = pick.map(x => x.t).join(" ") === good.join(" "); beep(ok);
        out.innerHTML = ok ? `<div class="fb ok">صحيح! ${SAY(L.n, L.voc.length + L.dit.indexOf(pool[i]))}</div>` : `<div class="fb bad">الترتيب ليس صحيحا. اضغط على كلمة في السطر لتعيدها.</div>`;
        if (ok && !paid) { paid = true; win(2, box); }
      });
    };
    draw();
    box.querySelector('[data-a="sol"]').onclick = () => { paid = true; out.innerHTML = `<div class="fb hint">${M(pool[i][0])}</div>`; };
    box.querySelector('[data-a="new"]').onclick = od;
  };
  cj(); ls(); dw(); od();
}

/* بنك الأسئلة التدريبية: كل أسئلة الدرس واحدا تلو الآخر مع الشرح */
function bankIntro(L) {
  const st = LS(L.n), got = Object.keys(st.bk || {}).length, N = L.bank.length;
  $("#bk").innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><div><h2 style="margin:0">بنك الأسئلة <span class="chip" style="font-size:13px;border-color:var(--acc);color:var(--acc)">تدريبي</span></h2>
    <p class="small" style="margin:6px 0 0">${N} سؤالا على هذا الدرس، لكل سؤال شرح قصير. أجبت صحيحا عن ${got} منها.</p></div>
    <div class="row"><button class="btn acc" id="bk-go">${got ? "تابع التدريب" : "ابدأ التدريب"}</button>${got ? `<button class="btn ghost" id="bk-re">من جديد</button>` : ""}</div></div>
    <div class="bar" style="margin-top:10px"><i style="width:${got / N * 100}%"></i></div>`;
  $("#bk-go").onclick = () => bankRun(L, false);
  const re = $("#bk-re"); if (re) re.onclick = () => bankRun(L, true);
}
function bankRun(L, fresh) {
  const st = LS(L.n); st.bk ||= {}; if (fresh) { st.bk = {}; save(); }
  const left = shuffle(L.bank.map((x, i) => i).filter(i => !st.bk[i]));
  const order = left.length ? left : shuffle(L.bank.map((x, i) => i));
  let j = 0, right = 0;
  const show = () => {
    if (j >= order.length) { bankIntro(L); toast(`انتهت الجولة: ${right} من ${order.length} صحيحة`); return; }
    const i = order[j], [q, o, a, e] = L.bank[i], opts = shuffle(o.map((t, k) => ({ t, ok: k === a })));
    $("#bk").innerHTML = `<div class="row" style="justify-content:space-between"><b class="small">بنك الأسئلة · تدريبي · ${j + 1} من ${order.length}</b><span class="small">صحيح: ${right}</span></div>
      <div class="bar" style="margin:8px 0 4px"><i style="width:${j / order.length * 100}%"></i></div>
      <div class="qtext">${M(q)}</div><div class="opts">${opts.map((x, k) => `<button class="opt" data-k="${k}">${M(x.t)}</button>`).join("")}</div><div id="bkfb"></div>`;
    $("#bk").querySelectorAll(".opt").forEach(btn => btn.onclick = () => {
      const ok = opts[+btn.dataset.k].ok; beep(ok);
      $("#bk").querySelectorAll(".opt").forEach((y, k) => { y.disabled = true; if (opts[k].ok) y.classList.add("ok"); });
      if (ok) { right++; if (!st.bk[i]) { st.bk[i] = 1; addXP(3); } save(); } else btn.classList.add("bad", "shake");
      $("#bkfb").innerHTML = `<div class="fb ${ok ? "ok" : "bad"}">${ok ? "صحيح!" : "الإجابة الصحيحة بالأخضر."} ${e ? M(e) : ""}</div>
        <div class="row" style="margin-top:10px"><button class="btn acc" id="bk-n">${j + 1 < order.length ? "السؤال التالي" : "إنهاء الجولة"}</button><button class="btn ghost" id="bk-x">توقف</button></div>`;
      $("#bk-n").focus();
      $("#bk-n").onclick = () => { j++; show(); };
      $("#bk-x").onclick = () => bankIntro(L);
    });
  };
  show(); $("#bk").scrollIntoView({ block: "nearest" });
}

/* ---------- الألعاب ---------- */
const ICON_RACE = `<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="31" r="20" fill="none" stroke="currentColor" stroke-width="3"/><path d="M28 31V18" stroke="#ff4f00" stroke-width="4" stroke-linecap="round"/><rect x="23" y="4" width="10" height="5" rx="2" fill="currentColor"/></svg>`;
const ICON_MEM = `<svg viewBox="0 0 56 56" aria-hidden="true"><rect x="5" y="9" width="20" height="26" rx="4" fill="currentColor"/><rect x="31" y="21" width="20" height="26" rx="4" fill="none" stroke="#ff4f00" stroke-width="3"/><path d="M37 34h8" stroke="#ff4f00" stroke-width="3"/></svg>`;
function paneGames(L) {
  const st = LS(L.n);
  $("#pane").innerHTML = `
  <div class="gpick">
    <button class="gcard" id="g1">${ICON_RACE}<h3>سباق الستين ثانية</h3><span>أسئلة سريعة لا تتكرر. كل إجابة صحيحة متتالية تضاعف نقاطك حتى $×5$.</span><span class="small">أفضل نتيجة: $${st.speed}$</span></button>
    <button class="gcard" id="g2">${ICON_MEM}<h3>لعبة الذاكرة</h3><span>اقلب البطاقات وطابق كل بطاقة بما يناسبها بأقل عدد من المحاولات.</span><span class="small">أفضل نتيجة: ${st.mem ? `$${st.mem}$ محاولة` : "لم تلعب بعد"}</span></button>
  </div>
  <div id="arena" style="margin-top:16px"></div>
  ${nextBtn(L, "quiz", "إلى الاختبار")}`;
  document.querySelectorAll(".gcard span").forEach(s => s.innerHTML = M(s.textContent));
  bindNext(L);
  $("#g1").onclick = () => race($("#arena"), [L.n], sc => { st.played = true; if (sc > st.speed) st.speed = sc; if (sc > S.speedBest) S.speedBest = sc; save(); refreshTicks(L.n); });
  $("#g2").onclick = () => memory($("#arena"), L, mv => { st.played = true; if (!st.mem || mv < st.mem) st.mem = mv; if (!S.memBest || mv < S.memBest) S.memBest = mv; save(); refreshTicks(L.n); });
}

const RECENT = [];
/* GEN[n](mode): سؤال سريع عشوائي. "quiz" من بنك الدرس، وإلا خليط من أسئلة الدرس */
const GEN = {};
LESSONS.forEach(L => {
  GEN[L.n] = mode => {
    const pool = mode === "quiz" ? L.bank : [...L.bank, ...L.quiz, ...L.stops.map(s => [s[1], s[2], s[3]])];
    let x, t = 0; do { x = PK(pool); t++; } while (RECENT.includes(x[0]) && t < 30);
    RECENT.push(x[0]); if (RECENT.length > 12) RECENT.shift();
    return { q: x[0], e: x[3], o: x[1].map((t, k) => ({ t, ok: k === x[2] })) };
  };
});

let raceTimer;
function race(box, lessons, onEnd, isChallenge) {
  clearInterval(raceTimer);
  let score = 0, combo = 0, left = 60, right = 0, total = 0;
  box.innerHTML = `<div class="arena"><div class="hud"><span class="chip">النقاط <b id="rs">0</b></span><span class="chip">صحيح <b id="rr">0</b></span><span class="sp"></span><span class="combo" id="rc"></span><span class="chip"><b id="rt">60</b> ث</span></div>
    <div class="timer"><i id="rbar" style="width:100%"></i></div><div class="gq" id="rq"></div><div class="gopts" id="ro"></div></div>`;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  const ask = () => {
    const n = lessons[Math.floor(Math.random() * lessons.length)], g = GEN[n]();
    $("#rq").innerHTML = (isChallenge ? `<span class="small">الدرس ${n}</span><br>` : "") + M(g.q);
    $("#ro").innerHTML = shuffle(g.o).map(o => `<button class="opt" data-ok="${o.ok ? 1 : 0}">${M(o.t)}</button>`).join("");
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
      box.innerHTML = `<div class="arena end"><div class="small">انتهى الوقت!</div><div class="big">${score}</div><div>${right} إجابة صحيحة من ${total}</div>
        ${best ? `<p style="color:var(--acc);font-weight:600">رقم قياسي جديد!</p>` : `<p class="small">أفضل نتيجة لك: ${prevBest}</p>`}
        <p class="small">${M(`كسبت $+${xp}$ نقطة`)}</p>
        <div class="result"><button class="btn acc" id="again">العب مرة أخرى</button></div></div>`;
      $("#again").onclick = () => race(box, lessons, onEnd, isChallenge);
    }
  }, 1000);
}

function memory(box, L, onEnd) {
  clearInterval(raceTimer);
  const cards = shuffle(L.pairs.flatMap((p, i) => [{ i, t: p[0] }, { i, t: p[1] }]));
  let open = [], got = 0, moves = 0, lock = false;
  const t0 = Date.now();
  box.innerHTML = `<div class="arena"><div class="hud"><span class="chip">المحاولات <b id="mm">0</b></span><span class="chip">الأزواج <b id="mg">0</b> من 6</span></div>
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
            box.innerHTML = `<div class="arena end"><div class="small">طابقت كل الأزواج!</div><div class="big">${moves}</div><div>محاولة في ${sec} ثانية</div><p class="small">${M(`كسبت $+${xp}$ نقطة`)}</p><div class="result"><button class="btn acc" id="again">العب مرة أخرى</button></div></div>`;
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
    ...(() => { const seen = new Set(L.quiz.map(x => x[0])), out = []; let t = 0; while (out.length < 5 && t++ < 120) { const g = GEN[L.n]("quiz"); if (!seen.has(g.q)) { seen.add(g.q); out.push(g); } } return out; })()
  ]).map(x => ({ ...x, o: shuffle(x.o) }));
  let i = 0, right = 0;
  $("#pane").innerHTML = `<div class="panel" style="max-width:760px;margin-inline:auto" id="qz"></div>`;
  const show = () => {
    const x = qs[i];
    $("#qz").innerHTML = `<div class="row" style="justify-content:space-between"><b class="small">السؤال ${i + 1} من ${qs.length}</b><span class="small">صحيح: ${right}</span></div>
      <div class="bar" style="margin:8px 0 4px"><i style="width:${i / qs.length * 100}%"></i></div>
      <div class="qtext">${M(x.q)}</div><div class="opts">${x.o.map((o, k) => `<button class="opt" data-k="${k}">${M(o.t)}</button>`).join("")}</div><div id="qfb"></div>`;
    $("#qz").querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const o = x.o[+b.dataset.k]; beep(o.ok);
      $("#qz").querySelectorAll(".opt").forEach((y, k) => { y.disabled = true; if (x.o[k].ok) y.classList.add("ok"); });
      if (o.ok) right++; else b.classList.add("bad", "shake");
      $("#qfb").innerHTML = `<div class="fb ${o.ok ? "ok" : "bad"}">${o.ok ? "أحسنت!" : "الإجابة الصحيحة معلمة بالأخضر."}${x.e ? " " + M(x.e) : ""}</div><div class="row" style="margin-top:10px"><button class="btn acc" id="qn">${i + 1 < qs.length ? "السؤال التالي" : "النتيجة"}</button></div>`;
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
    const nx = NEXT(L.n);
    $("#qz").innerHTML = `<div class="end"><div class="small">نتيجتك</div><div class="big"><span dir="ltr">${right} / ${qs.length}</span></div><div style="font-size:34px">${STAR(stars)}</div>
      <p>${stars === 3 ? "ممتاز! أتقنت الدرس." : stars === 2 ? "جيد جدا! حاول مرة أخرى للنجمة الثالثة." : stars === 1 ? "بداية طيبة. راجع الخلاصة ثم أعد المحاولة." : "راجع الفيديو والخلاصة، ثم جرب مرة أخرى."}</p>
      ${stars > prev ? `<p style="color:var(--acc);font-weight:600">نجوم جديدة!</p>` : ""}
      <div class="result"><button class="btn ghost" id="qa">أعد الاختبار</button>${nx ? `<a class="btn acc" href="#lesson-${nx.n}">الدرس التالي: ${M(nx.title)}</a>` : `<a class="btn acc" href="#home">العودة إلى الدروس</a>`}</div></div>`;
    $("#qa").onclick = () => paneQuiz(L);
    refreshTicks(L.n);
    if (nx) curTabNext = true;
  };
  show();
}
let curTabNext = false;

/* ---------- التحدي الشامل ---------- */
function challenge() {
  $("#view").innerHTML = `<section class="lhead"><div class="wrap" style="padding-bottom:18px"><a class="crumb" href="#home">→ الرجوع إلى الدروس</a><h1>التحدي الشامل</h1><p class="hook">اختر الوحدات، ثم أجب أكبر عدد من الأسئلة في ستين ثانية. أفضل نتيجة: ${S.chBest}</p></div></section>
  <div class="wrap pane"><div class="panel"><div class="row" id="units">${UNITS.map(u => `<label class="chip" style="border-color:var(--line);color:var(--ink);min-height:44px;cursor:pointer"><input type="checkbox" id="u-${u.id}" value="${u.id}" checked> ${u.name}</label>`).join("")}</div>
  <div class="row" style="margin-top:14px"><button class="btn acc" id="go">ابدأ</button></div></div><div id="arena"></div></div>`;
  $("#go").onclick = () => {
    const ls = UNITS.filter(u => $("#u-" + u.id).checked).flatMap(u => u.lessons);
    if (!ls.length) return toast("اختر وحدة واحدة على الأقل");
    race($("#arena"), ls, sc => { if (sc > S.chBest) S.chBest = sc; if (sc > S.speedBest) S.speedBest = sc; save(); }, true);
  };
}

/* ---------- الامتحانات: الحقيقية كما هي، والنماذج التدريبية من أسئلتنا ---------- */
let examTimer;
const REAL = PAPERS.filter(p => !p.trial), TRIAL = PAPERS.filter(p => p.trial), EXN = MODELS.length;
const PAPER = id => [...PAPERS, ...MODELS].find(p => p.id === id), good = (x, k) => k != null && k === x.a;
const PART = { V: "المفردات", D: "القطع", G: "القواعد والكتابة", T: "الترجمة" };
function examHome() {
  let run = S.exrun; if (run && !PAPER(run.k)) run = S.exrun = null;
  const cards = (list, real) => `<div class="grid">${list.map((p, i) => { const b = (S.exams || {})[p.id]; return `<button class="card exk" data-k="${p.id}" style="text-align:start"><span class="num">${real ? p.id.slice(0, 4) : i + 1}</span><h3>${p.tag}</h3><p>${p.q.length} سؤال اختيار${p.wr ? ` و${p.wr.length} أسئلة مكتوبة` : ""}. ${b != null ? `أفضل درجة: <span class="m">${b} / ${p.q.length}</span>` : "لم تجربه بعد"}</p></button>`; }).join("")}</div>`;
  $("#view").innerHTML = `<section class="lhead"><div class="wrap" style="padding-bottom:18px"><a class="crumb" href="#home">→ الرجوع إلى الدروس</a><h1>الامتحانات</h1><p class="hook">في الورقة مفردات، وقطعتان للقراءة، وقواعد وكتابة وترقيم، وترجمة، ثم أسئلة مكتوبة. هنا أسئلة الاختيار من الأوراق السابقة بنصها. وحذفنا منها أسئلة القصة القديمة لأن القصة تغيرت، وأسئلة قليلة لها أكثر من إجابة محتملة.</p></div></section>
  <div class="wrap pane">${run ? `<div class="panel" style="border:2px solid var(--acc)"><b>لديك امتحان لم يكتمل: ${PAPER(run.k).tag}</b><p class="small">أجبت عن ${Object.keys(run.a).length} من ${PAPER(run.k).q.length} سؤالا.</p><div class="row"><button class="btn acc" id="exc">أكمل الامتحان</button></div></div>` : ""}
  <h2>امتحانات السنوات السابقة</h2><p class="small">أسئلة حقيقية بنصها من امتحانات الثانوية العامة.</p>${cards(REAL, true)}
  <h2 style="margin-top:28px">نماذج تجريبية سابقة</h2><p class="small">نماذج وامتحانات تجريبية نشرت قبل امتحانات تلك السنوات.</p>${cards(TRIAL, true)}
  <h2 style="margin-top:28px">نماذج من تأليفنا</h2><p class="small">على شكل ورقة 2026، ومعها أسئلة مكتوبة على الترجمة والقصة والفقرة.</p>${cards(MODELS)}</div>`;
  if ($("#exc")) $("#exc").onclick = () => examRun();
  document.querySelectorAll(".exk").forEach(b => b.onclick = () => {
    const k = b.dataset.k, go = () => { closeDlg(); S.exrun = { k, a: {}, i: 0, t: PAPER(k).q.length * 150 }; save(); examRun(); };
    if (S.exrun && Object.keys(S.exrun.a).length) { openDlg(`<h2>بدء امتحان جديد</h2><p>لديك امتحان لم يكتمل (${PAPER(S.exrun.k).tag}). إذا بدأت امتحانا جديدا فستفقد إجاباته.</p><div class="row"><button class="btn acc" id="ey">ابدأ الجديد</button><button class="btn ghost" id="en">تراجع</button></div>`); $("#ey").onclick = go; $("#en").onclick = closeDlg; }
    else go();
  });
}
const clk = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
function examRun() {
  const R0 = S.exrun, P = PAPER(R0.k), Q = P.q; clearInterval(examTimer);
  const on = i => R0.a[i] != null;
  const show = () => {
    const x = Q[R0.i];
    $("#view").innerHTML = `<div class="wrap pane"><div class="panel" style="max-width:820px;margin-inline:auto">
      <div class="row" style="justify-content:space-between"><b>${P.tag}</b><span class="m" id="ext">${clk(R0.t)}</span></div>
      <div class="bar" style="margin:8px 0 10px"><i style="width:${Object.keys(R0.a).length / Q.length * 100}%"></i></div>
      ${x.d != null ? docHtml(DOCS[x.d]) : ""}
      <span class="small">السؤال ${R0.i + 1} من ${Q.length} · ${PART[x.k]}</span><div class="qtext">${M(x.q)}</div>
      <div class="opts">${x.o.map((t, k) => `<button class="opt ${R0.a[R0.i] === k ? "sel" : ""}" aria-pressed="${R0.a[R0.i] === k}" data-k="${k}">${M(t)}</button>`).join("")}</div>
      <div class="row" style="margin-top:16px;justify-content:space-between"><button class="btn ghost" id="xp0" ${R0.i ? "" : "disabled"}>السابق</button>${R0.i + 1 < Q.length ? `<button class="btn acc" id="xn0">التالي</button>` : ""}<button class="btn" id="xf0">إنهاء وتصحيح</button></div>
      <h3 style="margin:18px 0 8px;font-size:16px">كل الأسئلة</h3><div class="qmap">${Q.map((_, i) => `<button data-i="${i}" class="${on(i) ? "on" : ""} ${i === R0.i ? "cur" : ""}" aria-label="السؤال ${i + 1}">${i + 1}</button>`).join("")}</div></div></div>`;
    document.querySelectorAll(".pane .opt").forEach(b => b.onclick = () => { R0.a[R0.i] = +b.dataset.k; save(); const d = document.querySelector(".pane .doc")?.scrollTop, y = scrollY; show(); scrollTo(0, y); const e = document.querySelector(".pane .doc"); if (e && d) e.scrollTop = d; });
    const mv = i => { const same = Q[i].d != null && Q[i].d === Q[R0.i].d, y = scrollY; R0.i = i; save(); show(); scrollTo({ top: same ? y : 0 }); };
    $("#xp0").onclick = () => mv(R0.i - 1); if ($("#xn0")) $("#xn0").onclick = () => mv(R0.i + 1);
    document.querySelectorAll(".qmap button").forEach(b => b.onclick = () => mv(+b.dataset.i));
    $("#xf0").onclick = () => { const left = Q.length - Object.keys(R0.a).length; if (!left) return examEnd(P); openDlg(`<h2>إنهاء الامتحان</h2><p>عدد الأسئلة التي لم تجب عنها: ${left}. هل تريد التصحيح الآن؟</p><div class="row"><button class="btn acc" id="ey">صحح الآن</button><button class="btn ghost" id="en">أكمل الحل</button></div>`); $("#ey").onclick = () => { closeDlg(); examEnd(P); }; $("#en").onclick = closeDlg; };
  };
  show();
  examTimer = setInterval(() => { if (!$("#ext")) return clearInterval(examTimer); R0.t = Math.max(0, R0.t - 1); $("#ext").textContent = clk(R0.t); if (R0.t % 10 === 0) save(); if (!R0.t) { clearInterval(examTimer); toast("انتهى الزمن المقترح. يمكنك أن تكمل ثم تصحح."); } }, 1000);
}
function examEnd(P) {
  clearInterval(examTimer);
  const R0 = S.exrun, Q = P.q, ok = Q.map((x, i) => good(x, R0.a[i])), sc = ok.filter(Boolean).length;
  S.exams ||= {}; const best = S.exams[P.id]; if (best == null || sc > best) S.exams[P.id] = sc;
  S.exrun = null; save(); addXP(sc * 4); const pc = sc / Q.length; if (pc >= .76) confetti();
  $("#view").innerHTML = `<div class="wrap pane"><div class="panel end"><div class="small">درجتك في ${P.tag}</div><div class="big"><span dir="ltr">${sc} / ${Q.length}</span></div><p>${pc >= .92 ? "ممتاز!" : pc >= .76 ? "جيد جدا." : pc >= .5 ? "نجحت، وراجع القسم الأقل درجة." : "راجع الدروس ثم أعد المحاولة."}</p>
    <div class="row" style="justify-content:center"><a class="btn acc" href="#exam" id="exb">كل الامتحانات</a></div></div>
    ${P.wr ? `<h2 style="margin:20px 0 10px">الأسئلة المكتوبة</h2><p class="small">اكتب إجابتك، ثم قارنها بالإجابة النموذجية.</p>${P.wr.map((x, i) => wrBox(x, i, false)).join("")}` : ""}
    <div class="panel"><h2>درجاتك في كل قسم</h2>${Object.keys(PART).map(k => { let g = 0, t = 0; Q.forEach((x, i) => { if (x.k === k) { t++; if (ok[i]) g++; } }); return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${PART[k]}</span><span class="m">${g} / ${t}</span></div><div class="bar"><i style="width:${g / t * 100}%"></i></div></div>`; }).join("")}</div>
    <h2 style="margin:20px 0 10px">مراجعة الإجابات</h2>${Q.map((x, i) => `${x.d != null && (!i || Q[i - 1].d !== x.d) ? `<details class="panel rv"><summary><b>نص القطعة</b></summary>${docHtml(DOCS[x.d])}</details>` : ""}<details class="panel rv" ${ok[i] ? "" : "open"}><summary><b style="color:var(--${ok[i] ? "ok" : "bad"})">${ok[i] ? "✓" : "✗"} السؤال ${i + 1}</b> <span class="small">${PART[x.k]}</span></summary><div class="qtext">${M(x.q)}</div>
      ${ok[i] ? "" : `<div style="margin:4px 0">إجابتك: ${R0.a[i] == null ? "لم تجب" : M(x.o[R0.a[i]])}</div>`}<div style="margin:4px 0"><b>الجواب:</b> ${M(x.o[x.a])}</div>${x.s ? `<p style="margin:4px 0"><b>الحل:</b> ${M(x.s)}</p>` : ""}<a class="rvl small" href="#lesson-${x.n}">راجع الدرس ${x.n}: ${M(LESSON(x.n).title)}</a></details>`).join("")}</div>`;
  if (P.wr) bindWr(P.wr, () => {}, () => addXP(20), {});
  $("#exb").onclick = e => { if (location.hash === "#exam") { e.preventDefault(); examHome(); scrollTo({ top: 0 }); } };
  scrollTo({ top: 0 });
}

/* ---------- التوجيه ---------- */
const TRAIL = [];
function route() {
  clearInterval(raceTimer); clearInterval(examTimer);
  const h = location.hash.slice(1);
  if (TRAIL.at(-1) !== (h || "home")) TRAIL.push(h || "home");
  if (TRAIL.length > 50) TRAIL.shift();
  const m = h.match(/^lesson-(\d+)$/);
  if (m) { const n = +m[1]; if (S._lastRoute !== h) { curTab = "video"; curSec = "ex"; } S._lastRoute = h; lesson(n); }
  else if (h === "challenge") { S._lastRoute = h; challenge(); }
  else if (h === "exam") { S._lastRoute = h; examHome(); }
  else if (h === "about") { S._lastRoute = h; about(); }
  else { S._lastRoute = h; home(); }
  scrollTo({ top: 0 });
  const cur = m ? "" : (h || "home");
  document.querySelectorAll(".nav [data-nav]").forEach(a => a.classList.toggle("cur", a.dataset.nav === cur));
}
addEventListener("hashchange", route);

/* ---------- الإعدادات: الخلفية والخط وحجمه ---------- */
const BGS = [["auto", "تلقائي", "linear-gradient(90deg,#fff 50%,#111 50%)"], ["white", "أبيض", "#ffffff"], ["alu", "ألومنيوم", "#e9ebee"], ["warm", "دافئ", "#f5efe6"], ["mint", "نعناعي", "#e8f3ee"], ["dark", "داكن", "#111213"], ["navy", "ليلي أزرق", "#0d1b2a"]];
const FONTS = [["plex", "بلكس", '"IBM Plex Sans Arabic"', '"Cairo"'], ["cairo", "القاهرة", '"Cairo"', '"Cairo"'], ["tajawal", "تجول", '"Tajawal"', '"Tajawal"'], ["almarai", "المراعي", '"Almarai"', '"Almarai"'], ["naskh", "النسخ", '"Noto Naskh Arabic"', '"Noto Naskh Arabic"']];
const SIZES = [[15, "صغير"], [17, "متوسط"], [19, "كبير"], [21, "كبير جدا"]];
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
  openDlg(`<div class="row" style="justify-content:space-between"><h2>الإعدادات</h2><button class="btn ghost" id="dx" aria-label="إغلاق" style="min-height:44px;padding:2px 14px">إغلاق ×</button></div>
    <p class="small" style="margin:0">تحفظ اختياراتك تلقائيا في هذا الجهاز.</p>
    <h3>لون الخلفية</h3>${seg("bg", BGS, x => `<span class="sw" style="background:${x[2]}"></span>${x[1]}`)}
    <h3>نوع الخط</h3>${seg("font", FONTS, x => `<span style="font-family:${x[2].replace(/"/g, "'")}">${x[1]}</span>`)}
    <h3>حجم الخط</h3>${seg("size", SIZES, x => `<span style="font-size:${x[0] - 2}px">${x[1]}</span>`)}
    <h3>الأصوات</h3><div class="seg" data-k="sound"><button data-v="1" aria-pressed="${!!S.sound}">مفعلة</button><button data-v="0" aria-pressed="${!S.sound}">مطفأة</button></div>
    ${OFF.sw ? `<h3>العمل دون إنترنت</h3><p class="small" style="margin:0 0 8px">يحفظ كل فيديو تشاهده تلقائيا. ولحفظ الدروس كلها مرة واحدة اضغط هنا وأنت متصل (نحو ${M("$85 MB$")}).</p>
    <div class="row"><button class="btn" id="dl">نزل كل الدروس</button><span class="small" id="dlp">${OFF.done ? "✓ الدروس كلها محفوظة" : ""}</span></div>` : ""}
    ${OFF.prompt ? `<div class="row" style="margin-top:10px"><button class="btn acc" id="inst">ثبت التطبيق على الشاشة الرئيسية</button></div>` : ""}
    <div class="preview">معاينة: وراء كل قاعدة موقف حقيقي. ${M("$Practice makes perfect.$")}</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="dr">الإعدادات الأصلية</button></div>`);
  dlg.querySelectorAll(".seg button").forEach(b => b.onclick = () => {
    const k = b.parentElement.dataset.k, v = b.dataset.v;
    if (k === "sound") S.sound = v === "1"; else t[k] = k === "size" ? +v : v;
    b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    save(); applySet(); if (k === "sound" && S.sound) beep(true);
  });
  $("#dx").onclick = closeDlg;
  if ($("#dl")) $("#dl").onclick = () => { navigator.serviceWorker.controller?.postMessage("cache-all"); GC("download-all", "تنزيل كل الدروس", true); $("#dlp").textContent = "جار التنزيل…"; };
  if ($("#inst")) $("#inst").onclick = async () => { OFF.prompt.prompt(); await OFF.prompt.userChoice.catch(() => {}); OFF.prompt = null; settings(); };
  $("#dr").onclick = () => { S.set = { bg: "auto", font: "plex", size: 17 }; S.sound = true; save(); applySet(); settings(); };
}
function exitApp() {
  openDlg(`<h2>الخروج من البرنامج</h2><p>تقدمك ونقاطك محفوظة، وستجدها كما هي عند عودتك.</p>
    <div class="row"><button class="btn acc" id="ey">خروج</button><button class="btn ghost" id="en">البقاء</button></div>`);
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
        ? (/iphone|ipad/i.test(navigator.userAgent) ? "اسحب من أسفل الشاشة إلى أعلى، ثم اسحب التطبيق إلى أعلى لإغلاقه." : "اضغط زر الرجوع في هاتفك، أو افتح قائمة التطبيقات المفتوحة واسحب التطبيق لإغلاقه.")
        : framed ? "البرنامج مفتوح داخل صفحة أخرى، فأغلق تلك الصفحة أو علامة التبويب."
        : touch ? "المتصفح لا يسمح للصفحة بإغلاق نفسها. أغلق علامة التبويب من زر التبويبات في المتصفح."
        : `المتصفح لا يسمح للصفحة بإغلاق نفسها. اضغط ${M("$Ctrl + W$")} أو زر × على علامة التبويب.`;
      if (standalone && history.length > 1) { try { history.go(-(history.length - 1)); } catch (e) {} }
      $("#view").innerHTML = `<div class="bye"><div><h1>إلى اللقاء!</h1><p>حفظ تقدمك، وأوقف الفيديو والألعاب.</p>
        <div class="panel" style="text-align:start;max-width:520px;margin:14px auto"><b>لإغلاق البرنامج تماما:</b><p style="margin:6px 0 0">${how}</p></div>
        <p class="small">${M(`معك $${S.xp}$ نقطة و $${LESSONS.reduce((a, l) => a + (S.L[l.n]?.stars || 0), 0)}$ نجمة`)}</p>
        <div class="row" style="justify-content:center"><button class="btn" id="again-close">أغلق النافذة</button><a class="btn acc" href="#home" id="back">العودة إلى البرنامج</a></div></div></div>`;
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
  $("#view").innerHTML = `<section class="lhead"><div class="wrap" style="padding-bottom:18px"><a class="crumb" href="#home">→ الرجوع إلى الدروس</a><h1>حول البرنامج</h1>
    <p class="hook">«لغة إنجليزية ثالثة ثانوي»: اللغة الإنجليزية للصف الثالث الثانوي، من مواقف حقيقية.</p></div></section>
  <div class="wrap pane about"><div class="two">
    <div>
      <div class="panel"><h2>الفكرة</h2><p>لا يتعلم أحد لغة بحفظ الجداول. يتعلمها حين يحتاج إليها: يريد أن ينقل خبرا، أو يعتذر، أو يقنع غيره برأيه. لذلك يبدأ كل درس هنا بموقف تعيشه سلمى وعمر، المتدربان في مجلة شبابية بالإنجليزية، ثم نكتشف القاعدة من حاجتهما إليها.</p></div>
      <div class="panel"><h2>كيف تستخدمه؟</h2><ol class="pts">
        <li><span><b>الفيديو:</b> يتوقف وحده عند كل سؤال، ففكر وأجب ثم أكمل.</span></li>
        <li><span><b>الخلاصة:</b> القاعدة في سطور، وكلمات الدرس وجمله مع النطق.</span></li>
        <li><span><b>التمارين:</b> تمارين أساسية، وتدريب يتجدد كل مرة على صيغ الأفعال والاستماع والإملاء وترتيب الجمل، وأسئلة صعبة وصعبة جدا مع شرح الخطأ الشائع، وأسئلة مكتوبة بإجابات نموذجية، وبنك أسئلة.</span></li>
        <li><span><b>الألعاب:</b> سباق الستين ثانية، ولعبة الذاكرة.</span></li>
        <li><span><b>الاختبار:</b> عشرة أسئلة، وتحصل على نجمة إلى ثلاث نجوم.</span></li>
      <li><span><b>الامتحانات:</b> ${REAL.length} امتحانا حقيقيا، و${TRIAL.length} نماذج تجريبية سابقة، و${EXN} نماذج من تأليفنا، مع التصحيح والحلول.</span></li></ol></div>
    </div>
    <div>
      <div class="panel"><h2>المحتوى</h2><ul>${UNITS.map(u => `<li><b>${u.name}:</b> ${u.lessons.map(n => M(LESSON(n).title)).join("، ")}</li>`).join("")}</ul></div>
      <div class="panel"><h2>الأدوات</h2><ul>
        <li>أيقونات التنقل: رجوع، والرئيسية، والتحدي، والإعدادات، وحول، وخروج. وفي كل درس زرا «الدرس السابق» و«الدرس التالي».</li>
        <li>من الإعدادات تختار لون الخلفية، ونوع الخط، وحجمه، وتشغل الأصوات أو تطفئها.</li>
        <li>يحفظ تقدمك وإعداداتك في هذا المتصفح فقط.</li>
      </ul><div class="row" style="margin-top:12px"><button class="btn" id="ab-set">افتح الإعدادات</button><a class="btn acc" href="#home">ابدأ التعلم</a></div></div>
      <div class="panel" style="border:2px solid var(--acc)"><h2>تصميم البرنامج وتنفيذه</h2>
        <p style="margin:0;font-size:1.15em;font-weight:600">سعيد محمد مصطفى</p>
        <p style="margin:0">الشركة: <span class="m" style="font-family:Cairo;font-weight:800;letter-spacing:1px">EGYPTALUM</span></p></div>
      <p class="small">الإصدار ${M("$1.0$")} · منهج الثانوية العامة، اللغة الإنجليزية.</p>
    </div>
  </div></div>`;
  $("#ab-set").onclick = settings;
}
applySet();

/* ---------- نسخة الهاتف: التثبيت والعمل دون إنترنت ---------- */
const OFF = { sw: false, prompt: null, done: S.allCached === "v2" };
try {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/claude\.ai|claudeusercontent/.test(location.hostname)) {
    navigator.serviceWorker.register("sw.js").then(() => { OFF.sw = true; }).catch(() => {});
    navigator.serviceWorker.addEventListener("message", e => {
      const n = e.data?.cached; if (!n) return;
      const el = $("#dlp"); if (el) el.innerHTML = n < NL ? M(`جار التنزيل: $${n} / ${NL}$`) : "✓ الدروس كلها محفوظة";
      if (n === NL) { S.allCached = "v2"; OFF.done = true; save(); toast("حفظت الدروس كلها للعمل دون إنترنت"); }
    });
  }
} catch (e) {}
function isStandalone() { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; }
function installHelp() {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    if (/crios|fxios|edgios/i.test(ua)) return "افتح هذا الرابط في متصفح Safari، ثم اضغط زر المشاركة (مربع يخرج منه سهم) واختر «إضافة إلى الشاشة الرئيسية».";
    return "اضغط زر المشاركة (مربع يخرج منه سهم) أسفل الشاشة، ثم اختر «إضافة إلى الشاشة الرئيسية»، ثم «إضافة».";
  }
  if (/samsungbrowser/i.test(ua)) return "اضغط زر القائمة (ثلاثة خطوط) أسفل الشاشة، ثم «إضافة صفحة إلى»، ثم «الشاشة الرئيسية».";
  if (/firefox/i.test(ua)) return "اضغط زر القائمة (ثلاث نقاط)، ثم اختر «تثبيت» أو «إضافة إلى الشاشة الرئيسية».";
  if (/android/i.test(ua)) return "في Chrome: اضغط النقاط الثلاث أعلى الشاشة، ثم اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق». وإذا كان المتصفح داخل تطبيق آخر (مثل فيسبوك أو واتساب) فافتح الرابط في Chrome أولا.";
  return "في Chrome أو Edge على الحاسوب: اضغط أيقونة التثبيت في آخر شريط العنوان، أو من القائمة اختر «تثبيت لغة إنجليزية ثالثة ثانوي».";
}
function installBar() {
  const el = $("#installbar"); if (!el) return;
  let framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
  if (isStandalone() || framed || location.protocol === "file:") { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="panel" style="margin:16px 0 0;border:2px solid var(--acc)"><b>ثبت البرنامج على جهازك</b>
    <p class="small" style="margin:4px 0 10px">يفتح من أيقونة على الشاشة الرئيسية، ويعمل دون إنترنت.</p>
    ${OFF.prompt ? `<button class="btn acc" id="inst2">ثبت الآن</button>` : `<p style="margin:0">${installHelp()}</p>`}</div>`;
  if ($("#inst2")) $("#inst2").onclick = async () => { const pr = OFF.prompt; if (!pr) return; pr.prompt(); const r = await pr.userChoice.catch(() => ({})); OFF.prompt = null; if (r.outcome === "accepted") toast("ثبت البرنامج"); installBar(); };
}
addEventListener("beforeinstallprompt", e => { e.preventDefault(); OFF.prompt = e; installBar(); });
addEventListener("appinstalled", () => { OFF.prompt = null; installBar(); toast("ثبت البرنامج على جهازك"); });
/* نافذة التثبيت: تفتح عند الوصول من زر «ثبّت على جهازك» في صفحة التطبيقات (?install) */
if (new URLSearchParams(location.search).has("install") && !((() => { try { return window.top !== window; } catch (e) { return true; } })() || isStandalone() || location.protocol === "file:")) {
  const U = location.origin + location.pathname + "?install", D = document.createElement("dialog"); let ok = false;
  D.setAttribute("aria-label", "ثبت تطبيق اللغة الإنجليزية على جهازك"); D.style.cssText = "border:0;border-radius:20px;padding:22px 18px;width:min(460px,calc(100vw - 24px));background:var(--card);color:var(--ink);text-align:center;box-shadow:0 30px 80px #0007";
  const BT = "display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin-top:12px;padding:8px 16px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;";
  const away = /FBAN|FBAV|Instagram|WhatsApp|; wv\)/i.test(navigator.userAgent) || (/iphone|ipad|ipod/i.test(navigator.userAgent) && /crios|fxios|edgios/i.test(navigator.userAgent));
  const paint = () => {
    D.innerHTML = `<img src="icon-192.png" alt="" width="76" height="76" style="border-radius:18px"><h2 style="margin:8px 0 4px;font-size:22px;line-height:1.4">ثبت تطبيق اللغة الإنجليزية على جهازك</h2><p style="margin:0 0 6px;color:var(--mute,var(--soft))">تطبيق مجاني، يفتح من أيقونة على جهازك ويعمل دون إنترنت بعد تنزيل الدروس.</p>`
      + (ok ? `<p role="status" style="margin:12px 0 0;font-weight:700">ثبت التطبيق. افتحه من أيقونته على جهازك.</p>`
        : OFF.prompt ? `<button data-i="go" style="${BT}border:0;background:var(--acc);color:#fff;font-size:18px">ثبت الآن</button>`
        : `<div style="text-align:start;border:2px solid var(--acc);border-radius:14px;padding:12px 14px;margin-top:12px"><b>خطوات التثبيت:</b><p style="margin:4px 0 0">${installHelp()}</p></div>`
          + (away ? `<button data-i="cp" style="${BT}border:0;background:var(--acc);color:#fff">انسخ الرابط</button><p dir="ltr" style="margin:6px 0 0;font-size:14px;overflow-wrap:anywhere;user-select:all">${U}</p>` : `<p style="margin:10px 0 0;font-size:15px;color:var(--mute,var(--soft))">${/iphone|ipad|ipod|macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "" : "قد يظهر هنا زر «ثبت الآن» بعد ثوان. "}وإن كان التطبيق مثبتا من قبل فافتحه من أيقونته.</p>`))
      + `<button data-i="x" style="${BT}border:2px solid var(--line);background:transparent;color:inherit">متابعة إلى التطبيق</button>`;
  };
  D.onclick = async e => {
    const a = e.target.closest("[data-i]")?.dataset.i;
    if (a === "x") D.close();
    if (a === "cp") { const b = e.target; try { await navigator.clipboard.writeText(U); b.textContent = "نسخ الرابط"; } catch (x) { getSelection().selectAllChildren(b.nextElementSibling); } }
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
const GC = (path, title, event) => { try { window.goatcounter?.count?.({ path: "english/" + path, title, event: !!event }); } catch (e) {} };
if (/github\.io$/.test(location.hostname)) {
  window.goatcounter = { no_onload: true };
  const gs = document.createElement("script"); gs.async = true; gs.src = "https://gc.zgo.at/count.js"; gs.dataset.goatcounter = "https://saeidmma.goatcounter.com/count";
  gs.onload = () => { GC(location.hash.slice(1) || "home"); if (matchMedia("(display-mode: standalone)").matches) GC("open-installed-app", "فتح التطبيق المثبت", true); };
  document.head.appendChild(gs);
  addEventListener("hashchange", () => GC(location.hash.slice(1) || "home"));
  addEventListener("appinstalled", () => GC("install", "تثبيت التطبيق", true));
}
