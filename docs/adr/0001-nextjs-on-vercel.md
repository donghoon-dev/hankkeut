# 0001. Next.js 하나로 화면과 서버, Vercel 배포

- 날짜: 2026-11-29
- 구분: 개발
- 상태: 채택

## 상황

사이드 프로젝트로 빠르게 만들고 배포해야 한다. 화면과 서버를 따로 두면 배포 대상이 둘이 된다.

## 선택지

1. **Next.js (App Router) + Vercel**: 화면과 API(Route Handler)를 한 저장소·한 배포로. Vercel이 Next.js를 만든 회사라 설정이 거의 없다.
2. Next.js 화면 + FastAPI 서버 (lab 실험 01 방식): 서버 로직이 커지면 유리하지만, 지금은 서버가 할 일이 거의 없다.

## 결정

1번. 사용자가 직접 지정한 스택이기도 하다. 버전은 생성 시점 최신인 Next.js 16, React 19, Tailwind CSS 4, TypeScript.

## 결과

- 지금 서버가 하는 일: 정적 페이지, 아이콘 이미지 생성, 웹 앱 매니페스트. 모든 경로가 정적(static)으로 빌드된다.
- 학습 기록 동기화나 사용 신호 수집을 넣으면 Route Handler + 데이터베이스(Vercel Postgres/Neon 등)가 추가된다. 그때 별도 ADR.
- Next.js 16은 학습 데이터와 API가 다를 수 있다. `node_modules/next/dist/docs/`를 먼저 확인한다 (`AGENTS.md`).
