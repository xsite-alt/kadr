// Сервис-воркер «Поиск кадров»: оболочка сайта работает офлайн, данные (Supabase, TMDB API) всегда берутся из сети, постеры TMDB кэшируются для скорости.
const C = "kadry-v41", IMGC = "kadry-img", SHELL = ["./", "index.html", "manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "games-v36.js", "games-v36.css", "profile-v37.js", "profile-v37.css"];
self.addEventListener("install", e => {
  // один отсутствующий файл не должен ломать установку целиком
  e.waitUntil(caches.open(C).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    if (self.registration.navigationPreload) {
      await self.registration.navigationPreload.enable().catch(() => {});
    }
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== C && key !== IMGC).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
// Админка сверяет версию кэша с реально активным воркером.
self.addEventListener("message", e => {
  if (e.data?.type === "kadry-cache-version") e.ports[0]?.postMessage({ cache: C });
});
// держим кэш картинок не больше 500 файлов (удаляем сразу столько, сколько нужно)
const trim = async c => { const k = await c.keys(); for (let i = 0; i < k.length - 500; i++) await c.delete(k[i]); };
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin !== location.origin) {
    if (u.hostname === "image.tmdb.org") {
      e.respondWith(caches.open(IMGC).then(c => c.match(r).then(hit => hit || fetch(r).then(res => {
        if (res.ok || res.type === "opaque") { c.put(r, res.clone()).then(() => trim(c)).catch(() => {}); }
        return res;
      }))));
    }
    return;
  }
  const response = r.mode === "navigate"
    ? Promise.resolve(e.preloadResponse).catch(() => undefined).then(preloaded => preloaded || fetch(r))
    : fetch(r);
  e.respondWith(response.then(res => {
    // в кэш кладём только удачные полные ответы: 404/500 и частичные (206) не должны затирать рабочую копию
    if (res.ok && res.status !== 206) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(r).then(x => x || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
