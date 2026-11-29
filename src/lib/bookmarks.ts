"use client";

import { useSyncExternalStore } from "react";
import type { Question } from "@/data/types";
import type { StudyScope } from "./session";

export interface BookmarkEntry {
  saved: boolean;
  /** 마지막으로 담거나 뺀 시각 (ISO 8601). 여러 기기 동기화 시 최신 쪽이 이긴다(LWW). */
  updatedAt: string;
}

export interface BookmarkStore {
  version: 2;
  /** 마지막으로 동기화한 계정 id. 다른 계정으로 전환 시 섞이지 않게 분리한다. */
  userId?: string;
  entries: Record<string, BookmarkEntry>;
}

const KEY = "hankkeut:bookmarks";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export const emptyBookmarks = (): BookmarkStore => ({ version: 2, entries: {} });
const EMPTY = emptyBookmarks();

let cache: BookmarkStore | null = null;
const listeners = new Set<() => void>();
const changeHooks = new Set<() => void>();

/** v1({ items: Record<id, iso> })과 v2({ entries })를 모두 읽는다. */
export function parseBookmarks(raw: unknown): BookmarkStore {
  if (!raw || typeof raw !== "object") return EMPTY;
  const obj = raw as Record<string, unknown>;

  if (obj.version === 2 && obj.entries && typeof obj.entries === "object") {
    const entries: Record<string, BookmarkEntry> = {};
    for (const [id, val] of Object.entries(obj.entries as Record<string, unknown>)) {
      if (
        id.length > 0 &&
        val &&
        typeof val === "object" &&
        typeof (val as BookmarkEntry).saved === "boolean" &&
        typeof (val as BookmarkEntry).updatedAt === "string"
      ) {
        entries[id] = {
          saved: (val as BookmarkEntry).saved,
          updatedAt: (val as BookmarkEntry).updatedAt,
        };
      }
    }
    return {
      version: 2,
      ...(isUuid(obj.userId) ? { userId: obj.userId } : {}),
      entries,
    };
  }

  // v1 → v2 자동 이전
  if (obj.version === 1 && obj.items && typeof obj.items === "object") {
    const entries: Record<string, BookmarkEntry> = {};
    for (const [id, at] of Object.entries(obj.items as Record<string, unknown>)) {
      if (id.length > 0 && typeof at === "string") {
        entries[id] = { saved: true, updatedAt: at };
      }
    }
    return { version: 2, entries };
  }

  return EMPTY;
}

export function isBookmarked(store: BookmarkStore, questionId: string): boolean {
  return Boolean(store.entries[questionId]?.saved);
}

export function toggleBookmarkRecord(
  store: BookmarkStore,
  questionId: string,
  now: Date = new Date(),
): BookmarkStore {
  const prev = store.entries[questionId];
  return {
    ...store,
    entries: {
      ...store.entries,
      [questionId]: {
        saved: !prev?.saved,
        updatedAt: now.toISOString(),
      },
    },
  };
}

/** 계정 전환 시 이전 계정의 단어장이 섞이지 않도록 정리한다. */
export function forBookmarksUser(store: BookmarkStore, userId: string): BookmarkStore {
  if (store.userId && store.userId !== userId) return { ...emptyBookmarks(), userId };
  if (store.userId === userId) return store;
  return { ...store, userId };
}

/** 두 기기의 단어장을 Last-Write-Wins(updatedAt 최신 우선)로 합친다. */
export function mergeBookmarks(
  local: BookmarkStore,
  remote: Record<string, BookmarkEntry>,
  userId?: string,
): BookmarkStore {
  const merged: Record<string, BookmarkEntry> = { ...local.entries };
  for (const [id, entry] of Object.entries(remote)) {
    const mine = merged[id];
    if (!mine || entry.updatedAt > mine.updatedAt) {
      merged[id] = entry;
    }
  }
  return {
    version: 2,
    ...(userId ? { userId } : local.userId ? { userId: local.userId } : {}),
    entries: merged,
  };
}

export function listBookmarkedQuestions(
  store: BookmarkStore,
  byId: ReadonlyMap<string, Question>,
  scope: StudyScope = "all",
): { q: Question; savedAt: string }[] {
  const list: { q: Question; savedAt: string }[] = [];
  for (const [id, entry] of Object.entries(store.entries)) {
    if (!entry.saved) continue;
    const q = byId.get(id);
    if (!q) continue;
    if (scope !== "all" && q.category !== scope) continue;
    list.push({ q, savedAt: entry.updatedAt });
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

export function getBookmarks(): BookmarkStore {
  return cache ?? load();
}

export function updateBookmarks(change: (store: BookmarkStore) => BookmarkStore) {
  save(change(getBookmarks()));
}

/** 단어장이 로컬에서 변경됐을 때(동기화 트리거용) 호출될 콜백을 등록한다. */
export function onBookmarkToggle(fn: () => void) {
  changeHooks.add(fn);
  return () => changeHooks.delete(fn);
}

export function useBookmarks(): BookmarkStore {
  return useSyncExternalStore(subscribe, getBookmarks, () => EMPTY);
}

export function toggleBookmark(questionId: string) {
  save(toggleBookmarkRecord(getBookmarks(), questionId));
  changeHooks.forEach((fn) => fn());
}
