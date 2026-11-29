import { describe, expect, it } from "vitest";
import { QUESTION_BY_ID, QUESTIONS } from "@/data/questions";
import {
  emptyBookmarks,
  forBookmarksUser,
  isBookmarked,
  listBookmarkedQuestions,
  mergeBookmarks,
  parseBookmarks,
  toggleBookmarkRecord,
} from "./bookmarks";

describe("bookmarks", () => {
  it("담아두기와 해제를 반복해도 LWW 툼스톤으로 깔끔하게 토글된다", () => {
    const id = QUESTIONS[0].id;
    const t1 = new Date("2026-11-29T10:00:00.000Z");
    const t2 = new Date("2026-11-29T10:05:00.000Z");

    const added = toggleBookmarkRecord(emptyBookmarks(), id, t1);
    expect(isBookmarked(added, id)).toBe(true);
    expect(added.entries[id]).toEqual({ saved: true, updatedAt: t1.toISOString() });

    const removed = toggleBookmarkRecord(added, id, t2);
    expect(isBookmarked(removed, id)).toBe(false);
    expect(removed.entries[id]).toEqual({ saved: false, updatedAt: t2.toISOString() });
  });

  it("v1 형식을 자동으로 v2로 이전하고 최신 순·영역 필터가 동작한다", () => {
    const sp = QUESTIONS.find((q) => q.category === "spelling")!;
    const vc = QUESTIONS.find((q) => q.category === "vocab")!;
    const store = parseBookmarks({
      version: 1,
      items: {
        [sp.id]: "2026-11-28T09:00:00.000Z",
        [vc.id]: "2026-11-29T09:00:00.000Z",
        "retired-id": "2026-11-29T12:00:00.000Z",
      },
    });

    const all = listBookmarkedQuestions(store, QUESTION_BY_ID, "all");
    expect(all.map((x) => x.q.id)).toEqual([vc.id, sp.id]);

    const onlyVocab = listBookmarkedQuestions(store, QUESTION_BY_ID, "vocab");
    expect(onlyVocab.map((x) => x.q.id)).toEqual([vc.id]);
  });

  it("여러 기기에서 합칠 때 더 최신 시각의 담기/해제가 이긴다(LWW)", () => {
    const id = QUESTIONS[0].id;
    const local = parseBookmarks({
      version: 2,
      entries: {
        [id]: { saved: false, updatedAt: "2026-11-29T12:00:00.000Z" },
      },
    });
    const mergedOlderRemote = mergeBookmarks(local, {
      [id]: { saved: true, updatedAt: "2026-11-29T10:00:00.000Z" },
    });
    expect(isBookmarked(mergedOlderRemote, id)).toBe(false);

    const mergedNewerRemote = mergeBookmarks(local, {
      [id]: { saved: true, updatedAt: "2026-11-29T13:00:00.000Z" },
    });
    expect(isBookmarked(mergedNewerRemote, id)).toBe(true);
  });

  it("다른 계정으로 전환하면 이전 계정의 단어장을 비운다", () => {
    const u1 = "11111111-1111-4111-8111-111111111111";
    const u2 = "22222222-2222-4222-8222-222222222222";
    const s1 = forBookmarksUser(toggleBookmarkRecord(emptyBookmarks(), QUESTIONS[0].id), u1);
    expect(Object.keys(s1.entries)).toHaveLength(1);

    const s2 = forBookmarksUser(s1, u2);
    expect(s2.userId).toBe(u2);
    expect(Object.keys(s2.entries)).toHaveLength(0);
  });
});
