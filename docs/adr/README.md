# 의사결정 기록 (ADR)

개발 설계와 비즈니스·제품 결정을 모두 여기에 남긴다. "왜 이렇게 했지?"에 6개월 뒤의 내가 답할 수 있게.

## 규칙

- 파일 이름: `NNNN-짧은-영문-제목.md`. 번호는 늘리기만 한다.
- 결정을 뒤집을 때는 원래 문서를 지우지 않는다. 새 ADR을 쓰고, 예전 문서 상태를 `대체됨 (→ NNNN)`으로 바꾼다.
- 구분: `개발` 또는 `제품`(비즈니스·기획 포함).
- 양식: [template.md](template.md)

## 목록

| 번호 | 제목 | 구분 | 상태 |
|---|---|---|---|
| [0001](0001-nextjs-on-vercel.md) | Next.js 하나로 화면과 서버, Vercel 배포 | 개발 | 채택 |
| [0002](0002-local-first-no-login.md) | 로그인 없이 기기에 학습 기록 저장 | 개발·제품 | 채택 (0008로 보완) |
| [0003](0003-content-as-json-in-git.md) | 문제를 Git 안의 JSON으로 관리 | 개발 | 채택 |
| [0004](0004-pwa.md) | 앱 설치는 PWA로 | 개발·제품 | 채택 |
| [0005](0005-daily-set-format.md) | 하루 학습 1회 = 영역별 2문제, 총 6문제 | 제품 | 대체됨 (→ 0010) |
| [0006](0006-official-sources-only.md) | 출처는 국립국어원 자료만 | 제품 | 채택 |
| [0007](0007-report-via-github-issues.md) | 문제 신고는 GitHub 이슈로 받는다 | 개발·제품 | 채택 |
| [0008](0008-optional-login-supabase.md) | 선택형 로그인: Supabase + Google, 답 기록 동기화 | 개발·제품 | 채택 |
| [0009](0009-versioning-and-changelog.md) | 제품 마일스톤 기반 버저닝(SemVer)과 버전 노트 | 개발·제품 | 채택 |
| [0010](0010-three-question-set-and-scope.md) | 학습 1회 3문제 조정 및 영역 선택 지원 | 제품 | 채택 |
| [0011](0011-bookmarks-sync-and-question-stats.md) | 단어장 서버 동기화와 문제별 오답률·가중치 출제 알고리즘 | 개발·제품 | 채택 |
