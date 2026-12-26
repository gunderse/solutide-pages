// Solitary Warden PWA Service Worker — Content-hashed delta caching.
// Pre-caches index.html and core shell by content hash so releases download ONLY files that changed.
// Never uses cache: 'reload' for unchanged files, never intercepts MP3 Range streams,
// and waits for user confirmation ("A new version is ready. Reload?") before activating updates.

const SW_RELEASE_VERSION = '0.99.6';
const CACHE_NAME = 'solitary-warden-hashed-v1';
const RUNTIME_CACHE = 'solitary-warden-runtime-v1';
const MANIFEST_URL = './sw-manifest.json';

let activeManifest = null;

function toCanonicalRel(urlObj) {
  const scopeUrl = new URL(self.registration?.scope || self.location.href);
  if (!urlObj.href.startsWith(scopeUrl.href)) return null;
  let rel = urlObj.href.slice(scopeUrl.href.length).split('?')[0].split('#')[0];
  if (!rel || rel === '/') rel = 'index.html';
  return `./${rel.replace(/^\/+/, '')}`;
}

function hashedKey(relPath, hash) {
  return new URL(`${relPath}?h=${encodeURIComponent(hash)}`, self.registration?.scope || self.location.href).href;
}

async function fetchManifest() {
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
    if (res && res.ok) {
      return await res.json();
    }
  } catch {
    // Offline fallback handled below
  }
  return null;
}

async function getActiveManifest() {
  if (activeManifest) return activeManifest;
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(MANIFEST_URL);
  if (cached) {
    try {
      activeManifest = await cached.json();
      return activeManifest;
    } catch {
      // ignore corrupt cache
    }
  }
  return null;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const manifest = await fetchManifest();
      const cache = await caches.open(CACHE_NAME);
      if (manifest && manifest.files) {
        activeManifest = manifest;
        const entries = Object.entries(manifest.files);
        // Download ONLY files whose content hash is not already present in the persistent cache
        await Promise.all(
          entries.map(async ([relPath, hash]) => {
            const key = hashedKey(relPath, hash);
            const existing = await cache.match(key);
            if (existing) return;
            try {
              const res = await fetch(relPath, { cache: 'no-cache' });
              if (res && res.status === 200) {
                await cache.put(key, res.clone());
              }
            } catch {
              // Tolerate transient offline assets during install
            }
          })
        );
        await cache.put(
          MANIFEST_URL,
          new Response(JSON.stringify(manifest), {
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          })
        );
      } else {
        // Minimal fallback if manifest unavailable
        await cache.addAll(['./index.html', './manifest.webmanifest']).catch(() => {});
      }
      // On brand-new installs (no controlling SW yet), activate immediately; on updates, wait for user prompt
      if (!self.registration?.active) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Remove legacy versioned caches
      const cacheKeys = await caches.keys();
      await Promise.all(
        cacheKeys
          .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      );

      // Prune orphaned content-hashed entries no longer in the current manifest
      const manifest = await getActiveManifest();
      if (manifest && manifest.files) {
        const cache = await caches.open(CACHE_NAME);
        const validUrls = new Set(
          Object.entries(manifest.files).map(([rel, hash]) => hashedKey(rel, hash))
        );
        validUrls.add(new URL(MANIFEST_URL, self.registration?.scope || self.location.href).href);
        const existingReqs = await cache.keys();
        await Promise.all(
          existingReqs
            .filter((req) => !validUrls.has(req.url))
            .map((req) => cache.delete(req))
        );
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // NEVER intercept byte-range requests or MP3 streams (critical for Safari/iOS/Chrome audio)
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.mp3$/i.test(url.pathname)) return;
  if (url.pathname.endsWith('/sw-manifest.json')) return;

  const rel = toCanonicalRel(url);

  event.respondWith(
    (async () => {
      // 1) Serve content-hashed shell/code/core-art files directly from cache when hash matches manifest
      const manifest = await getActiveManifest();
      if (rel && manifest?.files?.[rel]) {
        const cache = await caches.open(CACHE_NAME);
        const key = hashedKey(rel, manifest.files[rel]);
        const cached = await cache.match(key);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200) {
          cache.put(key, fresh.clone()).catch(() => {});
        }
        return fresh;
      }

      // 2) Cache-first for secondary static painted WebP/PNG/SVG/JPG art on demand
      if (/\.(webp|png|svg|jpg|jpeg)$/i.test(url.pathname)) {
        const runtime = await caches.open(RUNTIME_CACHE);
        const cached = await runtime.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200) {
          runtime.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      }

      // 3) Network-first with offline cache fallback for dynamic JSON (e.g. playlist.json)
      const runtime = await caches.open(RUNTIME_CACHE);
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200) {
          runtime.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        const cached = await runtime.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const shellCache = await caches.open(CACHE_NAME);
          const idxHash = manifest?.files?.['./index.html'];
          if (idxHash) {
            const idx = await shellCache.match(hashedKey('./index.html', idxHash));
            if (idx) return idx;
          }
        }
        throw new Error('Offline and uncached');
      }
    })()
  );
});
