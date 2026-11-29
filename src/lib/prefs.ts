"use client";

import { useSyncExternalStore } from "react";
import { CURRENT_VERSION } from "@/data/changelog";
import { STUDY_SCOPES, type StudyScope } from "./session";

const SCOPE_KEY = "hankkeut:scope";
const SEEN_VERSION_KEY = "hankkeut:seen-version";
const ENDLESS_BEST_KEY = "hankkeut:endless-best";

const scopeListeners = new Set<() => void>();
const versionListeners = new Set<() => void>();
const endlessListeners = new Set<() => void>();

type EndlessBestMap = Partial<Record<StudyScope, number>>;
const EMPTY_BEST: EndlessBestMap = {};
let endlessBestCache: EndlessBestMap | null = null;

export function loadScope(): StudyScope {
  try {
    const raw = localStorage.getItem(SCOPE_KEY);
    if (raw && (STUDY_SCOPES as string[]).includes(raw)) return raw as StudyScope;
  } catch {
    // 저장소 접근이 막힌 환경에서는 기본값을 쓴다.
  }
  return "all";
}

export function saveScope(scope: StudyScope) {
  try {
    localStorage.setItem(SCOPE_KEY, scope);
  } catch {
    // 무시
  }
  scopeListeners.forEach((fn) => fn());
}

export function useStudyScope(): [StudyScope, (scope: StudyScope) => void] {
  const scope = useSyncExternalStore(
    (fn) => {
      scopeListeners.add(fn);
      return () => scopeListeners.delete(fn);
    },
    loadScope,
    (): StudyScope => "all",
  );
  return [scope, saveScope];
}

export function hasUnseenVersion(): boolean {
  try {
    return localStorage.getItem(SEEN_VERSION_KEY) !== CURRENT_VERSION;
  } catch {
    return false;
  }
}

export function markVersionSeen(version: string = CURRENT_VERSION) {
  try {
    localStorage.setItem(SEEN_VERSION_KEY, version);
  } catch {
    // 무시
  }
  versionListeners.forEach((fn) => fn());
}

export function useHasUnseenVersion(): boolean {
  return useSyncExternalStore(
    (fn) => {
      versionListeners.add(fn);
      return () => versionListeners.delete(fn);
    },
    hasUnseenVersion,
    () => false,
  );
}

function loadEndlessBestMap(): EndlessBestMap {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(ENDLESS_BEST_KEY) ?? "null");
    if (raw && typeof raw === "object") {
      const clean: EndlessBestMap = {};
      for (const s of STUDY_SCOPES) {
        const v = (raw as Record<string, unknown>)[s];
        if (typeof v === "number" && Number.isFinite(v) && v >= 0) clean[s] = Math.floor(v);
      }
      endlessBestCache = clean;
      return clean;
    }
  } catch {
    // 무시
  }
  endlessBestCache = EMPTY_BEST;
  return EMPTY_BEST;
}

function getEndlessBestSnapshot(): EndlessBestMap {
  return endlessBestCache ?? loadEndlessBestMap();
}

export function useEndlessBest(): EndlessBestMap {
  return useSyncExternalStore(
    (fn) => {
      endlessListeners.add(fn);
      return () => endlessListeners.delete(fn);
    },
    getEndlessBestSnapshot,
    () => EMPTY_BEST,
  );
}

/** 끝까지 도전 모드 기록을 갱신한다. 신기록이면 true를 돌려준다. */
export function recordEndlessBest(scope: StudyScope, score: number): boolean {
  const current = getEndlessBestSnapshot();
  const prev = current[scope] ?? 0;
  if (score <= prev) return false;
  const next: EndlessBestMap = { ...current, [scope]: score };
  endlessBestCache = next;
  try {
    localStorage.setItem(ENDLESS_BEST_KEY, JSON.stringify(next));
  } catch {
    // 무시
  }
  endlessListeners.forEach((fn) => fn());
  return true;
}
