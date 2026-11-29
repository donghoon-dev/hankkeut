"use client";

import { useEffect } from "react";

export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        // 첫 방문 때 SW 등록 전에 받아 둔 정적 청크도 오프라인용 캐시에 채워 둔다.
        const prefix = `${window.location.origin}/_next/static/`;
        const urls = performance
          .getEntriesByType("resource")
          .map((e) => e.name)
          .filter((name) => name.startsWith(prefix));
        if (urls.length > 0) reg.active?.postMessage({ type: "WARM_URLS", urls });
      })
      .catch(() => {});
  }, []);
  return null;
}
