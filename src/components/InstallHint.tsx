"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "hankkeut:install-dismissed";

type Mode = "hidden" | "prompt" | "ios";

/** 홈 화면 설치 안내. 이미 앱으로 열었거나 한 번 닫았으면 다시 보이지 않는다. */
export function InstallHint() {
  const [mode, setMode] = useState<Mode>("hidden");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {}
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (dismissed || standalone) return;

    const ua = navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isIOS) timer = setTimeout(() => setMode("ios"), 0);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("prompt");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  if (mode === "hidden") return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
    setMode("hidden");
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    dismiss();
  };

  return (
    <div className="animate-rise mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-sm">
      <p className="flex-1 leading-relaxed text-muted">
        {mode === "ios" ? (
          <>
            Safari <b className="font-medium text-ink">공유</b> 버튼 → <b className="font-medium text-ink">홈 화면에 추가</b>하면 앱처럼 쓸 수 있어요.
          </>
        ) : (
          "홈 화면에 추가하면 앱처럼 바로 열 수 있어요."
        )}
      </p>
      {mode === "prompt" && (
        <button onClick={install} className="min-h-11 shrink-0 rounded-full bg-ink px-4 text-[13px] font-medium text-bg">
          설치
        </button>
      )}
      <button
        onClick={dismiss}
        aria-label="안내 닫기"
        className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface"
      >
        ✕
      </button>
    </div>
  );
}
