"use client";

import Link from "next/link";
import { useState } from "react";
import { authEnabled } from "@/lib/supabase";
import { signIn, signOut, syncNow, useAccount } from "@/lib/sync";

/** 홈 화면 아래의 계정 카드. 비회원이 기본이고, 원할 때만 로그인한다. (docs/adr/0008) */
export function Account() {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!authEnabled || account.status === "loading") return null;

  if (account.status === "member") {
    return (
      <section className="mt-3 rounded-3xl bg-surface px-5 py-4 shadow-[0_1px_0_var(--line)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-medium">기록이 계정에 저장돼요</p>
            <p className="mt-0.5 truncate text-[13px] text-muted">{account.email}</p>
          </div>
          <button
            onClick={() => void signOut()}
            className="min-h-11 shrink-0 rounded-full px-3 text-[13px] text-muted transition hover:bg-bg"
          >
            로그아웃
          </button>
        </div>
        <p className="mt-2 text-[13px] text-muted" aria-live="polite">
          {account.syncing ? (
            "동기화하는 중…"
          ) : account.error ? (
            <>
              동기화하지 못했어요. 기록은 이 기기에 남아 있어요.{" "}
              <button onClick={() => void syncNow()} className="font-medium text-ink underline underline-offset-4">
                다시 시도
              </button>
            </>
          ) : account.lastSynced ? (
            `${new Date(account.lastSynced).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}에 동기화했어요`
          ) : null}
        </p>
      </section>
    );
  }

  return (
    <section className="mt-3 rounded-3xl bg-surface px-5 py-4 shadow-[0_1px_0_var(--line)]">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
      >
        <span>
          <span className="block text-[15px] font-medium">기록 지키기</span>
          <span className="mt-0.5 block text-[13px] text-muted">지금 기록은 이 기기에만 있어요</span>
        </span>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={`shrink-0 text-muted transition ${open ? "rotate-180" : ""}`}>
          <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div className="animate-rise mt-3">
          <table className="w-full table-fixed overflow-hidden rounded-2xl bg-bg text-[13px]">
            <thead>
              <tr className="text-muted">
                <th className="w-[30%] px-3 pt-3 pb-1.5 text-left font-normal" />
                <th className="px-2 pt-3 pb-1.5 text-left font-normal">지금 (비회원)</th>
                <th className="px-3 pt-3 pb-1.5 text-left font-medium text-good">로그인하면</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <Row label="기록 보관" guest="이 기기에만" member="계정에 보관" />
              <Row label="다른 기기" guest="볼 수 없어요" member="폰·PC 어디서든" />
              <Row label="앱을 지우면" guest="사라져요" member="그대로 남아요" />
            </tbody>
          </table>
          <button
            onClick={async () => {
              setBusy(true);
              const err = await signIn();
              if (err) setBusy(false);
            }}
            disabled={busy}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-[15px] font-medium transition hover:border-accent/50 disabled:opacity-60"
          >
            <GoogleMark />
            Google로 계속하기
          </button>
          {account.error && (
            <p className="mt-2 text-center text-[13px] text-bad" role="alert">
              로그인을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.
            </p>
          )}
          <p className="mt-2 text-center text-[12px] text-muted">
            지금까지의 기록을 그대로 옮겨요. 로그인하지 않아도 계속 쓸 수 있어요.{" "}
            <Link href="/privacy" className="underline underline-offset-4 transition hover:text-ink">
              개인정보처리방침
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}

function Row({ label, guest, member }: { label: string; guest: string; member: string }) {
  return (
    <tr className="align-top">
      <th scope="row" className="px-3 py-2.5 text-left font-normal text-muted">
        {label}
      </th>
      <td className="px-2 py-2.5">{guest}</td>
      <td className="px-3 py-2.5 font-medium text-good">{member}</td>
    </tr>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
