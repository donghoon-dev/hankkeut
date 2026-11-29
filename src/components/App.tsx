"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QUESTIONS } from "@/data/questions";
import type { Question } from "@/data/types";
import { today } from "@/lib/date";
import { recordEndlessBest, useEndlessBest, useStudyScope } from "@/lib/prefs";
import type { Answer } from "@/lib/progress";
import { buildEndlessDeck, pickSet, shuffleOptions, type StudyScope } from "@/lib/session";
import { useQuestionStats } from "@/lib/stats";
import { recordAnswers, useProgress } from "@/lib/store";
import { syncNow } from "@/lib/sync";
import { EndlessQuiz, EndlessResult, type EndlessOutcome } from "./EndlessQuiz";
import { Home } from "./Home";
import { Quiz } from "./Quiz";
import { Result } from "./Result";
import { Wordbook } from "./Wordbook";

type View =
  | { name: "home" }
  | { name: "wordbook" }
  | { name: "quiz"; set: Question[]; scope: StudyScope; customHeading?: string }
  | { name: "result"; set: Question[]; answers: Answer[]; day: string; scope: StudyScope; customHeading?: string }
  | { name: "endless"; deck: Question[]; scope: StudyScope; bestBefore: number }
  | { name: "endless-result"; scope: StudyScope; outcome: EndlessOutcome; best: number; isNewRecord: boolean };

type HistoryMarker = { hankkeut?: "quiz" | "result" | "wordbook" | "endless" | "endless-result" } | null;

