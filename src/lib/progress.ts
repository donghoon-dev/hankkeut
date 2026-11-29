import { addDays, fromKey, type DateKey } from "./date";

/**
 * 학습 기록의 집계 상태(Progress). 원본은 journal.ts(이벤트 로그)에 저장되고,
 * 이 구조는 기준점(baseline)과 화면 계산에 쓰인다. (docs/adr/0008)
 */
export interface CardState {
  /** 라이트너 상자 번호. 0 = 방금 틀림, 클수록 잘 아는 문제 */
  box: number;
  /** 다음에 다시 낼 날 */
  due: DateKey;
  seen: number;
  correct: number;
}

export interface DayLog {
  sets: number;
  correct: number;
  total: number;
}

export interface Progress {
  version: 1;
  cards: Record<string, CardState>;
  days: Record<DateKey, DayLog>;
}

/**
 * 상자별 복습 간격(일). 잘 아는 문제일수록 간격이 길어진다(Anki의 성숙도와 같은 생각).
 * 상자 번호는 저장 기록에 그대로 남으므로 앞쪽 값을 바꾸지 말고 뒤에만 덧붙인다.
 */
export const INTERVALS = [1, 2, 4, 7, 15, 30, 60, 120, 180];

/** 처음 본 문제를 맞히면 바로 이 상자로 간다(4일 뒤). 이미 아는 문제를 이틀 만에 다시 풀지 않게. */
export const FIRST_CORRECT_BOX = 2;

/** 이 상자(30일) 이상에서 틀리면 처음으로 돌리지 않고 LAPSE_DROP 상자만 내린다. */
export const MATURE_BOX = 5;
export const LAPSE_DROP = 2;

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, days: {} });

export interface Answer {
  id: string;
  correct: boolean;
  /** 맞혔지만 "헷갈렸어요"를 누름. 간격을 늘리지 않는다. */
  unsure?: boolean;
  /** 이번 학습에서 사용자가 고른 보기 문구(결과 화면 표시용, 서버·저장소에는 남기지 않는다). */
  chosen?: string;
}

/** 답 하나로 다음 상자를 정한다. (docs/product/learning-design.md) */
export function nextBox(prev: CardState | undefined, a: Answer, day: DateKey): { box: number; due: DateKey } {
  const at = (box: number) => ({ box, due: addDays(day, INTERVALS[box]) });
  if (!a.correct) {
    // 잘 알던 문제는 한 번 틀렸다고 처음으로 돌리지 않는다.
    return at(prev && prev.box >= MATURE_BOX ? prev.box - LAPSE_DROP : 0);
  }
  // 복습일 전에 다시 푼 문제(같은 날 '한 번 더' 등)는 맞혀도 그대로다.
  if (prev && prev.due > day) return { box: prev.box, due: prev.due };
  if (a.unsure) return at(prev ? prev.box : 1);
  return at(prev ? Math.min(prev.box + 1, INTERVALS.length - 1) : FIRST_CORRECT_BOX);
}

/** 학습 1회(6문제)를 마쳤을 때 기록을 갱신한다. 원본은 건드리지 않는다. */
export function recordSet(p: Progress, answers: Answer[], day: DateKey): Progress {
  const cards = { ...p.cards };
  for (const a of answers) {
    const prev = cards[a.id];
    cards[a.id] = {
      ...nextBox(prev, a, day),
      seen: (prev?.seen ?? 0) + 1,
      correct: (prev?.correct ?? 0) + (a.correct ? 1 : 0),
    };
  }
  const prevDay = p.days[day] ?? { sets: 0, correct: 0, total: 0 };
  const days = {
    ...p.days,
    [day]: {
      sets: prevDay.sets + 1,
      correct: prevDay.correct + answers.filter((a) => a.correct).length,
      total: prevDay.total + answers.length,
    },
  };
  return { ...p, cards, days };
}

const done = (p: Progress, day: DateKey) => (p.days[day]?.sets ?? 0) > 0;

/**
 * 연속 학습 일수. 오늘 아직 안 했어도 어제까지 이어졌으면 끊긴 게 아니다.
 * (오늘이 끝나기 전까지는 기회가 있으므로)
 */
export function streak(p: Progress, day: DateKey): number {
  let cursor = done(p, day) ? day : addDays(day, -1);
  let count = 0;
  while (done(p, cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function longestStreak(p: Progress): number {
  const keys = Object.keys(p.days).filter((k) => done(p, k)).sort();
  let best = 0;
  let run = 0;
  let prev: DateKey | null = null;
  for (const k of keys) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

export interface GrassCell {
  day: DateKey;
  level: 0 | 1 | 2 | 3 | 4;
  sets: number;
  future: boolean;
}

/** 잔디: 일요일 시작 주 단위 열. 마지막 열이 이번 주. */
export function grass(p: Progress, day: DateKey, weeks: number): GrassCell[][] {
  const weekday = fromKey(day).getDay();
  const start = addDays(day, -weekday - (weeks - 1) * 7);
  const columns: GrassCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: GrassCell[] = [];
    for (let d = 0; d < 7; d++) {
      const key = addDays(start, w * 7 + d);
      const sets = p.days[key]?.sets ?? 0;
      col.push({
        day: key,
        sets,
        level: Math.min(sets, 4) as GrassCell["level"],
        future: key > day,
      });
    }
    columns.push(col);
  }
  return columns;
}

export function totals(p: Progress, activeIds?: ReadonlySet<string> | ReadonlyMap<string, unknown>) {
  let correct = 0;
  let total = 0;
  for (const d of Object.values(p.days)) {
    correct += d.correct;
    total += d.total;
  }
  const learned = activeIds
    ? Object.keys(p.cards).filter((id) => activeIds.has(id)).length
    : Object.keys(p.cards).length;
  return { correct, total, learned };
}

/** 오늘 복습할 때가 된(due <= day) 문제 수를 센다. */
export function dueCount(
  p: Progress,
  day: DateKey,
  activeIds?: ReadonlySet<string> | ReadonlyMap<string, unknown>,
): number {
  let count = 0;
  for (const [id, card] of Object.entries(p.cards)) {
    if (activeIds && !activeIds.has(id)) continue;
    if (card.due <= day) count++;
  }
  return count;
}

// ---- 저장 형식 ----

/** 저장된 Progress를 읽는다. 저장은 journal.ts가 맡는다. */
export function migrate(raw: unknown): Progress {
  if (raw && typeof raw === "object" && (raw as Progress).version === 1) {
    const p = raw as Progress;
    return { version: 1, cards: p.cards ?? {}, days: p.days ?? {} };
  }
  return emptyProgress();
}
