"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createDefaultState,
  createEmptyWeekNotes,
  MAX_GOAL_HOURS,
  STORAGE_KEY,
  WEEKS_PER_SUBJECT,
} from "@/lib/constants";
import { calculateNoteStatistics } from "@/lib/stats";
import { loadStateFromStorage, sanitizeState, saveStateToStorage } from "@/lib/storage";
import { getSubjectElapsedMs, syncSubjectTimerClock } from "@/lib/time";
import type { StudyTrackerState } from "@/types/study";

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

  const hasAnyRunningTimer = useMemo(
    () => state.subjects.some((subject) => subject.timer.status === "running"),
    [state.subjects]
  );

  // Synchronize all running subject timers with current wall clock
  const syncRunningTimers = useCallback(
    (currentNow: number, forcePersist: boolean) => {
      const prev = stateRef.current;
      let subjectsChanged = false;
      let clockJump = false;

      const nextSubjects = prev.subjects.map((subject) => {
        if (subject.timer.status !== "running") return subject;
        const synced = syncSubjectTimerClock(subject.timer, currentNow);

        if (
          synced.accumulatedMs !== subject.timer.accumulatedMs ||
          synced.sessionStartMs !== subject.timer.sessionStartMs
        ) {
          subjectsChanged = true;
          clockJump = true;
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

      if (subjectsChanged) {
        const nextState: StudyTrackerState = {
          ...prev,
          subjects: nextSubjects,
        };
        if (
          forcePersist ||
          clockJump ||
          currentNow - lastCheckpointRef.current >= CHECKPOINT_INTERVAL_MS
        ) {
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

  // Resets ONLY the subject timer; notes are preserved untouched.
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

  // --- 15-Week Notes Actions ---
  const updateWeekNote = useCallback(
    (subjectId: string, weekIndex: number, note: string) => {
      if (weekIndex < 0 || weekIndex >= WEEKS_PER_SUBJECT) return;
      const safeNote = note.slice(0, 1000);

      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          if ((subject.weekNotes[weekIndex] ?? "") === safeNote) return subject;

          const nextNotes = [...subject.weekNotes];
          nextNotes[weekIndex] = safeNote;
          return {
            ...subject,
            weekNotes: nextNotes,
          };
        }),
      }));
    },
    [commitState]
  );

  // Resets ONLY the 15-week notes of the subject; timer history is preserved untouched.
  const resetSubjectNotes = useCallback(
    (subjectId: string) => {
      commitState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((subject) => {
          if (subject.id !== subjectId) return subject;
          return {
            ...subject,
            weekNotes: createEmptyWeekNotes(),
          };
        }),
      }));
    },
    [commitState]
  );

  // --- Derived Real-Time Computations ---
  const noteStats = useMemo(
    () => calculateNoteStatistics(state.subjects),
    [state.subjects]
  );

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
    noteStats,
    subjectElapsedMap,
    totalStudiedMs,
    runningSubjectsCount,
    setActiveSubjectId,
    updateSubjectName,
    updateSubjectGoalHours,
    startSubjectTimer,
    pauseSubjectTimer,
    resumeSubjectTimer,
    resetSubjectTimer,
    updateWeekNote,
    resetSubjectNotes,
  };
}
