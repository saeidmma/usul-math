/* عامل الخدمة: يحفظ التطبيق والفيديوهات ليعمل دون إنترنت */
const V = "physics-app-v7";
const FIXED = ["05", "06"]; // فيديوهات أعيد تسجيلها: تحذف نسختها المحفوظة مرة عند تحديث الإصدار
const SHELL = ["./", "index.html", "app.js", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "fonts/Cairo.ttf", "fonts/Plex-Regular.ttf", "fonts/Plex-SemiBold.ttf", "fonts/Tajawal-Regular.ttf", "fonts/Tajawal-Bold.ttf",
  "fonts/Almarai-Regular.ttf", "fonts/Almarai-Bold.ttf", "fonts/Naskh-Regular.ttf", "fonts/Naskh-Bold.ttf"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("physics-app-") && k !== V && k !== "physics-app-videos-2").map(k => caches.delete(k)))).then(() => caches.open("physics-app-videos-2")).then(c => Promise.all(FIXED.map(f => c.delete(new URL("videos/" + f + ".mp4", self.registration.scope).href)))).then(() => self.clients.claim())); });

async function videoResponse(req) {
  const url = new URL(req.url); url.search = "";
  const cache = await caches.open("physics-app-videos-2");
  let full = await cache.match(url.href);
  if (!full) {
    try { const r = await fetch(url.href); if (r.ok && r.status === 200) { await cache.put(url.href, r.clone()); full = r; } else return r; }
    catch (e) { return new Response("", { status: 504 }); }
  }
  const range = req.headers.get("range");
  if (!range) return full;
  const buf = await full.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range); let s = m[1] ? +m[1] : 0, en = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { s = size - +m[2]; en = size - 1; }
  en = Math.min(en, size - 1);
  return new Response(buf.slice(s, en + 1), { status: 206, headers: { "Content-Type": "video/mp4", "Content-Range": `bytes ${s}-${en}/${size}`, "Content-Length": String(en - s + 1), "Accept-Ranges": "bytes" } });
}

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (u.pathname.endsWith(".mp4")) { e.respondWith(videoResponse(e.request)); return; }
  /* الصفحة والبرمجة: من الشبكة أولًا لتصل التحديثات فورًا، ومن الذاكرة عند انقطاع الإنترنت */
  if (e.request.mode === "navigate" || /\.(html|js|webmanifest)$/.test(u.pathname)) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) caches.open(V).then(c => c.put(e.request, r.clone())); return r; }).catch(() => hit || caches.match("index.html"));
    return hit || net;
  }));
});

/* تنزيل كل الفيديوهات عند الطلب */
self.addEventListener("message", async e => {
  if (e.data !== "cache-all") return;
  const cache = await caches.open("physics-app-videos-2");
  for (let i = 1; i <= 32; i++) {
    const href = new URL(`videos/${String(i).padStart(2, "0")}.mp4`, self.registration.scope).href;
    if (!(await cache.match(href))) { try { const r = await fetch(href); if (r.ok) await cache.put(href, r); } catch (err) {} }
    (await self.clients.matchAll()).forEach(c => c.postMessage({ cached: i }));
  }
});
