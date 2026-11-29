// 서비스 워커: 오프라인에서도 열리게 하는 최소 캐시. (docs/adr/0004)
// - 페이지(HTML): 네트워크 우선, 실패하면 캐시 (정상 응답만 캐시, OAuth 쿼리는 제거하고 "/"로 저장)
// - /_next/static (파일명에 해시가 있어 내용이 안 바뀜): 캐시 우선 (정상 응답만 캐시)
// - 첫 방문 직후 페이지가 불러온 /_next/static 자산을 메시지로 받아 미리 캐시한다.
// 캐시 구조를 바꾸면 VERSION을 올린다.
const VERSION = "v2";
const CACHE = `hankkeut-${VERSION}`;

const cacheable = (res) => Boolean(res && res.ok && res.type === "basic");

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "WARM_URLS" || !Array.isArray(data.urls)) return;
  const urls = data.urls.filter((u) => typeof u === "string" && u.startsWith(`${self.location.origin}/_next/static/`));
  if (urls.length === 0) return;
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        urls.map((url) =>
          cache.match(url).then((hit) =>
            hit
              ? undefined
              : fetch(url)
                  .then((res) => (cacheable(res) ? cache.put(url, res) : undefined))
                  .catch(() => undefined),
          ),
        ),
      ),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request)
            .then((res) => {
              if (cacheable(res)) {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(request, copy));
              }
              return res;
            })
            .catch(() => new Response("", { status: 503 })),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    const cacheKey = url.pathname === "/" ? "/" : request;
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (cacheable(res)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(cacheKey, copy));
          }
          return res;
        })
        .catch(() => caches.match(cacheKey).then((hit) => hit || caches.match("/"))),
    );
  }
});
