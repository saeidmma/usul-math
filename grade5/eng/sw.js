/* عامل الخدمة: يحفظ التطبيق على الجهاز ليعمل دون إنترنت. الملف مولّد من tools/web/build_web.py */
const V="g5-eng-10",A="g5-eng-audio-w5",PRE="g5-eng-",VC=PRE+"video";
const SHELL=["./", "index.html", "audio/index-w5.js", "vid/vids.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "../fonts/Cairo.woff2", "../fonts/Fredoka.woff2", "img/credits.js", "img/p0.webp", "img/p1.webp", "img/p2.webp", "img/p3.webp", "img/p4.webp", "img/p5.webp", "img/p6.webp", "img/p7.webp", "img/p8.webp", "img/p9.webp", "img/p10.webp", "img/p11.webp", "img/p12.webp", "img/p13.webp", "img/p14.webp", "img/p15.webp"],PACKS=Array.from({length:56},(_,i)=>"audio/w5-"+i+".mp3");
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PRE)&&k!==V&&k!==A&&k!==VC).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const inflight=new Map();
/* الحزمة كاملة من الحفظ، أو من الإنترنت ثم تُحفظ */
async function pack(href){
  const c=await caches.open(A),h=await c.match(href);if(h)return h;
  if(!inflight.has(href))inflight.set(href,(async()=>{const r=await fetch(href);if(r.status!==200)throw r.status;await c.put(href,r)})().finally(()=>inflight.delete(href)));
  await inflight.get(href);return c.match(href);
}
async function audio(req){
  const href=req.url.split("?")[0],rg=/bytes=(\d+)-(\d*)/.exec(req.headers.get("range")||"");
  const hit=await(await caches.open(A)).match(href);
  if(!hit&&rg){ /* أول تشغيل: المقطع وحده فورًا، والحزمة تُحفظ في الخلفية */
    pack(href).catch(()=>{});return fetch(req).catch(()=>new Response("",{status:504}));}
  let r;try{r=hit||await pack(href)}catch(e){return new Response("",{status:504})}
  if(!rg)return r;
  const b=await r.blob(),s=+rg[1],n=rg[2]?Math.min(+rg[2]+1,b.size):b.size;
  return new Response(b.slice(s,n),{status:206,headers:{"Content-Type":"audio/mpeg","Content-Range":`bytes ${s}-${n-1}/${b.size}`,"Content-Length":String(n-s),"Accept-Ranges":"bytes"}});
}
/* فيديو محفوظ: يُقدَّم من الهاتف. غير المحفوظ يمر إلى الإنترنت مباشرة */
async function video(req){
  const r=await(await caches.open(VC)).match(req.url.split("?")[0]);if(!r)return fetch(req);
  const b=await r.blob(),rg=/bytes=(\d+)-(\d*)/.exec(req.headers.get("range")||""),h={"Content-Type":"video/mp4","Accept-Ranges":"bytes"};
  if(!rg)return new Response(b,{headers:{...h,"Content-Length":String(b.size)}});
  const s=+rg[1],n=rg[2]?Math.min(+rg[2]+1,b.size):b.size;
  return new Response(b.slice(s,n),{status:206,headers:{...h,"Content-Range":`bytes ${s}-${n-1}/${b.size}`,"Content-Length":String(n-s)}});
}
self.addEventListener("fetch",e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=="GET"||u.origin!==location.origin)return;
  if(/\/audio\/[^/]+\.mp3$/.test(u.pathname)){e.respondWith(audio(q));return}
  if(/\/vid\/[^/]+\.mp4$/.test(u.pathname)){e.respondWith(video(q));return}
  /* الصفحة: من الإنترنت أولًا لتصل التحديثات، ومن الحفظ عند انقطاعه */
  if(q.mode==="navigate"){e.respondWith(fetch(q).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put("index.html",c))}return r}).catch(async()=>(await caches.open(V)).match("index.html")));return}
  if(/\.(js|webmanifest)$/.test(u.pathname)){e.respondWith(fetch(q).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(q,c))}return r}).catch(async()=>(await(await caches.open(V)).match(q,{ignoreSearch:true}))||Response.error()));return}
  e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(q,{ignoreSearch:true});if(h)return h;const r=await fetch(q);if(r.ok)c.put(q,r.clone());return r})());
});
/* الفيديوهات: {vid:[روابط للحفظ], all:[كل الروابط الحالية]}، وما لم يعد في القائمة يُحذف */
self.addEventListener("message",e=>{
  if(!e.data||!e.data.vid)return;const from=e.source,{vid,all}=e.data;
  e.waitUntil((async()=>{
    const c=await caches.open(VC);for(const r of await c.keys())if(!all.includes(r.url))await c.delete(r);
    const have=async()=>(await c.keys()).map(r=>r.url),ok=new Set(await have()),todo=vid.filter(u=>!ok.has(u)&&all.includes(u));let fail=0,n=0;
    const tell=async x=>from&&from.postMessage({g5v:1,have:await have(),n,of:todo.length,fail,...x});
    await tell({run:todo.length>0});
    for(const u of todo){try{const r=await fetch(u);if(r.status!==200)throw r.status;await c.put(u,r)}catch(x){fail++}n++;await tell({run:n<todo.length})}
  })());
});
/* «احفظ الأصوات»: يبلغ الصفحة بالتقدم */
self.addEventListener("message",e=>{
  if(e.data!=="status"&&e.data!=="save")return;const from=e.source,tell=m=>from&&from.postMessage(m);
  e.waitUntil((async()=>{
    const c=await caches.open(A),have=new Set((await c.keys()).map(r=>r.url)),all=PACKS.map(p=>new URL(p,self.registration.scope).href);
    const todo=all.filter(h=>!have.has(h));let done=all.length-todo.length,fail=0;
    if(e.data==="status"){tell({g5:1,done,all:all.length});return}
    tell({g5:1,done,all:all.length,run:1});
    const one=async()=>{while(todo.length){const h=todo.shift();try{await pack(h);done++}catch(x){fail++}tell({g5:1,done,all:all.length,run:1})}};
    await Promise.all([one(),one(),one()]);tell({g5:1,done,all:all.length,fail,end:1});
  })());
});
