/* Service Worker — كتالوج الشركة البيطرية أمان
   - الصفحة: الشبكة الأول (عشان أي تعديل تعمله يوصل)، ولو مفيش نت بتفتح من النسخة المحفوظة
   - الأيقونات والملفات الثابتة: من الكاش
   - الخط (Cairo): بيتحفظ بعد أول تحميل
   - أسعار الشيت: مش بتتخزّن هنا، الصفحة بتجيبها مباشرة وبتحتفظ بآخر نسخة على الجهاز
   لو غيّرت ملفات الشل (الأيقونات مثلًا) غيّر رقم النسخة تحت. */
const V = "aman-shell-v1", FONTS = "aman-fonts-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
      e.respondWith((async () => {
        try {
          const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 4000))]);
          if (net && net.ok) { const cp = net.clone(); caches.open(V).then(c => c.put("index.html", cp)); }
          return net;
        } catch (err) {
          return (await caches.match("index.html")) || (await caches.match("./")) || Response.error();
        }
      })());
      return;
    }
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } return r; })));
    return;
  }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
