export type Category = "spelling" | "spacing" | "vocab";

export const CATEGORY_LABEL: Record<Category, string> = {
  spelling: "맞춤법",
  spacing: "띄어쓰기",
  vocab: "어휘",
};

export type RefSource = "한글 맞춤법" | "표준어 규정" | "표준국어대사전";

export interface Reference {
  source: RefSource;
  /** 조항 번호나 표제어. 예: "제42항", "'금세'" */
  detail: string;
  url: string;
}

export interface WordNote {
  word: string;
  hanja?: string;
  meaning: string;
}

export interface Question {
  id: string;
  category: Category;
  /** 질문. 빈칸은 ___ 로 표시 */
  prompt: string;
  options: string[];
  answer: number;
  /** 왜 그런지 한두 문장 */
  explanation: string;
  /** 바르게 쓴 예문 */
  example: string;
  /** 헷갈리는 말들의 뜻 (어휘 문제는 필수) */
  words?: WordNote[];
  refs: Reference[];
}
