import { describe, expect, it } from "vitest";
import { emptyJournal, forUser, mergeBaselines, mergeEvents, parseJournal, replay, toEvents, type AnswerEvent } from "./journal";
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
  it("기기 시계가 어긋나도 날짜(day) 순서대로 다시 계산한다", () => {
    const e1 = toEvents([{ id: "a", correct: true }], "2026-11-29", new Date("2026-11-29T15:00:00Z"));
    // 다음 복습일(2026-12-03) 기록의 UTC 시각이 시계 오차로 앞서 있어도 날짜순으로 처리된다.
    const e2 = toEvents([{ id: "a", correct: true }], "2026-12-03", new Date("2026-11-29T14:00:00Z"));
    const p = replay(emptyProgress(), [...e2, ...e1]);
    expect(p.cards.a).toMatchObject({ box: 3, due: "2026-12-10" });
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
    expect(j.deviceId).toMatch(/^[0-9a-f-]{36}$/i);
  });
  it("손상된 deviceId는 새 UUID로 바꾼다", () => {
    const j = parseJournal({ version: 2, deviceId: "not-a-uuid" })!;
    expect(j.deviceId).not.toBe("not-a-uuid");
    expect(j.deviceId).toMatch(/^[0-9a-f-]{36}$/i);
  });
});

describe("forUser", () => {
  const userA = "11111111-1111-4111-8111-111111111111";
  const userB = "22222222-2222-4222-8222-222222222222";

  it("비회원 기록에 처음 로그인하면 기존 기록을 유지한 채 계정을 연결한다", () => {
    const guest = { ...emptyJournal(), events: toEvents(set1, "2026-11-29") };
    const bound = forUser(guest, userA);
    expect(bound.userId).toBe(userA);
    expect(bound.events).toEqual(guest.events);
  });
  it("같은 계정으로 다시 로그인하면 저널을 그대로 둔다", () => {
    const a = { ...emptyJournal(), userId: userA, events: toEvents(set1, "2026-11-29") };
    expect(forUser(a, userA)).toBe(a);
  });
  it("다른 계정으로 전환하면 이전 계정 기록을 비우고 새 저널로 시작한다", () => {
    const a = { ...emptyJournal(), userId: userA, events: toEvents(set1, "2026-11-29"), synced: ["x"], baselineSynced: true };
    const b = forUser(a, userB);
    expect(b.userId).toBe(userB);
    expect(b.events).toEqual([]);
    expect(b.synced).toEqual([]);
    expect(b.baselineSynced).toBe(false);
  });
});
