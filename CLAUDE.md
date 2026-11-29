@AGENTS.md

# 한끗 작업 규칙

맞춤법·띄어쓰기·어휘 학습 웹앱. 전체 안내는 `README.md`, 기획과 결정은 `docs/README.md`.

**만든 사람이 매일 쓰려고 만든 개인 앱이다.** `~/workspace/lab`의 실험(중단 기준, 마케팅 우선, 매출 목표)이 아니므로 그 기준으로 판단하거나 제안하지 않는다. 판단 기준은 "매일 쓰고 싶은가": 콘텐츠의 정확성과 양, 복습 흐름, 마찰.

## 문서가 먼저다

- 기획, 제품, 개발 결정은 모두 `docs/`에 남긴다. 결정은 `docs/adr/`에 ADR로 쓰고 목록을 갱신한다.
- 코드나 콘텐츠 규칙을 바꾸면 **같은 커밋에서** 관련 문서도 고친다.
- 사용자에게 물어야 할 결정은 `docs/README.md`의 "결정 필요"에 올린다. 백엔드 설계 결정(저장소, 동기화, 수집 API, 멱등성, 데이터 보관 등)은 혼자 정하지 말고 선택지와 추천을 들고 묻는다.
- 작업한 날은 `docs/journal.md`에 한두 줄 남긴다.

## 콘텐츠

- 문제는 `content/questions/*.json`. 규칙은 `docs/content/style-guide.md`. 고친 뒤 `npm run content:check`.
- 출처는 국립국어원 자료 세 가지만 ([ADR 0006](docs/adr/0006-official-sources-only.md)). 출처 없는 문제는 넣지 않는다.
- 어휘는 실제로 많이 쓰이는 말만. 뜻(words)과 예문 필수.
- 문제 id는 바꾸지 않는다 (사용자 복습 기록이 묶여 있음).

## 화면 문구

- 단위는 "학습 1회". "판" 같은 게임식 표현 금지. 해요체.
- 자세한 원칙: `docs/product/design.md`

## 확인

- 변경 후 `npm test`, `npm run lint`, `npm run build`.
- 커밋 메시지는 짧은 영어 한 줄. AI 작성 표시(Co-Authored-By 등)를 넣지 않는다.
