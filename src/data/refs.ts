import { tidy } from "../lib/text";
import type { Reference } from "./types";

// 국립국어원 「한국어 어문 규범」 원문 (2017. 3. 28. 시행 고시본)
export const SPELLING_RULES_URL =
  "https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0001";
export const STANDARD_RULES_URL =
  "https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0002";

// 국립국어원 어문 규범 페이지의 조항별 HTML 앵커(#a번호). 2026-11-29 원문 HTML에서 추출.
const SPELLING_ANCHOR: Record<number, string> = {
  1: "a221", 2: "a222", 3: "a223", 4: "a224", 5: "a225", 6: "a278", 7: "a227", 8: "a228", 9: "a229", 10: "a230",
  11: "a231", 12: "a232", 13: "a233", 14: "a234", 15: "a235", 16: "a236", 17: "a237", 18: "a238", 19: "a239", 20: "a240",
  21: "a241", 22: "a242", 23: "a243", 24: "a244", 25: "a245", 26: "a246", 27: "a247", 28: "a248", 29: "a249", 30: "a250",
  31: "a251", 32: "a252", 33: "a253", 34: "a254", 35: "a255", 36: "a256", 37: "a257", 38: "a258", 39: "a259", 40: "a260",
  41: "a261", 42: "a262", 43: "a263", 44: "a264", 45: "a265", 46: "a266", 47: "a267", 48: "a268", 49: "a269", 50: "a270",
  51: "a271", 52: "a272", 53: "a273", 54: "a274", 55: "a275", 56: "a276", 57: "a277",
};

// 「표준어 규정」 제1부 표준어 사정 원칙(제1항~제26항)
const STANDARD_ANCHOR: Record<number, string> = {
  1: "a350", 2: "a351", 3: "a357", 4: "a358", 5: "a359", 6: "a360", 7: "a362", 8: "a363", 9: "a364", 10: "a365",
  11: "a366", 12: "a367", 13: "a368", 14: "a369", 15: "a370", 16: "a371", 17: "a372", 18: "a373", 19: "a374", 20: "a380",
  21: "a381", 22: "a382", 23: "a383", 24: "a384", 25: "a385", 26: "a386",
};

function withAnchor(base: string, detail: string, map: Record<number, string>): string {
  const m = detail.match(/^제(\d+)항/);
  const anchor = m ? map[Number(m[1])] : undefined;
  return anchor ? `${base}#${anchor}` : base;
}

/** 콘텐츠 JSON에 저장하는 출처 형태. URL은 저장하지 않고 여기서 만든다. */
export type RawRef =
  | { kind: "rule"; detail: string }
  | { kind: "standard"; detail: string }
  | { kind: "dict"; word: string; query?: string };

export function resolveRef(ref: RawRef): Reference {
  switch (ref.kind) {
    case "rule":
      return {
        source: "한글 맞춤법",
        detail: tidy(ref.detail),
        url: withAnchor(SPELLING_RULES_URL, ref.detail, SPELLING_ANCHOR),
      };
    case "standard":
      return {
        source: "표준어 규정",
        detail: tidy(ref.detail),
        url: withAnchor(STANDARD_RULES_URL, ref.detail, STANDARD_ANCHOR),
      };
    case "dict":
      return {
        source: "표준국어대사전",
        detail: tidy(`'${ref.word}'`),
        // '-데' 같은 어미는 하이픈째 검색하면 0건이라 검색어(query)를 따로 둔다.
        url: `https://kdict.korean.go.kr/standard/search/searchResult.do?searchKeyword=${encodeURIComponent(ref.query ?? ref.word)}`,
      };
  }
}
