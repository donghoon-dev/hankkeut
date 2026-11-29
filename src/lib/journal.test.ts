import { describe, expect, it } from "vitest";
import { mergeBaselines, mergeEvents, parseJournal, replay, toEvents, type AnswerEvent } from "./journal";
import { emptyProgress, recordSet, type Answer } from "./progress";

const set1: Answer[] = [
  { id: "a", correct: true },
  { id: "b", correct: false },
];
const set2: Answer[] = [
  { id: "a", correct: true, unsure: true },
  { id: "c", correct: true },
];

describe("replay", () => {
  it("이벤트를 다시 계산하면 recordSet을 차례로 부른 것과 같다", () => {
    const e1 = toEvents(set1, "2026-11-29", new Date("2026-11-29T09:00:00Z"));
    const e2 = toEvents(set2, "2026-12-03", new Date("2026-12-03T09:00:00Z"));
    const direct = recordSet(recordSet(emptyProgress(), set1, "2026-11-29"), set2, "2026-12-03");
    expect(replay(emptyProgress(), [...e1, ...e2])).toEqual(direct);
  });
  it("이벤트가 어떤 순서로 와도 결과가 같다 (두 기기에서 합쳐도 충돌 없음)", () => {
    const e1 = toEvents(set1, "2026-11-29", new Date("2026-11-29T09:00:00Z"));
    const e2 = toEvents(set2, "2026-12-03", new Date("2026-12-03T09:00:00Z"));
    expect(replay(emptyProgress(), [...e2, ...e1].reverse())).toEqual(replay(emptyProgress(), [...e1, ...e2]));
  });
  it("학습 1회는 하루 기록 한 번으로 센다", () => {
    const p = replay(emptyProgress(), toEvents(set1, "2026-11-29"));
    expect(p.days["2026-11-29"]).toEqual({ sets: 1, correct: 1, total: 2 });
  });
});

describe("mergeEvents", () => {
  it("같은 id는 한 번만 센다 (다시 보내도 중복 없음)", () => {
    const e = toEvents(set1, "2026-11-29");
    const merged = mergeEvents(e, [...e, ...e]);
    expect(merged).toHaveLength(2);
  });
});

describe("mergeBaselines", () => {
  const a = recordSet(emptyProgress(), [{ id: "x", correct: true }], "2026-11-01");
  const b = recordSet(recordSet(emptyProgress(), [{ id: "x", correct: false }], "2026-11-01"), [{ id: "x", correct: true }], "2026-11-02");
  it("문제마다 더 많이 푼 쪽을 쓴다", () => {
    expect(mergeBaselines(a, b).cards.x.seen).toBe(2);
    expect(mergeBaselines(b, a).cards.x.seen).toBe(2);
  });
  it("같은 기준점을 여러 번 합쳐도 결과가 같다", () => {
    const once = mergeBaselines(a, b);
    expect(mergeBaselines(once, b)).toEqual(once);
  });
});

describe("parseJournal", () => {
  it("모르는 형식은 버린다", () => {
    expect(parseJournal({ version: 1 })).toBeNull();
    expect(parseJournal(null)).toBeNull();
  });
  it("빠진 필드는 기본값으로 채운다", () => {
    const j = parseJournal({ version: 2, events: [{ id: "e" } as AnswerEvent] })!;
    expect(j.events).toHaveLength(1);
    expect(j.synced).toEqual([]);
    expect(typeof j.deviceId).toBe("string");
  });
});
