"use client";

import { useSyncExternalStore } from "react";
import { today, type DateKey } from "./date";
import { loadJournal, replay, saveJournal, toEvents, type Journal } from "./journal";
import type { Answer, Progress } from "./progress";

// 기기 저장소의 학습 기록(journal)을 React에 연결한다. 서버 렌더링 때는 null(로딩 상태).
// 화면에는 journal을 다시 계산한 Progress를 준다. (docs/adr/0008)
let journal: Journal | null = null;
let progress: Progress | null = null;
const listeners = new Set<() => void>();

function load() {
  journal = loadJournal();
  progress = replay(journal.baseline, journal.events);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("hankkeut:")) {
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

function getSnapshot(): Progress {
  if (!progress) load();
  return progress!;
}

export function useProgress(): Progress | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function getJournal(): Journal {
  if (!journal) load();
  return journal!;
}

/** journal을 바꾸고 저장한 뒤 화면을 갱신한다. */
export function updateJournal(change: (j: Journal) => Journal) {
  const next = change(getJournal());
  const recompute = next.baseline !== journal!.baseline || next.events !== journal!.events;
  journal = next;
  if (recompute) progress = replay(next.baseline, next.events);
  saveJournal(next);
  listeners.forEach((fn) => fn());
}

/** 학습 1회를 마쳤을 때. 답을 이벤트로 쌓는다. */
export function recordAnswers(answers: Answer[], day: DateKey) {
  updateJournal((j) => ({ ...j, events: [...j.events, ...toEvents(answers, day)] }));
}

// 앱을 열어 둔 채 자정을 넘겼을 때 화면 날짜가 자동으로 바뀌게 한다.
let currentDay: DateKey = today();
const dayListeners = new Set<() => void>();
let dayStarted = false;

function refreshDay() {
  const next = today();
  if (next !== currentDay) {
    currentDay = next;
    dayListeners.forEach((fn) => fn());
  }
}

export function useToday(): DateKey {
  return useSyncExternalStore(
    (fn) => {
      if (!dayStarted) {
        dayStarted = true;
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") refreshDay();
        });
        window.addEventListener("focus", refreshDay);
      }
      dayListeners.add(fn);
      refreshDay();
      return () => dayListeners.delete(fn);
    },
    () => currentDay,
    () => currentDay,
  );
}
