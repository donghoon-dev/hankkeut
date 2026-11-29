import { tidy } from "../lib/text";
import type { Reference } from "./types";

// 국립국어원 「한국어 어문 규범」 원문 (2017. 3. 28. 시행 고시본)
export const SPELLING_RULES_URL =
  "https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0001";
export const STANDARD_RULES_URL =
  "https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0002";

/** 콘텐츠 JSON에 저장하는 출처 형태. URL은 저장하지 않고 여기서 만든다. */
export type RawRef =
  | { kind: "rule"; detail: string }
  | { kind: "standard"; detail: string }
  | { kind: "dict"; word: string; query?: string };

export function resolveRef(ref: RawRef): Reference {
  switch (ref.kind) {
    case "rule":
      return { source: "한글 맞춤법", detail: tidy(ref.detail), url: SPELLING_RULES_URL };
    case "standard":
      return { source: "표준어 규정", detail: tidy(ref.detail), url: STANDARD_RULES_URL };
    case "dict":
      return {
        source: "표준국어대사전",
        detail: tidy(`'${ref.word}'`),
        // '-데' 같은 어미는 하이픈째 검색하면 0건이라 검색어(query)를 따로 둔다.
        url: `https://kdict.korean.go.kr/standard/search/searchResult.do?searchKeyword=${encodeURIComponent(ref.query ?? ref.word)}`,
      };
  }
}
