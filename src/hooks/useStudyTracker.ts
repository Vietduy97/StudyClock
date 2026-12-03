"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createDefaultState,
  createEmptyWeeks,
  MAX_COUNTDOWN_HOURS,
  MAX_GOAL_HOURS,
  STORAGE_KEY,
  WEEKS_PER_SUBJECT,
} from "@/lib/constants";
import { calculateProgressStatistics } from "@/lib/stats";
import { loadStateFromStorage, sanitizeState, saveStateToStorage } from "@/lib/storage";
import {
  getCountdownRemainingMs,
  getSubjectElapsedMs,
  hmsToMs,
  syncCountdownClock,
  syncSubjectTimerClock,
} from "@/lib/time";
import type { StudyTrackerState, WeekPercentage } from "@/types/study";

const CHECKPOINT_INTERVAL_MS = 10_000;
const VISUAL_TICK_MS = 250;

export function useStudyTracker() {
  const [state, setState] = useState<StudyTrackerState>(() => createDefaultState());
  const [now, setNow] = useState<number>(0);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  const stateRef = useRef<StudyTrackerState>(state);
  const lastCheckpointRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Persist helper: updates React state and writes immediately to LocalStorage
  const commitState = useCallback(
    (updater: (prev: StudyTrackerState) => StudyTrackerState) => {
      setState((prev) => {
        const next = updater(prev);
        if (next !== prev) {
          saveStateToStorage(next);
          stateRef.current = next;
        }
        return next;
      });
    },
    []
  );

  // Initial client-side hydration from LocalStorage
  useEffect(() => {
    const currentNow = Date.now();
    const loaded = loadStateFromStorage(currentNow);
    stateRef.current = loaded;
    lastCheckpointRef.current = currentNow;
    setState(loaded);
    setNow(currentNow);
    setIsHydrated(true);
    saveStateToStorage(loaded);
  }, []);

  const hasAnyRunningTimer = useMemo(() => {
    if (state.countdown.status === "running") return true;
    return state.subjects.some((subject) => subject.timer.status === "running");
  }, [state.countdown.status, state.subjects]);

  // Synchronize all running timers with current wall clock (handles expiry + backward clock jumps)
  const syncRunningTimers = useCallback(
    (currentNow: number, forcePersist: boolean) => {
      const prev = stateRef.current;
      let countdownChanged = false;
      let subjectsChanged = false;
      let clockJumpOrCompletion = false;

      let nextCountdown = prev.countdown;
      if (prev.countdown.status === "running") {
        const synced = syncCountdownClock(prev.countdown, currentNow);
        if (
          synced.status !== prev.countdown.status ||
          synced.sessionStartMs !== prev.countdown.sessionStartMs ||
          synced.remainingMs !== prev.countdown.remainingMs
        ) {
          nextCountdown = synced;
          countdownChanged = true;
          clockJumpOrCompletion = true;
        } else if (
          (forcePersist ||
            currentNow - lastCheckpointRef.current >= CHECKPOINT_INTERVAL_MS) &&
          synced.lastSeenMs !== prev.countdown.lastSeenMs
        ) {
          nextCountdown = synced;
          countdownChanged = true;
        }
      }

      const nextSubjects = prev.subjects.map((subject) => {
        if (subject.timer.status !== "running") return subject;
        const synced = syncSubjectTimerClock(subject.timer, currentNow);

        if (
          synced.accumulatedMs !== subject.timer.accumulatedMs ||
          synced.sessionStartMs !== subject.timer.sessionStartMs
        ) {
          subjectsChanged = true;
          clockJumpOrCompletion = true;
          return { ...subject, timer: synced };
        }

        if (
          (forcePersist ||
            currentNow - lastCheckpointRef.current >= CHECKPOINT_INTERVAL_MS) &&
          synced.lastSeenMs !== subject.timer.lastSeenMs
        ) {
          subjectsChanged = true;
          return { ...subject, timer: synced };
        }

        return subject;
      });

      if (countdownChanged || subjectsChanged) {
        const nextState: StudyTrackerState = {
          ...prev,
          countdown: countdownChanged ? nextCountdown : prev.countdown,
          subjects: subjectsChanged ? nextSubjects : prev.subjects,
        };
        if (forcePersist || clockJumpOrCompletion || currentNow - lastCheckpointRef.current >= CHECKPOINT_INTERVAL_MS) {
          lastCheckpointRef.current = currentNow;
          saveStateToStorage(nextState);
        }
        stateRef.current = nextState;
        setState(nextState);
      }
    },
    []
  );

  // Visual refresh tick (only triggers Date.now() re-render; never adds/subtracts seconds)
  useEffect(() => {
    if (!isHydrated || !hasAnyRunningTimer) return;

    const tick = () => {
      const currentNow = Date.now();
      setNow(currentNow);
      syncRunningTimers(currentNow, false);
    };

    const intervalId = window.setInterval(tick, VISUAL_TICK_MS);
    return () => window.clearInterval(intervalId);
  }, [isHydrated, hasAnyRunningTimer, syncRunningTimers]);

  // Immediate resync on tab visibility change, window focus, pagehide, and cross-tab storage updates
  useEffect(() => {
    if (!isHydrated) return;

    const handleVisibilityOrFocus = () => {
      const currentNow = Date.now();
      setNow(currentNow);
      syncRunningTimers(currentNow, document.visibilityState === "hidden");
    };

    const handlePageHide = () => {
      const currentNow = Date.now();
      syncRunningTimers(currentNow, true);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const currentNow = Date.now();
        const parsed: unknown = JSON.parse(event.newValue);
        const next = sanitizeState(parsed, currentNow);
        stateRef.current = next;
        setState(next);
        setNow(currentNow);
      } catch {
        // Ignore malformed external storage payloads
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);
    window.addEventListener("storage", handleStorage);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      window.removeEventListener("storage", handleStorage);
    };
  }, [isHydrated, syncRunningTimers]);

  // --- Navigation ---
  const setActiveSubjectId = useCallback(
    (subjectId: string) => {
      commitState((prev) => {
        if (
          prev.activeSubjectId === subjectId ||
          !prev.subjects.some((s) => s.id === subjectId)
        ) {
          return prev;
        }
        return { ...prev, activeSubjectId: subjectId };
      });
    },
    [commitState]
  );

  // --- Master Countdown Actions ---
  const updateCountdownInputs = useCallback(
    (hours: number, minutes: number, seconds: number) => {
      const safeH = Math.max(0, Math.min(MAX_COUNTDOWN_HOURS, Math.floor(Number.isFinite(hours) ? hours : 0)));
      const safeM = Math.max(0, Math.min(59, Math.floor(Number.isFinite(minutes) ? minutes : 0)));
      const safeS = Math.max(0, Math.min(59, Math.floor(Number.isFinite(seconds) ? seconds : 0)));
      const totalMs = hmsToMs(safeH, safeM, safeS);

      commitState((prev) => {
        if (prev.countdown.status !== "idle") return prev;
        return {
          ...prev,
          countdown: {
            ...prev.countdown,
            inputHours: safeH,
            inputMinutes: safeM,
            inputSeconds: safeS,
            initialDurationMs: totalMs,
            remainingMs: totalMs,
          },
        };
      });
    },
    [commitState]
  );

  const startCountdown = useCallback(() => {
    const currentNow = Date.now();
    setNow(currentNow);

    commitState((prev) => {
      if (prev.countdown.status !== "idle") return prev;
      const totalMs = hmsToMs(
        prev.countdown.inputHours,
        prev.countdown.inputMinutes,
        prev.countdown.inputSeconds
      );
      if (totalMs <= 0) return prev;

      lastCheckpointRef.current = currentNow;
      return {
        ...prev,
        countdown: {
          ...prev.countdown,
          initialDurationMs: totalMs,
          remainingMs: totalMs,
          status: "running",
          sessionStartMs: currentNow,
          lastSeenMs: currentNow,
        },
      };
    });
  }, [commitState]);

  const pauseCountdown = useCallback(() => {
    const currentNow = Date.now();
    setNow(currentNow);

    commitState((prev) => {
      if (prev.countdown.status !== "running") return prev;
      const remaining = getCountdownRemainingMs(prev.countdown, currentNow);
      return {
        ...prev,
        countdown: {
          ...prev.countdown,
          remainingMs: remaining,
          status: remaining <= 0 ? "completed" : "paused",
          sessionStartMs: null,
          lastSeenMs: null,
        },
      };
    });
  }, [commitState]);

  const resumeCountdown = useCallback(() => {
    const currentNow = Date.now();
    setNow(currentNow);

    commitState((prev) => {
      if (prev.countdown.status !== "paused") return prev;
      if (prev.countdown.remainingMs <= 0) {
        return {
          ...prev,
          countdown: {
            ...prev.countdown,
            remainingMs: 0,
            status: "completed",
            sessionStartMs: null,
            lastSeenMs: null,
          },
        };
      }

      lastCheckpointRef.current = currentNow;
      return {
        ...prev,
        countdown: {
          ...prev.countdown,
          status: "running",
          sessionStartMs: currentNow,
          lastSeenMs: currentNow,
        },
      };
    });
  }, [commitState]);

  const resetCountdown = useCallback(() => {
    const currentNow = Date.now();
    setNow(currentNow);

    commitState((prev) => {
      const configuredMs = hmsToMs(
        prev.countdown.inputHours,
        prev.countdown.inputMinutes,
        prev.countdown.inputSeconds
      );
      return {
        ...prev,
        countdown: {
          ...prev.countdown,
          initialDurationMs: configuredMs,
          remainingMs: configuredMs,
          status: "idle",
          sessionStartMs: null,
          lastSeenMs: null,
        },
      };
    });
  }, [commitState]);

  // --- Subject Settings Actions ---
  const updateSubjectName = useCallback(
    (subjectId: string, rawName: string) => {
      const trimmed = rawName.trim().slice(0, 60);
      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          const finalName = trimmed.length > 0 ? trimmed : `Môn ${subject.index}`;
          if (subject.name === finalName) return subject;
          return { ...subject, name: finalName };
        }),
      }));
    },
    [commitState]
  );

  const updateSubjectGoalHours = useCallback(
    (subjectId: string, goalHours: number) => {
      if (!Number.isFinite(goalHours) || goalHours < 0) return;
      const clamped = Math.min(MAX_GOAL_HOURS, Math.round(goalHours * 100) / 100);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId || subject.goalHours === clamped) {
            return subject;
          }
          return { ...subject, goalHours: clamped };
        }),
      }));
    },
    [commitState]
  );

  // --- Independent Subject Timer Actions ---
  const startSubjectTimer = useCallback(
    (subjectId: string) => {
      const currentNow = Date.now();
      setNow(currentNow);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId || subject.timer.status !== "idle") {
            return subject;
          }
          lastCheckpointRef.current = currentNow;
          return {
            ...subject,
            timer: {
              ...subject.timer,
              status: "running",
              sessionStartMs: currentNow,
              lastSeenMs: currentNow,
            },
          };
        }),
      }));
    },
    [commitState]
  );

  const pauseSubjectTimer = useCallback(
    (subjectId: string) => {
      const currentNow = Date.now();
      setNow(currentNow);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId || subject.timer.status !== "running") {
            return subject;
          }
          const exactTotalMs = getSubjectElapsedMs(subject.timer, currentNow);
          return {
            ...subject,
            timer: {
              status: "paused",
              accumulatedMs: Math.max(subject.timer.accumulatedMs, exactTotalMs),
              sessionStartMs: null,
              lastSeenMs: null,
            },
          };
        }),
      }));
    },
    [commitState]
  );

  const resumeSubjectTimer = useCallback(
    (subjectId: string) => {
      const currentNow = Date.now();
      setNow(currentNow);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId || subject.timer.status !== "paused") {
            return subject;
          }
          lastCheckpointRef.current = currentNow;
          return {
            ...subject,
            timer: {
              ...subject.timer,
              status: "running",
              sessionStartMs: currentNow,
              lastSeenMs: currentNow,
            },
          };
        }),
      }));
    },
    [commitState]
  );

  // Resets ONLY the subject timer; weekly progress is preserved untouched.
  const resetSubjectTimer = useCallback(
    (subjectId: string) => {
      const currentNow = Date.now();
      setNow(currentNow);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          return {
            ...subject,
            timer: {
              status: "idle",
              accumulatedMs: 0,
              sessionStartMs: null,
              lastSeenMs: null,
            },
          };
        }),
      }));
    },
    [commitState]
  );

  // --- 15-Week Progress Actions ---
  const adjustWeekProgress = useCallback(
    (subjectId: string, weekIndex: number, delta: 10 | -10) => {
      if (weekIndex < 0 || weekIndex >= WEEKS_PER_SUBJECT) return;

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          const currentVal = subject.weeks[weekIndex] ?? 0;
          const nextVal = Math.max(
            0,
            Math.min(100, Math.round((currentVal + delta) / 10) * 10)
          ) as WeekPercentage;

          if (nextVal === currentVal) return subject;

          const nextWeeks = [...subject.weeks];
          nextWeeks[weekIndex] = nextVal;
          return {
            ...subject,
            weeks: nextWeeks,
          };
        }),
      }));
    },
    [commitState]
  );

  // Resets ONLY the 15-week progress of the subject; timer history is preserved untouched.
  const resetSubjectWeeks = useCallback(
    (subjectId: string) => {
      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          return {
            ...subject,
            weeks: createEmptyWeeks(),
          };
        }),
      }));
    },
    [commitState]
  );

  // --- Derived Real-Time Computations ---
  const stats = useMemo(
    () => calculateProgressStatistics(state.subjects),
    [state.subjects]
  );

  const countdownRemainingMs = isHydrated
    ? getCountdownRemainingMs(state.countdown, now)
    : state.countdown.remainingMs;

  const subjectElapsedMap: Record<string, number> = {};
  let totalStudiedMs = 0;
  let runningSubjectsCount = 0;

  for (const subject of state.subjects) {
    const elapsed = isHydrated
      ? getSubjectElapsedMs(subject.timer, now)
      : subject.timer.accumulatedMs;
    subjectElapsedMap[subject.id] = elapsed;
    totalStudiedMs += elapsed;
    if (subject.timer.status === "running") {
      runningSubjectsCount += 1;
    }
  }

  const activeSubject =
    state.subjects.find((s) => s.id === state.activeSubjectId) ??
    state.subjects[0];

  return {
    state,
    now,
    isHydrated,
    activeSubject,
    stats,
    countdownRemainingMs,
    subjectElapsedMap,
    totalStudiedMs,
    runningSubjectsCount,
    setActiveSubjectId,
    updateCountdownInputs,
    startCountdown,
    pauseCountdown,
    resumeCountdown,
    resetCountdown,
    updateSubjectName,
    updateSubjectGoalHours,
    startSubjectTimer,
    pauseSubjectTimer,
    resumeSubjectTimer,
    resetSubjectTimer,
    adjustWeekProgress,
    resetSubjectWeeks,
  };
}
