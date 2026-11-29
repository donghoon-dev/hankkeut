import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, REPO_URL } from "@/lib/brand";

export const metadata: Metadata = {
  title: `개인정보처리방침 · ${APP_NAME}`,
  description: `${APP_NAME}의 개인정보 수집·보관·삭제 기준을 안내해요.`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),2.5rem)]">
      <header className="flex items-center justify-between py-3">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted transition hover:bg-surface hover:text-ink"
        >
          <span aria-hidden>←</span>
          <span>{APP_NAME}으로 돌아가기</span>
        </Link>
      </header>

      <article className="animate-rise mt-2 space-y-5 rounded-3xl bg-surface p-6 shadow-[0_1px_0_var(--line)]">
        <header>
          <h1 className="font-serif text-2xl font-bold tracking-tight">개인정보처리방침</h1>
          <p className="mt-1.5 text-[13px] text-muted">
            {APP_NAME}은 꼭 필요한 정보만 최소한으로 다루며, 로그인 없이도 모든 학습 기능을 쓸 수 있어요.
          </p>
        </header>

        <Section title="1. 비회원으로 이용할 때">
          <p>
            로그인하지 않으면 서버에 어떤 개인정보나 학습 기록도 보내지 않아요. 연속 학습 일수, 잔디, 복습 기록은 모두
            사용 중인 기기의 브라우저 저장소(<code className="text-[13px]">localStorage</code>)에만 보관돼요.
          </p>
        </Section>

        <Section title="2. Google로 로그인할 때 수집하는 정보">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              <b className="font-medium text-ink">계정 정보</b>: Google 계정 식별자(사용자 ID)와 이메일 주소 (로그인 유지
              및 계정 화면 표시에만 사용해요)
            </li>
            <li>
              <b className="font-medium text-ink">학습 기록과 단어장</b>: 푼 문제 ID, 정답·오답·헷갈림 여부, 풀이
              날짜·시각, 단어장에 담은 문제 ID·수정 시각, 동기화용 무작위 기기 ID
            </li>
          </ul>
          <p className="mt-2">
            그 밖의 이름, 프로필 사진, 연락처 등 Google 계정의 다른 정보는 서비스 데이터베이스에 따로 저장하지 않아요.
          </p>
        </Section>

        <Section title="3. 이용 목적과 제3자 제공">
          <p>
            수집한 정보는 여러 기기에서 학습 기록과 단어장을 동기화하고, 브라우저 데이터 삭제나 기기 변경 시 기록을
            복원하기 위해 사용해요. 또한 개인을 식별할 수 없는 문제별 합계(전체 풀이 수·오답 수·담아두기 수)만
            주기적으로 집계해 해설 화면의 오답률 표시와 출제 품질 개선에 활용해요. 광고·마케팅에 쓰거나 제3자에게
            판매·제공하지 않아요.
          </p>
        </Section>

        <Section title="4. 보관 및 외부 서비스">
          <p>
            로그인 인증과 학습 기록 보관은 Supabase(서울 리전)를 통해 처리하며, 로그인된 본인의 기록만 읽고 쓸 수 있도록
            행 수준 보안(RLS)을 적용하고 있어요. Google 로그인 과정에는 Google의 개인정보처리방침이 함께 적용돼요.
          </p>
        </Section>

        <Section title="5. 기록 삭제 및 문의">
          <p>
            홈 화면에서 언제든 로그아웃할 수 있어요. 계정과 서버에 저장된 학습 기록을 완전히 삭제하고 싶거나 문의가
            있으면{" "}
            <a
              href={`${REPO_URL}/issues`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink underline underline-offset-4"
            >
              GitHub 저장소 이슈
            </a>
            나 Google 로그인 화면에 안내된 지원 이메일로 알려 주세요. 확인 후 지체 없이 삭제해 드려요.
          </p>
        </Section>

        <footer className="border-t border-line pt-4 text-xs text-muted">시행일: 2026년 11월 29일</footer>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5 text-[14px] leading-relaxed text-muted">
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}
