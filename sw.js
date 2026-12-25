// Tiene una copia dei file dell'app per l'uso offline. I dati personali non passano da qui.
// Quando cambi un file dell'app, aumenta il numero di versione.
const CACHE = "percorso2-app-5";
const FILE = ["./", "index.html", "manifest.webmanifest", "font.woff2", "titoli.woff2", "icona2-192.png", "icona2-512.png", "icona2-maschera-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith("percorso2-app-") && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "aggiorna") self.skipWaiting(); });
// "Condividi" di Android: il testo resta sul telefono, in una memoria temporanea letta una sola volta.
async function ricevi(req) {
  let t = "";
  try {
    const f = await req.formData();
    for (const x of f.getAll("file")) if (x && x.text && x.size < 5e5) t += await x.text() + "\n";
    t += ["text", "title", "url"].map(k => f.get(k)).filter(x => typeof x === "string" && x).join("\n");
  } catch {}
  const c = await caches.open("percorso2-condiviso");
  await c.put("testo", new Response(t.slice(0, 5e5)));
  return Response.redirect(new URL("./?condiviso=1#importa", self.registration.scope), 303);
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.origin === location.origin && u.searchParams.has("condividi")) { e.respondWith(ricevi(e.request)); return; }
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
