"use client";

import { useSyncExternalStore } from "react";
import { loadProgress, saveProgress, type Progress } from "./progress";

// 기기 저장소의 학습 기록을 React에 연결한다. 서버 렌더링 때는 null(로딩 상태).
let cached: Progress | null = null;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("hankkeut:")) {
      cached = loadProgress();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Progress {
  if (!cached) cached = loadProgress();
  return cached;
}

export function useProgress(): Progress | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function setProgress(p: Progress) {
  cached = p;
  saveProgress(p);
  listeners.forEach((fn) => fn());
}