export function App() {
  const progress = useProgress();
  const stats = useQuestionStats();
  const [scope, setScope] = useStudyScope();
  const endlessBest = useEndlessBest();
  const [view, setView] = useState<View>({ name: "home" });
  const [confirmQuit, setConfirmQuit] = useState(false);
  const quizDirtyRef = useRef(false);
  const skipConfirmRef = useRef(false);

  const leaveToHome = useCallback(() => {
    setConfirmQuit(false);
    quizDirtyRef.current = false;
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut) {
      skipConfirmRef.current = true;
      window.history.back();
      return;
    }
    setView({ name: "home" });
  }, []);

  const requestQuit = useCallback(() => {
    if (quizDirtyRef.current) setConfirmQuit(true);
    else leaveToHome();
  }, [leaveToHome]);

  useEffect(() => {
    const onPopState = () => {
      if (skipConfirmRef.current) {
        skipConfirmRef.current = false;
        setConfirmQuit(false);
        quizDirtyRef.current = false;
        setView({ name: "home" });
        return;
      }
      if (view.name === "result" || view.name === "wordbook" || view.name === "endless-result") {
        setView({ name: "home" });
        return;
      }
      if (view.name === "quiz" || view.name === "endless") {
        if (quizDirtyRef.current) {
          window.history.pushState({ hankkeut: view.name }, "");
          setConfirmQuit(true);
        } else {
          setView({ name: "home" });
        }
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [view.name]);

  if (!progress) return <div className="min-h-dvh" />;

  const pushQuiz = (set: Question[], targetScope: StudyScope, customHeading?: string) => {
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut && state.hankkeut !== "quiz") {
      window.history.replaceState({ hankkeut: "quiz" }, "");
    } else if (state?.hankkeut !== "quiz") {
      window.history.pushState({ hankkeut: "quiz" }, "");
    }
    setView({ name: "quiz", set, scope: targetScope, customHeading });
    window.scrollTo(0, 0);
  };

  const start = (targetScope: StudyScope = scope) => {
    const set = pickSet(QUESTIONS, progress, today(), targetScope, Math.random, stats).map((q) =>
      shuffleOptions(q),
    );
    pushQuiz(set, targetScope);
  };

  const startEndless = (targetScope: StudyScope = scope) => {
    const deck = buildEndlessDeck(QUESTIONS, targetScope);
    if (deck.length === 0) return;
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut && state.hankkeut !== "endless") {
      window.history.replaceState({ hankkeut: "endless" }, "");
    } else if (state?.hankkeut !== "endless") {
      window.history.pushState({ hankkeut: "endless" }, "");
    }
    setView({ name: "endless", deck, scope: targetScope, bestBefore: endlessBest[targetScope] ?? 0 });
    window.scrollTo(0, 0);
  };

  const finishEndless = (outcome: EndlessOutcome) => {
    const day = today();
    if (outcome.answers.length > 0) {
      recordAnswers(outcome.answers, day);
      void syncNow();
    }
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    if (view.name === "endless") {
      const isNewRecord = recordEndlessBest(view.scope, outcome.streakCount);
      const best = Math.max(view.bestBefore, outcome.streakCount);
      const state = window.history.state as HistoryMarker;
      if (state?.hankkeut === "endless") {
        window.history.replaceState({ hankkeut: "endless-result" }, "");
      }
      setView({ name: "endless-result", scope: view.scope, outcome, best, isNewRecord });
    }
    window.scrollTo(0, 0);
  };

  const openWordbook = () => {
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut !== "wordbook") {
      window.history.pushState({ hankkeut: "wordbook" }, "");
    }
    setView({ name: "wordbook" });
    window.scrollTo(0, 0);
  };

  const startWordbookReview = (questions: Question[]) => {
    const shuffled = [...questions]
      .sort(() => Math.random() - 0.5)
      .slice(0, 10)
      .map((q) => shuffleOptions(q));
    pushQuiz(shuffled, "all", "단어장 복습 완료");
  };

  const finish = (answers: Answer[]) => {
    const day = today();
    recordAnswers(answers, day);
    void syncNow();
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    if (view.name === "quiz") {
      const state = window.history.state as HistoryMarker;
      if (state?.hankkeut === "quiz") {
        window.history.replaceState({ hankkeut: "result" }, "");
      }
      setView({
        name: "result",
        set: view.set,
        answers,
        day,
        scope: view.scope,
        customHeading: view.customHeading,
      });
    }
    window.scrollTo(0, 0);
  };

  switch (view.name) {
    case "home":
      return (
        <Home
          progress={progress}
          scope={scope}
          onScopeChange={setScope}
          onStart={() => start(scope)}
          onStartEndless={() => startEndless(scope)}
          onOpenWordbook={openWordbook}
        />
      );
    case "wordbook":
      return <Wordbook onBack={leaveToHome} onReview={startWordbookReview} />;
    case "quiz":
      return (
        <Quiz
          set={view.set}
          confirmQuit={confirmQuit}
          onMarkDirty={() => {
            quizDirtyRef.current = true;
          }}
          onFinish={finish}
          onRequestQuit={requestQuit}
          onCancelQuit={() => setConfirmQuit(false)}
          onConfirmQuit={leaveToHome}
        />
      );
    case "result":
      return (
        <Result
          progress={progress}
          set={view.set}
          answers={view.answers}
          day={view.day}
          scope={view.scope}
          customHeading={view.customHeading}
          onHome={leaveToHome}
          onAgain={() => start(view.scope)}
        />
      );
    case "endless":
      return (
        <EndlessQuiz
          deck={view.deck}
          scope={view.scope}
          bestBefore={view.bestBefore}
          confirmQuit={confirmQuit}
          onMarkDirty={() => {
            quizDirtyRef.current = true;
          }}
          onFinish={finishEndless}
          onRequestQuit={requestQuit}
          onCancelQuit={() => setConfirmQuit(false)}
          onConfirmQuit={leaveToHome}
        />
      );
    case "endless-result":
      return (
        <EndlessResult
          scope={view.scope}
          outcome={view.outcome}
          best={view.best}
          isNewRecord={view.isNewRecord}
          onHome={leaveToHome}
          onRetry={() => startEndless(view.scope)}
        />
      );
  }
}
