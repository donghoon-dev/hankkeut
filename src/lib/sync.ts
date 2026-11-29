"use client";

import { useSyncExternalStore } from "react";
import {
  forBookmarksUser,
  getBookmarks,
  mergeBookmarks,
  onBookmarkToggle,
  updateBookmarks,
  type BookmarkEntry,
} from "./bookmarks";
import { forUser, isEmptyProgress, mergeBaselines, mergeEvents, type AnswerEvent } from "./journal";
import { migrate, type Progress } from "./progress";
import { refreshStatsCache } from "./stats";
import { getJournal, updateJournal } from "./store";
import { authEnabled, supabase } from "./supabase";

/**
 * 로그인한 사람의 학습 기록과 단어장을 서버와 맞춘다. (docs/adr/0008, docs/adr/0011)
 * 1) 아직 안 올린 답 이벤트를 올린다. id가 기본 키라 다시 보내도 한 번만 저장된다(멱등).
 * 2) 이 기기의 기준점을 한 번 올린다.
 * 3) 서버의 모든 이벤트와 기준점을 받아 합친다.
 * 4) 단어장(user_bookmarks)을 LWW(updated_at 최신 우선)로 합쳐 양방향 동기화한다.
 * 5) 마지막 통계 집계 후 6시간이 지났으면 주기 집계 RPC(maybe_refresh_question_stats)를 호출한다.
 * 실패해도 기기 기록은 그대로라 다음에 다시 하면 된다.
 */

export interface Account {
  status: "loading" | "guest" | "member";
  email?: string;
  syncing: boolean;
  lastSynced?: string;
  error?: string;
}

let account: Account = { status: authEnabled ? "loading" : "guest", syncing: false };
let currentUserId: string | undefined;
const listeners = new Set<() => void>();
const set = (patch: Partial<Account>) => {
  account = { ...account, ...patch };
  listeners.forEach((fn) => fn());
};

let started = false;
function start() {
  const sb = supabase();
  if (started || !sb) return;
  started = true;
  sb.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      const prevUserId = currentUserId;
      currentUserId = session.user.id;
      const wasSameMember = account.status === "member" && prevUserId === session.user.id;
      updateJournal((j) => forUser(j, session.user.id));
      updateBookmarks((b) => forBookmarksUser(b, session.user.id));
      set({ status: "member", email: session.user.email ?? undefined, error: undefined });
      if (!wasSameMember) void syncNow();
    } else {
      currentUserId = undefined;
      set({ status: "guest", email: undefined, lastSynced: undefined, error: undefined });
    }
  });
  window.addEventListener("online", () => void syncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow();
  });
  onBookmarkToggle(() => {
    if (account.status === "member") void syncNow();
  });
}

export function useAccount(): Account {
  return useSyncExternalStore(
    (fn) => {
      start();
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => account,
    () => account,
  );
}

export async function signIn(): Promise<string | null> {
  const sb = supabase();
  if (!sb) return null;
  set({ error: undefined });
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin },
  });
  if (error) {
    set({ error: error.message });
    return error.message;
  }
  return null;
}

/** 로그아웃해도 이 기기의 기록은 남는다(비회원 기록으로 이어서 쓴다). */
export async function signOut() {
  await supabase()?.auth.signOut();
}

interface EventRow {
  id: string;
  set_id: string;
  question_id: string;
  correct: boolean;
  unsure: boolean;
  day: string;
  answered_at: string;
}

interface BookmarkRow {
  question_id: string;
  saved: boolean;
  updated_at: string;
}

const toRow = (e: AnswerEvent): EventRow => ({
  id: e.id,
  set_id: e.setId,
  question_id: e.questionId,
  correct: e.correct,
  unsure: e.unsure,
  day: e.day,
  answered_at: e.at,
});

const fromRow = (r: EventRow): AnswerEvent => ({
  id: r.id,
  setId: r.set_id,
  questionId: r.question_id,
  correct: r.correct,
  unsure: r.unsure,
  day: r.day,
  at: new Date(r.answered_at).toISOString(),
});

const PAGE = 1000;
let running: Promise<void> | null = null;
let rerun = false;

