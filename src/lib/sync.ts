"use client";

import { useSyncExternalStore } from "react";
import { forUser, isEmptyProgress, mergeBaselines, mergeEvents, type AnswerEvent } from "./journal";
import { migrate, type Progress } from "./progress";
import { getJournal, updateJournal } from "./store";
import { authEnabled, supabase } from "./supabase";

/**
 * 로그인한 사람의 기록을 서버와 맞춘다. (docs/adr/0008)
 * 1) 아직 안 올린 이벤트를 올린다. id가 기본 키라 다시 보내도 한 번만 저장된다(멱등).
 * 2) 이 기기의 기준점을 한 번 올린다.
 * 3) 서버의 모든 이벤트와 기준점을 받아 합친다.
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
        .upsert({ device_id: j.deviceId, progress: j.baseline }, { onConflict: "user_id,device_id", ignoreDuplicates: true });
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
    set({ syncing: false, lastSynced: new Date().toISOString() });
  } catch (e) {
    set({ syncing: false, error: e instanceof Error ? e.message : "동기화 실패" });
  }
}
