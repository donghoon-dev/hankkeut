export interface ReleaseNote {
  /** SemVer 형식(예: "0.1.0"). docs/adr/0009-versioning-and-changelog.md */
  version: string;
  /** 배포 날짜 (YYYY-MM-DD) */
  date: string;
  /** 이번 버전을 한 줄로 요약하는 제목 */
  title: string;
  /** 사용자에게 보여 줄 변경 사항 (해요체) */
  items: string[];
}

/** 최신 버전이 맨 위. package.json의 version 및 CHANGELOG.md와 일치해야 한다. */
export const RELEASES: ReleaseNote[] = [
  {
    version: "0.1.0",
    date: "2026-11-29",
    title: "첫 공개",
    items: [
      "맞춤법 76 · 띄어쓰기 59 · 어휘 62, 총 197문제를 국립국어원 원문 출처와 함께 수록했어요.",
      "라이트너 간격 반복(1~180일), '헷갈렸어요', 틀린 문제 마지막 한 번 더 복습 흐름을 만들었어요.",
      "연속 학습 일수와 최근 18주 잔디 그래프를 홈 화면에 넣었어요.",
      "해설 근거 칩을 누르면 국립국어원 「한글 맞춤법」·「표준어 사정 원칙」 해당 조항으로 바로 이동해요.",
      "로그인 없이 바로 쓸 수 있고, 원하면 Google 로그인으로 여러 기기에서 학습 기록을 동기화할 수 있어요.",
      "홈 화면에 추가해 오프라인에서도 열리는 PWA와 개인정보처리방침을 갖췄어요.",
    ],
  },
];

export const CURRENT_VERSION = RELEASES[0].version;