export function syncNow(): Promise<void> {
  if (account.status !== "member") return Promise.resolve();
  if (running) {
    // 진행 중인 동기화가 끝난 뒤 새로 쌓인 이벤트를 놓치지 않도록 한 번 더 돈다.
    rerun = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (rerun) {
      rerun = false;
      void syncNow();
    }
  });
  return running;
}

async function syncBookmarks(userId: string) {
  const sb = supabase();
  if (!sb) return;
  try {
    const { data, error } = await sb
      .from("user_bookmarks")
      .select("question_id,saved,updated_at");
    if (error || !data) return;

    const remoteMap: Record<string, BookmarkEntry> = {};
    for (const row of data as BookmarkRow[]) {
      remoteMap[row.question_id] = {
        saved: row.saved,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
    }

    if (currentUserId !== userId) return;

    const local = getBookmarks();
    const toUpload: BookmarkRow[] = [];
    for (const [id, entry] of Object.entries(local.entries)) {
      const rem = remoteMap[id];
      if (!rem || entry.updatedAt > rem.updatedAt) {
        toUpload.push({ question_id: id, saved: entry.saved, updated_at: entry.updatedAt });
      }
    }

    if (toUpload.length > 0) {
      const { error: upsertErr } = await sb
        .from("user_bookmarks")
        .upsert(toUpload, { onConflict: "user_id,question_id" });
      if (upsertErr) return;
    }

    if (currentUserId !== userId) return;
    updateBookmarks((now) => mergeBookmarks(now, remoteMap, userId));
  } catch {
    // 0002 마이그레이션 전이거나 일시 오류면 학습 기록 동기화는 방해하지 않는다.
  }
}

async function run() {
  const sb = supabase();
  const userId = currentUserId;
  if (!sb || !userId) return;
  set({ syncing: true, error: undefined });
  try {
    const j = getJournal();

    // 1) 올리기
    const synced = new Set(j.synced);
    const pending = j.events.filter((e) => !synced.has(e.id));
    for (let i = 0; i < pending.length; i += PAGE) {
      const { error } = await sb
        .from("answer_events")
        .upsert(pending.slice(i, i + PAGE).map(toRow), { onConflict: "id", ignoreDuplicates: true });
      if (error) throw error;
    }
    if (!j.baselineSynced && !isEmptyProgress(j.baseline)) {
      const { error } = await sb
        .from("baselines")
        .upsert(
          { device_id: j.deviceId, progress: j.baseline },
          { onConflict: "user_id,device_id", ignoreDuplicates: true },
        );
      if (error) throw error;
    }

    // 2) 받기
    const remote: AnswerEvent[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await sb
        .from("answer_events")
        .select("id,set_id,question_id,correct,unsure,day,answered_at")
        .order("answered_at")
        .order("id")
        .range(from, from + PAGE - 1);
      if (error) throw error;
      remote.push(...(data as EventRow[]).map(fromRow));
      if (data.length < PAGE) break;
    }
    const { data: bases, error: baseError } = await sb.from("baselines").select("progress");
    if (baseError) throw baseError;

    // 동기화 도중 로그아웃했거나 계정이 바뀌었으면 결과를 버린다.
    if (currentUserId !== userId) {
      set({ syncing: false });
      return;
    }

    // 3) 합치기. 받는 동안 새로 쌓인 이벤트도 잃지 않게 최신 journal에 합친다.
    updateJournal((now) => {
      let baseline: Progress = now.baseline;
      for (const b of bases as { progress: unknown }[]) baseline = mergeBaselines(baseline, migrate(b.progress));
      const uploaded = new Set([...now.synced, ...pending.map((e) => e.id), ...remote.map((e) => e.id)]);
      return {
        ...now,
        userId,
        baseline,
        events: mergeEvents(now.events, remote),
        synced: [...uploaded],
        baselineSynced: true,
      };
    });

    // 4) 단어장 동기화 및 주기 통계 갱신 (0002 마이그레이션 전에는 조용히 건너뜀)
    await syncBookmarks(userId);
    void sb
      .rpc("maybe_refresh_question_stats")
      .then(({ data }) => {
        if (data === true) void refreshStatsCache(true);
      });

    set({ syncing: false, lastSynced: new Date().toISOString() });
  } catch (e) {
    set({ syncing: false, error: e instanceof Error ? e.message : "동기화 실패" });
  }
}
