import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { emptyProgress, grass, longestStreak, nextBox, recordSet, streak, totals, type CardState, type Progress } from "./progress";
import { pickSet, shuffleOptions } from "./session";

const withDays = (...days: string[]): Progress => {
  const p = emptyProgress();
  for (const d of days) p.days[d] = { sets: 1, correct: 6, total: 6 };
  return p;
};

describe("streak", () => {
  it("오늘 했으면 오늘부터 거꾸로 센다", () => {
    expect(streak(withDays("2026-11-27", "2026-11-28", "2026-11-29"), "2026-11-29")).toBe(3);
  });
  it("오늘 아직 안 했어도 어제까지 이어졌으면 유지된다", () => {
    expect(streak(withDays("2026-11-27", "2026-11-28"), "2026-11-29")).toBe(2);
  });
  it("어제를 건너뛰면 0", () => {
    expect(streak(withDays("2026-11-26", "2026-11-27"), "2026-11-29")).toBe(0);
  });
  it("월말·연말을 넘어가도 이어진다", () => {
    expect(streak(withDays("2026-12-31", "2027-01-01"), "2027-01-01")).toBe(2);
  });
  it("최장 기록", () => {
    expect(longestStreak(withDays("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-10"))).toBe(3);
  });
});

describe("recordSet", () => {
  it("틀린 문제는 내일, 처음 보고 맞힌 문제는 4일 뒤에 다시 나온다", () => {
    const p = recordSet(emptyProgress(), [
      { id: "a", correct: false },
      { id: "b", correct: true },
    ], "2026-11-29");
    expect(p.cards.a).toMatchObject({ box: 0, due: "2026-11-30" });
    expect(p.cards.b).toMatchObject({ box: 2, due: "2026-12-03" });
    expect(p.days["2026-11-29"]).toEqual({ sets: 1, correct: 1, total: 2 });
  });
  it("같은 날 두 번 학습하면 횟수가 쌓인다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-11-29");
    expect(p.days["2026-11-29"].sets).toBe(2);
  });
  it("복습일 전에 다시 맞혀도 상자와 복습일은 그대로다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-11-29");
    expect(p.cards.a).toMatchObject({ box: 2, due: "2026-12-03", seen: 2 });
  });
  it("복습일 전이라도 틀리면 내일 다시 나온다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: false }], "2026-11-30");
    expect(p.cards.a).toMatchObject({ box: 0, due: "2026-12-01" });
  });
  it("복습일에 맞히면 다음 상자로 간다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-12-03");
    expect(p.cards.a).toMatchObject({ box: 3, due: "2026-12-10" });
  });
});

describe("nextBox", () => {
  const card = (box: number, due: string): CardState => ({ box, due, seen: 3, correct: 3 });
  const day = "2026-11-29";

  it("간격은 성숙할수록 몇 달 단위까지 늘어난다", () => {
    expect(nextBox(card(5, day), { id: "a", correct: true }, day)).toEqual({ box: 6, due: "2027-01-28" });
    expect(nextBox(card(8, day), { id: "a", correct: true }, day)).toEqual({ box: 8, due: "2027-05-28" });
  });
  it("잘 알던 문제(30일 이상)를 틀리면 두 단계만 내려간다", () => {
    expect(nextBox(card(6, day), { id: "a", correct: false }, day).box).toBe(4);
    expect(nextBox(card(5, day), { id: "a", correct: false }, day).box).toBe(3);
  });
  it("덜 익은 문제를 틀리면 처음으로", () => {
    expect(nextBox(card(4, day), { id: "a", correct: false }, day)).toEqual({ box: 0, due: "2026-11-30" });
  });
  it("헷갈렸어요: 상자를 올리지 않고 같은 간격으로 다시", () => {
    expect(nextBox(card(3, day), { id: "a", correct: true, unsure: true }, day)).toEqual({ box: 3, due: "2026-12-06" });
  });
  it("처음 보고 헷갈렸어요: 이틀 뒤", () => {
    expect(nextBox(undefined, { id: "a", correct: true, unsure: true }, day)).toEqual({ box: 1, due: "2026-12-01" });
  });
});

describe("grass", () => {
  it("마지막 열은 이번 주(일~토)이고 미래 칸을 표시한다", () => {
    // 2026-11-29는 일요일
    const cols = grass(withDays("2026-11-29"), "2026-11-29", 4);
    expect(cols).toHaveLength(4);
    const last = cols[3];
    expect(last[0]).toMatchObject({ day: "2026-11-29", level: 1, future: false });
    expect(last[1].future).toBe(true);
  });
});

describe("pickSet", () => {
  it("영역별 2문제씩 6문제", () => {
    const set = pickSet(QUESTIONS, emptyProgress(), "2026-11-29");
    expect(set).toHaveLength(6);
    expect(set.map((q) => q.category)).toEqual([
      "spelling", "spelling", "spacing", "spacing", "vocab", "vocab",
    ]);
  });
  it("복습할 때가 된 문제를 먼저 낸다", () => {
    const target = QUESTIONS.find((q) => q.category === "vocab")!;
    const p = recordSet(emptyProgress(), [{ id: target.id, correct: false }], "2026-11-28");
    const set = pickSet(QUESTIONS, p, "2026-11-29");
    expect(set.filter((q) => q.category === "vocab")[0].id).toBe(target.id);
  });
  it("복습할 문제가 밀려 있어도 영역마다 새 문제를 1개는 낸다", () => {
    const vocab = QUESTIONS.filter((q) => q.category === "vocab");
    const overdue = vocab.slice(0, 5);
    const p = recordSet(emptyProgress(), overdue.map((q) => ({ id: q.id, correct: false })), "2026-11-20");
    const picked = pickSet(QUESTIONS, p, "2026-11-29").filter((q) => q.category === "vocab");
    expect(picked).toHaveLength(2);
    expect(picked.filter((q) => p.cards[q.id]).length).toBe(1);
    expect(picked.filter((q) => !p.cards[q.id]).length).toBe(1);
  });
  it("새 문제가 바닥나면 복습으로 모두 채운다", () => {
    const spacing = QUESTIONS.filter((q) => q.category === "spacing");
    const p = recordSet(emptyProgress(), spacing.map((q) => ({ id: q.id, correct: false })), "2026-11-20");
    const picked = pickSet(QUESTIONS, p, "2026-11-29").filter((q) => q.category === "spacing");
    expect(picked).toHaveLength(2);
    expect(picked.every((q) => p.cards[q.id])).toBe(true);
  });
  it("보기를 섞어도 정답은 그대로다", () => {
    const q = QUESTIONS[0];
    const s = shuffleOptions(q, () => 0);
    expect(s.options[s.answer]).toBe(q.options[q.answer]);
  });
});

describe("totals", () => {
  it("현행 문제 목록을 넘기면 빠진 문제는 만난 문제 수에서 제외한다", () => {
    const p = recordSet(emptyProgress(), [
      { id: "sp-keep", correct: true },
      { id: "sp-retired", correct: false },
    ], "2026-11-29");
    expect(totals(p).learned).toBe(2);
    expect(totals(p, new Set(["sp-keep"])).learned).toBe(1);
    expect(totals(p, new Set(["sp-keep"])).total).toBe(2);
  });
});
