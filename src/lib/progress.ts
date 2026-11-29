import { addDays, fromKey, type DateKey } from "./date";

/**
 * 학습 기록. 지금은 기기(localStorage)에만 저장한다. (docs/adr/0002)
 * 구조를 바꾸면 version을 올리고 migrate()에 변환을 추가한다.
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

/** 상자별 복습 간격(일). 틀리면 0번 상자로 돌아가 내일 다시 나온다. */
export const INTERVALS = [1, 2, 4, 7, 15, 30];

/** 처음 본 문제를 맞히면 바로 이 상자로 간다(4일 뒤). 이미 아는 문제를 이틀 만에 다시 풀지 않게. */
export const FIRST_CORRECT_BOX = 2;

export const emptyProgress = (): Progress => ({ version: 1, cards: {}, days: {} });

export interface Answer {
  id: string;
  correct: boolean;
}

/** 학습 1회(6문제)를 마쳤을 때 기록을 갱신한다. 원본은 건드리지 않는다. */
export function recordSet(p: Progress, answers: Answer[], day: DateKey): Progress {
  const cards = { ...p.cards };
  for (const { id, correct } of answers) {
    const prev = cards[id];
    // 복습일 전에 다시 푼 문제(같은 날 '한 번 더' 등)는 맞혀도 상자를 올리지 않는다.
    const early = prev !== undefined && prev.due > day;
    let box: number;
    let due: DateKey;
    if (!correct) {
      box = 0;
      due = addDays(day, INTERVALS[0]);
    } else if (early) {
      box = prev.box;
      due = prev.due;
    } else {
      box = prev ? Math.min(prev.box + 1, INTERVALS.length - 1) : FIRST_CORRECT_BOX;
      due = addDays(day, INTERVALS[box]);
    }
    cards[id] = {
      box,
      due,
      seen: (prev?.seen ?? 0) + 1,
      correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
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

export function totals(p: Progress) {
  let correct = 0;
  let total = 0;
  for (const d of Object.values(p.days)) {
    correct += d.correct;
    total += d.total;
  }
  return { correct, total, learned: Object.keys(p.cards).length };
}

// ---- 저장소 ----

const KEY = "hankkeut:progress";

export function migrate(raw: unknown): Progress {
  if (raw && typeof raw === "object" && (raw as Progress).version === 1) {
    const p = raw as Progress;
    return { version: 1, cards: p.cards ?? {}, days: p.days ?? {} };
  }
  return emptyProgress();
}

export function loadProgress(): Progress {
  try {
    const text = localStorage.getItem(KEY);
    return text ? migrate(JSON.parse(text)) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // 저장 공간이 막힌 환경(시크릿 모드 등)에서는 이번 세션만 기억한다.
  }
}
