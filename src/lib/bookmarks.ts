"use client";

import { useSyncExternalStore } from "react";
import type { Question } from "@/data/types";
import type { StudyScope } from "./session";

export interface BookmarkStore {
  version: 1;
  /** questionId → 담은 시각 (ISO 8601) */
  items: Record<string, string>;
}

const KEY = "hankkeut:bookmarks";
const EMPTY: BookmarkStore = { version: 1, items: {} };

let cache: BookmarkStore | null = null;
const listeners = new Set<() => void>();

export function parseBookmarks(raw: unknown): BookmarkStore {
  if (!raw || typeof raw !== "object" || (raw as BookmarkStore).version !== 1) return EMPTY;
  const src = (raw as BookmarkStore).items;
  if (!src || typeof src !== "object") return EMPTY;
  const items: Record<string, string> = {};
  for (const [id, at] of Object.entries(src)) {
    if (typeof at === "string" && id.length > 0) items[id] = at;
  }
  return { version: 1, items };
}

export function toggleBookmarkRecord(
  store: BookmarkStore,
  questionId: string,
  now: Date = new Date(),
): BookmarkStore {
  const next = { ...store.items };
  if (next[questionId]) delete next[questionId];
  else next[questionId] = now.toISOString();
  return { version: 1, items: next };
}

export function listBookmarkedQuestions(
  store: BookmarkStore,
  byId: ReadonlyMap<string, Question>,
  scope: StudyScope = "all",
): { q: Question; savedAt: string }[] {
  const list: { q: Question; savedAt: string }[] = [];
  for (const [id, savedAt] of Object.entries(store.items)) {
    const q = byId.get(id);
    if (!q) continue;
    if (scope !== "all" && q.category !== scope) continue;
    list.push({ q, savedAt });
  }
  return list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

function load(): BookmarkStore {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = parseBookmarks(raw);
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function save(store: BookmarkStore) {
  cache = store;
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // 저장소 접근이 막힌 환경에서는 현재 세션만 기억한다.
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      load();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): BookmarkStore {
  return cache ?? load();
}

export function useBookmarks(): BookmarkStore {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function toggleBookmark(questionId: string) {
  save(toggleBookmarkRecord(getSnapshot(), questionId));
}
