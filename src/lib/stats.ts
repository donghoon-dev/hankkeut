"use client";

import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

export interface QuestionStat {
  attempts: number;
  wrongCount: number;
  /** 맞혔지만 "헷갈렸어요"를 누른 수. 0003 마이그레이션 전이면 없다. */
  unsureCount?: number;
  bookmarkCount: number;
}

export type QuestionStatsMap = Record<string, QuestionStat>;

/** 오답률 배지를 표시할 최소 풀이 수. 표본이 적을 때 왜곡을 막는다. (docs/adr/0011) */
export const MIN_ATTEMPTS_DISPLAY = 10;
/** 출제 우선순위 가중치를 반영할 최소 풀이 수. (docs/adr/0011) */
export const MIN_ATTEMPTS_PRIORITY = 20;

const CACHE_KEY = "hankkeut:question-stats";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1시간
const EMPTY: QuestionStatsMap = {};

interface CachedStats {
  fetchedAt: number;
  stats: QuestionStatsMap;
}

/** 표본이 충분하면 오답률(0~100 정수 %)을 돌려주고, 부족하면 null을 돌려준다. */
export function wrongRate(stat: QuestionStat | undefined): number | null {
  if (!stat || stat.attempts < MIN_ATTEMPTS_DISPLAY) return null;
  return Math.round((stat.wrongCount / stat.attempts) * 100);
}

/**
 * 새 문제 출제 우선순위 가중치(0.25 ~ 2.5). (docs/adr/0011)
 * - 표본 < 20: 중립(1.0)
 * - 정답률은 "헷갈렸어요"로 맞힌 답을 빼고 센다(찍어서 맞힌 것은 아는 것이 아니다).
 * - 정답률 90% 이상(너무 쉬움): × 0.35 / 80% 이상: × 0.70 / 80% 미만: × 1.25
 * - 즐겨찾기(☆ 담기) 비율이 높을수록 최대 × 1.8까지 가산
 */
export function freshWeight(stat: QuestionStat | undefined): number {
  if (!stat || stat.attempts < MIN_ATTEMPTS_PRIORITY) return 1;
  const accuracy = 1 - (stat.wrongCount + (stat.unsureCount ?? 0)) / stat.attempts;
  const difficulty = accuracy >= 0.9 ? 0.35 : accuracy >= 0.8 ? 0.7 : 1.25;
  const bookmarkRate = stat.bookmarkCount / stat.attempts;
  const popularity = 1 + Math.min(bookmarkRate * 4, 0.8);
  return Math.min(2.5, Math.max(0.25, difficulty * popularity));
}

let cache: CachedStats | null = null;
let fetching = false;
const listeners = new Set<() => void>();

function readCache(): CachedStats {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    if (raw && typeof raw === "object" && typeof (raw as CachedStats).fetchedAt === "number") {
      const stats = (raw as CachedStats).stats;
      if (stats && typeof stats === "object") {
        cache = { fetchedAt: (raw as CachedStats).fetchedAt, stats };
        return cache;
      }
    }
  } catch {
    // 무시
  }
  cache = { fetchedAt: 0, stats: EMPTY };
  return cache;
}

function writeCache(stats: QuestionStatsMap) {
  cache = { fetchedAt: Date.now(), stats };
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // 무시
  }
  listeners.forEach((fn) => fn());
}

export async function refreshStatsCache(force = false): Promise<void> {
  const sb = supabase();
  if (!sb || fetching) return;
  const current = cache ?? readCache();
  if (!force && Date.now() - current.fetchedAt < CACHE_TTL_MS) return;

  fetching = true;
  try {
    // 0003 마이그레이션(unsure_count) 전이면 그 열 없이 다시 읽는다.
    let res = await sb.from("question_stats").select("question_id,attempts,wrong_count,unsure_count,bookmark_count");
    if (res.error) res = await sb.from("question_stats").select("question_id,attempts,wrong_count,bookmark_count");
    const { data, error } = res;
    if (error || !data) return;
    const next: QuestionStatsMap = {};
    for (const row of data as {
      question_id: string;
      attempts: number;
      wrong_count: number;
      unsure_count?: number;
      bookmark_count: number;
    }[]) {
      next[row.question_id] = {
        attempts: row.attempts,
        wrongCount: row.wrong_count,
        unsureCount: row.unsure_count ?? 0,
        bookmarkCount: row.bookmark_count,
      };
    }
    writeCache(next);
  } catch {
    // 오프라인이거나 0002 마이그레이션 전이면 기존 캐시/빈 값으로 조용히 이어간다.
  } finally {
    fetching = false;
  }
}

function getSnapshot(): QuestionStatsMap {
  return (cache ?? readCache()).stats;
}

export function useQuestionStats(): QuestionStatsMap {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      void refreshStatsCache();
      return () => listeners.delete(fn);
    },
    getSnapshot,
    () => EMPTY,
  );
}
