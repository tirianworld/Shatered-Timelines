// CDD Gacha 2 Service Worker - Cachea assets del juego instantaneamente con fallback local + GitHub
const ASSETS_CACHE = 'cdd-gacha-assets-v9';
const MEDIA_EXT_RE = /\.(png|jpe?g|webp|gif|svg|avif|webm|mp4|mp3|wav|ogg)(\?.*)?$/i;
const GITHUB_RAW_MAIN = 'https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main/';
const GITHUB_RAW_MAIN_NUEVO = 'https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main-nuevo/';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== ASSETS_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function buildLocalFallbackPaths(pathname) {
  const candidates = [pathname];
  const pushUnique = (p) => {
    if (p && !candidates.includes(p)) candidates.push(p);
  };

  if (/\.(png|jpe?g)$/i.test(pathname)) {
    pushUnique(pathname.replace(/\.(png|jpe?g)$/i, '.webp'));
  } else if (/\.webp$/i.test(pathname)) {
    pushUnique(pathname.replace(/\.webp$/i, '.png'));
  }

  const slash = pathname.lastIndexOf('/');
  if (slash >= 0) {
    const lowerFile = pathname.slice(0, slash + 1) + pathname.slice(slash + 1).toLowerCase();
    if (lowerFile !== pathname) {
      pushUnique(lowerFile);
      if (/\.(png|jpe?g)$/i.test(lowerFile)) {
        pushUnique(lowerFile.replace(/\.(png|jpe?g)$/i, '.webp'));
      }
    }
  }
  return candidates;
}

function buildGitHubCandidates(pathname) {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // mantener pathname original
  }
  const trimmed = decoded.replace(/^\/+/, '');
  const encodePath = (p) => p.split('/').map((seg) => encodeURIComponent(seg)).join('/');
  const repoPaths = [];
  if (trimmed.startsWith('src/assets/')) {
    repoPaths.push(trimmed);
  } else if (trimmed.startsWith('items/')) {
    repoPaths.push('public/' + trimmed);
    repoPaths.push('public/assets/' + trimmed);
  } else {
    repoPaths.push('public/' + trimmed);
  }

  const urls = [];
  for (const rp of repoPaths) {
    urls.push(GITHUB_RAW_MAIN + encodePath(rp));
    const slash = rp.lastIndexOf('/');
    const lowerFile = slash >= 0 ? rp.slice(0, slash + 1) + rp.slice(slash + 1).toLowerCase() : rp.toLowerCase();
    if (lowerFile !== rp) {
      urls.push(GITHUB_RAW_MAIN + encodePath(lowerFile));
    }
    if (/\.(png|jpe?g)$/i.test(rp)) {
      urls.push(GITHUB_RAW_MAIN + encodePath(rp.replace(/\.(png|jpe?g)$/i, '.webp')));
    } else if (/\.webp$/i.test(rp)) {
      urls.push(GITHUB_RAW_MAIN + encodePath(rp.replace(/\.webp$/i, '.png')));
      urls.push(GITHUB_RAW_MAIN_NUEVO + encodePath(rp.replace(/\.webp$/i, '.png')));
    }
    urls.push(GITHUB_RAW_MAIN_NUEVO + encodePath(rp));
  }
  return urls;
}

async function fetchValidLocal(pathname, search = '') {
  const localPaths = buildLocalFallbackPaths(pathname);
  for (const candidatePath of localPaths) {
    try {
      // La query (?v=N) debe viajar al fetch local: /assets se sirve immutable
      // y sin ella se recuperaria la copia vieja del cache HTTP del navegador.
      const localRes = await fetch(candidatePath + search, { cache: 'reload' });
      const ct = localRes.headers.get('content-type') || '';
      const isHtmlFallback = ct.includes('text/html');
      if (localRes.ok && !isHtmlFallback) {
        return localRes;
      }
    } catch {
      // probar siguiente variante local
    }
  }
  return null;
}

async function fetchFromGitHub(pathname) {
  const candidates = buildGitHubCandidates(pathname);
  for (const url of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) {
          return res;
        }
        if (res.status === 404) break;
      } catch {
        // reintentar una vez ante error transitorio de red
      }
    }
  }
  return null;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') return;
  if (event.request.destination === 'script') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.searchParams.has('import') ||
    url.searchParams.has('url') ||
    url.searchParams.has('raw') ||
    url.searchParams.has('inline')
  ) {
    return;
  }

  const isGameAsset =
    (url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/src/assets/') ||
      url.pathname.startsWith('/items/')) &&
    MEDIA_EXT_RE.test(url.pathname);

  if (!isGameAsset) return;

  // Clave de cache: se ignora solo ?img_retry=N (reintentos) para hits instantaneos,
  // pero se conservan parametros de version (?v=N) para poder invalidar un asset.
  const cleanUrl = new URL(url.toString());
  cleanUrl.searchParams.delete('img_retry');
  const cacheKey = new Request(cleanUrl.toString(), { method: 'GET' });
  const isForcedRetry = url.searchParams.has('img_retry');

  event.respondWith(
    caches.open(ASSETS_CACHE).then(async (cache) => {
      if (!isForcedRetry) {
        const cached = await cache.match(cacheKey);
        if (cached && cached.ok) {
          return cached;
        }
      }

      const localRes = await fetchValidLocal(url.pathname, url.search);
      if (localRes && localRes.ok) {
        cache.put(cacheKey, localRes.clone()).catch(() => {});
        return localRes;
      }

      const ghRes = await fetchFromGitHub(url.pathname);
      if (ghRes && ghRes.ok) {
        cache.put(cacheKey, ghRes.clone()).catch(() => {});
        return ghRes;
      }

      const fallbackCached = await cache.match(cacheKey);
      return fallbackCached || Response.error();
    })
  );
});
