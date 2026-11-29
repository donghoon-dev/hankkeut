import { describe, expect, it } from "vitest";
import { QUESTION_BY_ID, QUESTIONS } from "@/data/questions";
import { listBookmarkedQuestions, parseBookmarks, toggleBookmarkRecord } from "./bookmarks";

describe("bookmarks", () => {
  it("담아두기와 해제를 반복해도 깔끔하게 토글된다", () => {
    const id = QUESTIONS[0].id;
    const t1 = new Date("2026-11-29T10:00:00Z");
    const added = toggleBookmarkRecord({ version: 1, items: {} }, id, t1);
    expect(added.items[id]).toBe(t1.toISOString());

    const removed = toggleBookmarkRecord(added, id);
    expect(removed.items[id]).toBeUndefined();
  });

  it("최신 담은 순으로 정렬되고 영역 필터와 없는 문제 제외가 동작한다", () => {
    const sp = QUESTIONS.find((q) => q.category === "spelling")!;
    const vc = QUESTIONS.find((q) => q.category === "vocab")!;
    const store = parseBookmarks({
      version: 1,
      items: {
        [sp.id]: "2026-11-28T09:00:00Z",
        [vc.id]: "2026-11-29T09:00:00Z",
        "retired-id": "2026-11-29T12:00:00Z",
      },
    });

    const all = listBookmarkedQuestions(store, QUESTION_BY_ID, "all");
    expect(all.map((x) => x.q.id)).toEqual([vc.id, sp.id]);

    const onlyVocab = listBookmarkedQuestions(store, QUESTION_BY_ID, "vocab");
    expect(onlyVocab.map((x) => x.q.id)).toEqual([vc.id]);
  });
});
