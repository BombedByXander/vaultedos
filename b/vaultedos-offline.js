const VAULTEDOS_CACHE = "vaultedos-app-shell-v6";
const VAULTEDOS_SCOPE = new URL(self.registration.scope);
const VAULTEDOS_SCOPE_PATH = VAULTEDOS_SCOPE.pathname;
const VAULTEDOS_INDEX = new URL("index.html", VAULTEDOS_SCOPE).href;
const VAULTEDOS_OFFLINE = new URL("offline.html", VAULTEDOS_SCOPE).href;
const VAULTEDOS_APP_SHELL = [
  "index.html",
  "manifest.webmanifest",
  "offline.html",
  "assets/vaultedos-icon.svg",
  "assets/vaultedos-icon-192.png",
  "assets/vaultedos-icon-512.png",
  "assets/vault.svg",
  "assets/vaulted-home-logo.css",
  "assets/vaulted-music-player.js",
  "assets/vaultedos-pwa.js",
  "assets/vaultedos-desktop.css",
  "assets/vaultedos-desktop.js",
  "cfvi4/szst2w-20261020.js",
  "6m9rd/ybnwpk.js",
  "assets/vaulted-neon-accounts.js",
  "assets/apps-catalog.js",
  "assets/vaulted-language.js",
  "assets/diaz-mode.js",
  "assets/reactbits-surfaces.js",
  "assets/aurora.js",
  "assets/bundle-vaulted-home-apps-20261029.js",
  "assets/index-ByczedaP-c399e40e.css",
];

function isWithinVaultedOS(url) {
  return url.origin === VAULTEDOS_SCOPE.origin && url.pathname.startsWith(VAULTEDOS_SCOPE_PATH);
}

function shouldCacheRequest(request, url) {
  if (request.method !== "GET" || !isWithinVaultedOS(url)) return false;
  const relativePath = url.pathname.slice(VAULTEDOS_SCOPE_PATH.length);
  if (/^(?:api|wisp|~\/sx|iljfw8)(?:\/|$)/.test(relativePath)) return false;
  if (request.mode === "navigate" && url.href === VAULTEDOS_INDEX) return false;
  if (request.mode === "navigate") return true;
  return ["script", "style", "image", "font", "manifest"].includes(request.destination) ||
    /\.(?:avif|bmp|css|gif|html?|ico|jpe?g|js|json|mjs|mp3|ogg|otf|png|svg|txt|wasm|webmanifest|webp|woff2?)$/i.test(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VAULTEDOS_CACHE);
    await Promise.allSettled(VAULTEDOS_APP_SHELL.map(async (path) => {
      const url = new URL(path, VAULTEDOS_SCOPE).href;
      const response = await fetch(url, { cache: "reload" });
      if (response.ok && response.type === "basic") await cache.put(url, response);
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("vaultedos-app-shell-") && key !== VAULTEDOS_CACHE).map((key) => caches.delete(key)));
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (!shouldCacheRequest(request, url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(VAULTEDOS_CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        try { await cache.put(request, response.clone()); } catch {}
      }
      return response;
    } catch {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === "navigate") {
        return (await cache.match(VAULTEDOS_INDEX)) || (await cache.match(VAULTEDOS_OFFLINE)) || Response.error();
      }
      return Response.error();
    }
  })());
});
