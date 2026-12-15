/* Senori (Murshid Store) service worker — offline PWA.
   Caches the app shell + the last app list from the backend, so the
   store opens with no internet and shows the saved apps.
   APK downloads are NEVER cached. Sign-in, reviews, new searches and
   anything that writes data still need internet. */
"use strict";

const CACHE = "senori-v4";
const API_CACHE = "senori-api-v4";
const VIDEO_CACHE = "senori-videos-offline-v1"; /* videos a visitor explicitly saved for offline viewing */
const API_ORIGIN = "https://murshid-store-backend.onrender.com";
const SHELL = ["/", "/index.html", "/app_logo.png", "/manifest.json"];

function safePut(cache, request, response) {
  try { if (response && response.ok) cache.put(request, response.clone()); } catch (e) {}
}

/* Offline-saved videos: the page saves them here on purpose.
   Only videos the visitor explicitly tapped "Offline" on are stored.
   APK downloads are NEVER cached. */
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "CACHE_VIDEO" && d.url) { e.waitUntil(caches.open(VIDEO_CACHE).then((c) => c.add(d.url)).catch(() => {})); }
  if (d.type === "DELETE_VIDEO" && d.url) { e.waitUntil(caches.open(VIDEO_CACHE).then((c) => c.delete(d.url)).catch(() => {})); }
});

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== API_CACHE && k !== VIDEO_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Never cache APK downloads. */
  if (url.pathname.toLowerCase().endsWith(".apk")) return;

  /* Offline-saved videos: serve the saved copy first so a saved
     video plays with no internet, on this same device/browser. */
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url.pathname) || url.pathname.indexOf("/videos/") !== -1) {
    e.respondWith((async () => {
      const vc = await caches.open(VIDEO_CACHE);
      const hit = await vc.match(req);
      if (hit) return hit;
      return fetch(req);
    })());
    return;
  }

  /* Backend API (app list, reviews, download counts): network first,
     fall back to the last cached response when offline. */
  if (url.origin === API_ORIGIN && url.pathname.indexOf("/api/") === 0) {
    e.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      try {
        const res = await fetch(req);
        safePut(cache, req, res);
        return res;
      } catch (err) {
        const hit = await cache.match(req);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  /* Images (app icons): stale-while-revalidate, so saved icons show offline. */
  if (req.destination === "image") {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      const net = fetch(req).then((res) => { safePut(cache, req, res); return res; }).catch(() => null);
      if (hit) return hit;
      const res = await net;
      if (res) return res;
      return Response.error();
    })());
    return;
  }

  /* Same-origin pages (including SPA routes like /app/<slug>): network
     first, fall back to the cached shell when offline. */
  if (url.origin === self.location.origin && (req.mode === "navigate" || req.destination === "document")) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match("/index.html");
      const net = fetch(req).then((res) => { safePut(cache, "/index.html", res); return res; }).catch(() => null);
      if (hit) return hit;
      const res = await net;
      if (res) return res;
      throw new Error("offline");
    })());
    return;
  }

  /* apps.json seed: network first so new apps show immediately. */
  if (url.origin === self.location.origin && url.pathname === "/apps.json" || url.pathname === "/apps-lite.json") {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try { const res = await fetch(req); safePut(cache, req, res); return res; }
      catch (err) { const hit = await cache.match(req); if (hit) return hit; throw err; }
    })());
    return;
  }

  /* Same-origin static assets: cache first, refresh in the background. */
  if (url.origin === self.location.origin) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      if (hit) {
        fetch(req).then((res) => safePut(cache, req, res)).catch(() => {});
        return hit;
      }
      const res = await fetch(req);
      safePut(cache, req, res);
      return res;
    })());
  }
});
