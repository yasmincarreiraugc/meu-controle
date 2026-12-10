// Service worker mínimo: guarda os arquivos do app pra abrir rápido e
// permitir "instalar" no celular. Os dados sempre vêm do Supabase.
const CACHE = "central-treino-v15";
const ARQUIVOS = ["./", "index.html", "manifest.webmanifest", "icone-v2-192.png", "icone-v2-512.png", "corpo-mulher-v2.jpg", "corpo-homem-v2.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Rede primeiro (pra pegar atualização), cache se estiver sem internet.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.searchParams.has("c")) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request))
  );
});
