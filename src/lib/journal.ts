import type { DateKey } from "./date";
import { emptyProgress, migrate, recordSet, type Answer, type DayLog, type Progress } from "./progress";

/**
 * 학습 기록의 원본: 답 하나하나(이벤트)와, 이벤트 도입 전 기록(기준점).
 * 화면에 보이는 Progress는 기준점 위에 이벤트를 차례로 다시 계산해서 만든다. (docs/adr/0008)
 * 이벤트는 고치거나 지우지 않는다. 같은 id는 한 번만 센다.
 */
export interface AnswerEvent {
  id: string;
  setId: string;
  questionId: string;
  correct: boolean;
  unsure: boolean;
  /** 푼 날(기기 현지 날짜) */
  day: DateKey;
  /** 푼 시각(ISO 8601). 다시 계산할 때 순서를 정한다. */
  at: string;
}

export interface Journal {
  version: 2;
  /** 이 기기를 구분하는 id. 기준점을 서버에 올릴 때 쓴다. */
  deviceId: string;
  /** 마지막으로 동기화한 계정 id. 다른 계정으로 바뀔 때 기록이 섞이지 않게 구분한다. */
  userId?: string;
  baseline: Progress;
  events: AnswerEvent[];
  /** 서버에 올라간 이벤트 id */
  synced: string[];
  baselineSynced: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

export const uuid = () => crypto.randomUUID();

export const emptyJournal = (): Journal => ({
  version: 2,
  deviceId: uuid(),
  baseline: emptyProgress(),
  events: [],
  synced: [],
  baselineSynced: false,
});

/**
 * 로그인한 계정에 맞게 저널을 정리한다.
 * - 비회원(userId 없음)에서 첫 로그인: 기존 기록을 그대로 이 계정에 연결한다.
 * - 같은 계정 재로그인: 그대로 이어서 쓴다.
 * - 다른 계정으로 전환: 이전 계정의 기록과 이벤트 id가 섞이지 않게 새 저널로 시작한다.
 */
export function forUser(j: Journal, userId: string): Journal {
  if (j.userId && j.userId !== userId) return { ...emptyJournal(), userId };
  if (j.userId === userId) return j;
  return { ...j, userId };
}

/** 학습 1회의 답을 이벤트로 만든다. */
export function toEvents(answers: Answer[], day: DateKey, now: Date = new Date()): AnswerEvent[] {
  const setId = uuid();
  return answers.map((a, i) => ({
    id: uuid(),
    setId,
    questionId: a.id,
    correct: a.correct,
    unsure: Boolean(a.unsure),
    day,
    // 같은 학습 안의 순서를 지키려고 1ms씩 늘린다.
    at: new Date(now.getTime() + i).toISOString(),
  }));
}

/** 기준점 위에 이벤트를 날짜·시간순으로, 학습 1회 단위로 다시 계산한다. */
export function replay(baseline: Progress, events: AnswerEvent[]): Progress {
  const sorted = [...events].sort(
    (a, b) => a.day.localeCompare(b.day) || a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
  );
  const sets = new Map<string, AnswerEvent[]>();
  for (const e of sorted) {
    const list = sets.get(e.setId);
    if (list) list.push(e);
    else sets.set(e.setId, [e]);
  }
  let p = baseline;
  for (const list of sets.values()) {
    const answers = list.map((e) => ({ id: e.questionId, correct: e.correct, unsure: e.unsure }));
    p = recordSet(p, answers, list[0].day);
  }
  return p;
}

/** 이벤트 합치기. 같은 id는 하나만 남긴다. */
export function mergeEvents(a: AnswerEvent[], b: AnswerEvent[]): AnswerEvent[] {
  const byId = new Map(a.map((e) => [e.id, e]));
  for (const e of b) if (!byId.has(e.id)) byId.set(e.id, e);
  return [...byId.values()];
}

/**
 * 기준점 합치기(여러 기기에서 비회원으로 쓰다 가입한 경우).
 * 문제마다 더 많이 푼 쪽, 날짜마다 더 큰 값을 쓴다. 같은 기준점을 여러 번 합쳐도 결과가 같다.
 */
export function mergeBaselines(a: Progress, b: Progress): Progress {
  const cards = { ...a.cards };
  for (const [id, card] of Object.entries(b.cards)) {
    const mine = cards[id];
    if (!mine || card.seen > mine.seen || (card.seen === mine.seen && card.due > mine.due)) cards[id] = card;
  }
  const days: Record<DateKey, DayLog> = { ...a.days };
  for (const [day, log] of Object.entries(b.days)) {
    const mine = days[day];
    days[day] = mine
      ? {
          sets: Math.max(mine.sets, log.sets),
          correct: Math.max(mine.correct, log.correct),
          total: Math.max(mine.total, log.total),
        }
      : log;
  }
  return { version: 1, cards, days };
}

export const isEmptyProgress = (p: Progress) =>
  Object.keys(p.cards).length === 0 && Object.keys(p.days).length === 0;

// ---- 저장소 ----

const KEY = "hankkeut:journal";
/** 이벤트 도입 전 저장 키. 첫 실행 때 기준점으로 옮기고, 혹시 몰라 지우지 않는다. */
const LEGACY_KEY = "hankkeut:progress";

export function parseJournal(raw: unknown): Journal | null {
  if (!raw || typeof raw !== "object" || (raw as Journal).version !== 2) return null;
  const j = raw as Journal;
  return {
    version: 2,
    deviceId: isUuid(j.deviceId) ? j.deviceId : uuid(),
    ...(isUuid(j.userId) ? { userId: j.userId } : {}),
    baseline: migrate(j.baseline),
    events: Array.isArray(j.events) ? j.events : [],
    synced: Array.isArray(j.synced) ? j.synced : [],
    baselineSynced: Boolean(j.baselineSynced),
  };
}

export function loadJournal(): Journal {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const saved = parseJournal(raw);
    if (saved) {
      // 손상된 deviceId가 새로 채워졌으면 실행할 때마다 바뀌지 않게 저장한다.
      if ((raw as { deviceId?: unknown })?.deviceId !== saved.deviceId) saveJournal(saved);
      return saved;
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    const fresh = { ...emptyJournal(), baseline: legacy ? migrate(JSON.parse(legacy)) : emptyProgress() };
    // 기기 id가 실행할 때마다 바뀌지 않게 바로 저장한다.
    saveJournal(fresh);
    return fresh;
  } catch {
    return emptyJournal();
  }
}

export function saveJournal(j: Journal) {
  try {
    localStorage.setItem(KEY, JSON.stringify(j));
  } catch {
    // 저장 공간이 막힌 환경(시크릿 모드 등)에서는 이번 세션만 기억한다.
  }
}
