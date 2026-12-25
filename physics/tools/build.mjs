/* node tools/build.mjs  : يبني data.js من content/*.txt و num.js ونقاط التوقف في الفيديوهات، ويفحص الإجابات العددية */
import fs from "fs"; import path from "path"; import crypto from "crypto"; import vm from "vm";
const HERE = path.dirname(new URL(import.meta.url).pathname), LES = process.argv[2] || "/mnt/project-files/physics-videos/source/lessons";
const D = {}; let cur, last, checks = 0, bad = 0;
const rnd = q => { let b = crypto.createHash("md5").update(q).digest(), i = 0; return n => { const v = b.readUInt16LE(i % 14); i += 2; return v % n; }; };
const shuf = (q, o) => { const r = rnd(q), a = o.map((t, k) => [t, k]); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return [a.map(x => x[0]), a.findIndex(x => x[1] === 0)]; };
const need = { quiz: 5, ex: 7, bank: 6, hard: 7, xhard: 7, past: 7 };
for (const f of fs.readdirSync(HERE + "/content").sort()) for (const raw of fs.readFileSync(HERE + "/content/" + f, "utf8").split("\n")) {
  const line = raw.trim(); if (!line) continue;
  if (/[\u064B-\u0652]/.test(line)) console.log("TASHKEEL", line.slice(0, 80));
  if ((line.match(/\$/g) || []).length % 2) { console.log("ODD $", f, line.slice(0, 120)); bad++; }
  if ((line.match(/\[\[/g) || []).length !== (line.match(/\]\]/g) || []).length) { console.log("BRACKETS", line.slice(0, 120)); bad++; }
  if (line.startsWith("## ")) { cur = D[+line.slice(3)] ||= { pt: [], pair: [], quiz: [], ex: [], bank: [], hard: [], xhard: [], past: [] }; continue; }
  const i = line.indexOf(":"), k = line.slice(0, i), v = line.slice(i + 1).trim();
  if (k === "chk") { const [l, r] = v.split(" = "), a = vm.runInNewContext(l), b = +r; checks++; if (!(Math.abs(a - b) <= Math.abs(b) * 0.006 + 1e-60)) { bad++; console.log("CHK", v, "=>", a, "|", last.slice(0, 90)); } continue; }
  last = line;
  if (["hook", "f", "hist"].includes(k)) cur[k] = v;
  else if (k === "pt") cur.pt.push(v);
  else if (k === "pair") { const j = v.startsWith("$") ? v.indexOf("$", 1) + 1 : 0, m = v.indexOf(" = ", j); if (m < 0) { console.log("PAIR", v); bad++; } cur.pair.push([v.slice(0, m), v.slice(m + 3)]); }
  else if (need[k]) { const p = v.split(" | "); if (p.length !== need[k]) { bad++; console.log("FIELDS", k, p.length, line.slice(0, 100)); continue; } if (new Set(p.slice(1, 5)).size < 4) { bad++; console.log("DUP", line.slice(0, 100)); } const [o, a] = shuf(p[0], p.slice(1, 5)); cur[k].push([p[0], o, a, ...p.slice(5)]); }
  else { bad++; console.log("KEY", line.slice(0, 80)); }
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const L = [];
for (let n = 1; n <= 32; n++) {
  const d = `${LES}/${String(n).padStart(2, "0")}`, c = D[n];
  const tl = JSON.parse(fs.readFileSync(d + "/timeline.json")).tl; let S;
  const ph = `const TR=0,L=0;`; const src = fs.readFileSync(d + "/scene.js", "utf8");
  const m = src.match(/qz:\{[\s\S]*\}\s*\}\)/); S = vm.runInNewContext("({" + m[0].replace(/\}\)\s*$/, "") + "}).qz");
  const stops = tl.filter(x => x.k[0] === "q").map(x => { const [q, o, a] = S[x.k]; return [clock(Math.floor(x.start + 3 + 0.4)), q, o, a]; });
  if (stops.length !== 4) { bad++; console.log("STOPS", n); }
  if (c.pair.length !== 6 || c.quiz.length !== 5 || c.pt.length < 3) { bad++; console.log("COUNT", n, c.pair.length, c.quiz.length, c.pt.length); }
  L.push({ n, title: fs.readFileSync(d + "/title.txt", "utf8").trim(), stops, hook: c.hook, pts: c.pt, f: c.f, hist: c.hist, ex: c.ex, quiz: c.quiz, pairs: c.pair, bank: c.bank, hard: c.hard, xhard: c.xhard, past: c.past });
}
const U = [["c1", "الفصل الأول: التيار الكهربي وقانون أوم وقانونا كيرشوف", 1, 4], ["c2", "الفصل الثاني: التأثير المغناطيسي للتيار وأجهزة القياس", 5, 9], ["c3", "الفصل الثالث: الحث الكهرومغناطيسي", 10, 15], ["c4", "الفصل الرابع: دوائر التيار المتردد", 16, 19], ["c5", "الفصل الخامس: ازدواجية الموجة والجسيم", 20, 23], ["c6", "الفصل السادس: الأطياف الذرية", 24, 26], ["c7", "الفصل السابع: الليزر", 27, 28], ["c8", "الفصل الثامن: الإلكترونيات الحديثة", 29, 32]];
const units = U.map(([id, name, a, b]) => ({ id, name, lessons: Array.from({ length: b - a + 1 }, (_, i) => a + i) }));
fs.writeFileSync(HERE + "/../data.js", `/* يبنى آليا من tools/build.mjs، فلا تعدله هنا */
const UNITS = ${JSON.stringify(units)};
const LESSONS = [
${L.map(x => JSON.stringify(x)).join(",\n")}
];
const ORDER = UNITS.flatMap(u => u.lessons);
${fs.readFileSync(HERE + "/num.js", "utf8")}
${fs.readFileSync(HERE + "/figs.js", "utf8")}`);
const t = L.reduce((a, l) => a + l.bank.length + l.quiz.length + l.ex.length + l.hard.length + l.xhard.length + l.stops.length + l.past.length, 0);
console.log("questions", t, "checks", checks, "problems", bad);
