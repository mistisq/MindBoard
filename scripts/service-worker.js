/* global self, caches, cacheName, assets, URL, fetch, Response */
const shell = "/index.html";

async function download(cache, path) {
  const response = await fetch(path === shell ? "/" : path, {
    cache: "no-store",
    integrity: assets[path],
  });
  if (
    response.status !== 200 ||
    (path !== shell &&
      response.headers.get("content-type")?.includes("text/html"))
  )
    throw Error("Invalid asset " + path);
  if (cache) await cache.put(path, response.clone());
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const paths = Object.keys(assets).filter(
        (path) => !path.startsWith("/endless/") || path.endsWith("-first.bin"),
      );
      const results = await Promise.allSettled(
        paths.map((path) => download(cache, path)),
      );
      // Keep the last usable offline build if the new shell is incomplete.
      for (const [i, result] of results.entries()) {
        if (
          result.status === "rejected" &&
          (paths[i] === shell ||
            paths[i].endsWith("-first.bin") ||
            /\.(js|css|wasm)$/.test(paths[i]))
        )
          throw result.reason;
      }
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("mistichess-") && key !== cacheName)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function navigate(request) {
  // Only install writes HTML so a new document never replaces an older
  // offline shell before its matching bundles have finished downloading.
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok) return response;
  } catch {
    // Offline
  }
  return (await caches.match(shell, { cacheName })) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("range")
  )
    return;
  const path = url.pathname;
  if (
    path === "/" ||
    path === shell ||
    (request.mode === "navigate" && !path.includes("."))
  ) {
    event.respondWith(navigate(request));
  } else if (Object.hasOwn(assets, path)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(path, { cacheName });
        if (cached) return cached;
        if (path.startsWith("/endless/")) {
          try {
            return await download(await caches.open(cacheName), path);
          } catch {
            // A missing optional chunk can fall back to the installed starter.
            return new Response(null, { status: 204 });
          }
        }
        return download(null, path);
      })(),
    );
  }
});
