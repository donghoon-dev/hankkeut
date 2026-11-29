import { describe, expect, it } from "vitest";
import { spacingDiff, tidy } from "./text";

describe("tidy", () => {
  it("어미 표기의 하이픈을 줄바꿈 없는 하이픈으로 바꾼다", () => {
    expect(tidy("'-던지'와 '-(으)ㄹ게'와 '-ㄹ수록'")).toBe("'‑던지'와 '‑(으)ㄹ게'와 '‑ㄹ수록'");
  });
  it("조항 번호와 붙임 사이는 줄이 끊기지 않게 묶는다", () => {
    expect(tidy("제35항 [붙임 2]")).toBe("제35항\u00a0[붙임\u00a02]");
  });
});

describe("spacingDiff", () => {
  it("띄어쓰기가 다른 자리를 space와 join으로 표시한다", () => {
    const opts = ["나도 할 수 있다.", "나도 할수 있다."];
    expect(spacingDiff(opts[0], opts)).toEqual([
      { kind: "text", text: "나도 할" },
      { kind: "space" },
      { kind: "text", text: "수 있다." },
    ]);
    expect(spacingDiff(opts[1], opts)).toEqual([
      { kind: "text", text: "나도 할" },
      { kind: "join" },
      { kind: "text", text: "수 있다." },
    ]);
  });
  it("글자 자체가 다르면 null을 돌려준다", () => {
    expect(spacingDiff("된다", ["된다", "안 된다"])).toBeNull();
  });
});
