import {
  createDefaultState,
  createDefaultSubject,
  DEFAULT_GOAL_HOURS,
  MAX_COUNTDOWN_HOURS,
  MAX_GOAL_HOURS,
  STATE_VERSION,
  STORAGE_KEY,
  SUBJECT_COUNT,
  WEEKS_PER_SUBJECT,
} from "@/lib/constants";
import { hmsToMs, syncCountdownClock, syncSubjectTimerClock } from "@/lib/time";
import type {
  CountdownStatus,
  MasterCountdownState,
  StudyTrackerState,
  Subject,
  SubjectTimerState,
  SubjectTimerStatus,
  WeekPercentage,
} from "@/types/study";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function clampNonNegativeNumber(
  value: unknown,
  max: number,
  fallback: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return Math.min(max, value);
}

function sanitizeWeekValue(value: unknown): WeekPercentage {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const clamped = Math.max(0, Math.min(100, value));
  const stepped = Math.round(clamped / 10) * 10;
  return stepped as WeekPercentage;
}

function sanitizeWeekNotes(rawNotes: unknown): string[] {
  const result: string[] = [];
  const source = Array.isArray(rawNotes) ? rawNotes : [];

  for (let i = 0; i < WEEKS_PER_SUBJECT; i++) {
    const val = source[i];
    result.push(typeof val === "string" ? val.slice(0, 1000) : "");
  }
  return result;
}

function sanitizeWeeks(rawWeeks: unknown): WeekPercentage[] {
  const result: WeekPercentage[] = [];
  const source = Array.isArray(rawWeeks) ? rawWeeks : [];

  for (let i = 0; i < WEEKS_PER_SUBJECT; i++) {
    result.push(sanitizeWeekValue(source[i]));
  }
  return result;
}

function sanitizeSubjectTimer(rawTimer: unknown, now: number): SubjectTimerState {
  if (!isRecord(rawTimer)) {
    return {
      status: "idle",
      accumulatedMs: 0,
      sessionStartMs: null,
      lastSeenMs: null,
    };
  }

  const rawStatus = rawTimer.status;
  const status: SubjectTimerStatus =
    rawStatus === "running" || rawStatus === "paused" || rawStatus === "idle"
      ? rawStatus
      : "idle";

  const accumulatedMs =
    typeof rawTimer.accumulatedMs === "number" &&
    Number.isFinite(rawTimer.accumulatedMs) &&
    rawTimer.accumulatedMs >= 0
      ? Math.floor(rawTimer.accumulatedMs)
      : 0;

  if (status === "running") {
    const sessionStartMs =
      typeof rawTimer.sessionStartMs === "number" &&
      Number.isFinite(rawTimer.sessionStartMs) &&
      rawTimer.sessionStartMs > 0
        ? Math.floor(rawTimer.sessionStartMs)
        : now;

    const lastSeenMs =
      typeof rawTimer.lastSeenMs === "number" &&
      Number.isFinite(rawTimer.lastSeenMs) &&
      rawTimer.lastSeenMs >= sessionStartMs
        ? Math.floor(rawTimer.lastSeenMs)
        : sessionStartMs;

    return syncSubjectTimerClock(
      {
        status: "running",
        accumulatedMs,
        sessionStartMs,
        lastSeenMs,
      },
      now
    );
  }

  return {
    status: status === "paused" && accumulatedMs === 0 ? "idle" : status,
    accumulatedMs,
    sessionStartMs: null,
    lastSeenMs: null,
  };
}

function sanitizeSubject(rawSubject: unknown, index: number, now: number): Subject {
  const fallback = createDefaultSubject(index);
  if (!isRecord(rawSubject)) {
    return fallback;
  }

  const rawName =
    typeof rawSubject.name === "string" ? rawSubject.name.trim() : "";
  const name = rawName.length > 0 ? rawName.slice(0, 60) : fallback.name;

  const goalHours = clampNonNegativeNumber(
    rawSubject.goalHours,
    MAX_GOAL_HOURS,
    DEFAULT_GOAL_HOURS
  );

  let note = "";
  if (typeof rawSubject.note === "string") {
    note = rawSubject.note.slice(0, 10000);
  } else if (Array.isArray(rawSubject.weekNotes)) {
    // Migrate any previously entered weekly notes into the single subject note
    const nonEmpty = rawSubject.weekNotes
      .map((item, idx) =>
        typeof item === "string" && item.trim().length > 0
          ? `Tuần ${idx + 1}: ${item.trim()}`
          : ""
      )
      .filter((line) => line.length > 0);
    if (nonEmpty.length > 0) {
      note = nonEmpty.join("\n").slice(0, 10000);
    }
  }

  return {
    id: `subject-${index}`,
    index,
    name,
    goalHours,
    timer: sanitizeSubjectTimer(rawSubject.timer, now),
    note,
    ...(Array.isArray(rawSubject.weekNotes)
      ? { weekNotes: sanitizeWeekNotes(rawSubject.weekNotes) }
      : {}),
    ...(Array.isArray(rawSubject.weeks)
      ? { weeks: sanitizeWeeks(rawSubject.weeks) }
      : {}),
  };
}

function sanitizeCountdown(raw: unknown, now: number): MasterCountdownState {
  const fallback: MasterCountdownState = {
    inputHours: 50,
    inputMinutes: 0,
    inputSeconds: 0,
    initialDurationMs: 50 * 3600 * 1000,
    remainingMs: 50 * 3600 * 1000,
    status: "idle",
    sessionStartMs: null,
    lastSeenMs: null,
  };
  if (!isRecord(raw)) {
    return fallback;
  }

  const inputHours = clampInt(raw.inputHours, 0, MAX_COUNTDOWN_HOURS, fallback.inputHours);
  const inputMinutes = clampInt(raw.inputMinutes, 0, 59, fallback.inputMinutes);
  const inputSeconds = clampInt(raw.inputSeconds, 0, 59, fallback.inputSeconds);
  const computedInputMs = hmsToMs(inputHours, inputMinutes, inputSeconds);

  const rawStatus = raw.status;
  const status: CountdownStatus =
    rawStatus === "idle" ||
    rawStatus === "running" ||
    rawStatus === "paused" ||
    rawStatus === "completed"
      ? rawStatus
      : "idle";

  const initialDurationMs =
    typeof raw.initialDurationMs === "number" &&
    Number.isFinite(raw.initialDurationMs) &&
    raw.initialDurationMs >= 0
      ? Math.floor(raw.initialDurationMs)
      : computedInputMs;

  const remainingMs =
    typeof raw.remainingMs === "number" &&
    Number.isFinite(raw.remainingMs) &&
    raw.remainingMs >= 0
      ? Math.floor(raw.remainingMs)
      : computedInputMs;

  if (status === "running") {
    const sessionStartMs =
      typeof raw.sessionStartMs === "number" &&
      Number.isFinite(raw.sessionStartMs) &&
      raw.sessionStartMs > 0
        ? Math.floor(raw.sessionStartMs)
        : now;

    const lastSeenMs =
      typeof raw.lastSeenMs === "number" &&
      Number.isFinite(raw.lastSeenMs) &&
      raw.lastSeenMs >= sessionStartMs
        ? Math.floor(raw.lastSeenMs)
        : sessionStartMs;

    return syncCountdownClock(
      {
        inputHours,
        inputMinutes,
        inputSeconds,
        initialDurationMs,
        remainingMs,
        status: "running",
        sessionStartMs,
        lastSeenMs,
      },
      now
    );
  }

  if (status === "completed") {
    return {
      inputHours,
      inputMinutes,
      inputSeconds,
      initialDurationMs,
      remainingMs: 0,
      status: "completed",
      sessionStartMs: null,
      lastSeenMs: null,
    };
  }

  if (status === "paused") {
    return {
      inputHours,
      inputMinutes,
      inputSeconds,
      initialDurationMs,
      remainingMs,
      status: remainingMs <= 0 ? "completed" : "paused",
      sessionStartMs: null,
      lastSeenMs: null,
    };
  }

  return {
    inputHours,
    inputMinutes,
    inputSeconds,
    initialDurationMs: computedInputMs,
    remainingMs: computedInputMs,
    status: "idle",
    sessionStartMs: null,
    lastSeenMs: null,
  };
}

export function sanitizeState(raw: unknown, now: number): StudyTrackerState {
  if (!isRecord(raw)) {
    return createDefaultState();
  }

  const rawSubjects = Array.isArray(raw.subjects) ? raw.subjects : [];
  const subjects: Subject[] = Array.from({ length: SUBJECT_COUNT }, (_, idx) =>
    sanitizeSubject(rawSubjects[idx], idx + 1, now)
  );

  const rawActiveId =
    typeof raw.activeSubjectId === "string" ? raw.activeSubjectId : "";
  const activeSubjectId = subjects.some((s) => s.id === rawActiveId)
    ? rawActiveId
    : subjects[0].id;

  return {
    version: STATE_VERSION,
    activeSubjectId,
    subjects,
    ...(isRecord(raw.countdown)
      ? { countdown: sanitizeCountdown(raw.countdown, now) }
      : {}),
  };
}

export function loadStateFromStorage(now: number): StudyTrackerState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }

  try {
    const rawJson = window.localStorage.getItem(STORAGE_KEY);
    if (!rawJson) {
      return createDefaultState();
    }
    const parsed: unknown = JSON.parse(rawJson);
    return sanitizeState(parsed, now);
  } catch {
    return createDefaultState();
  }
}

export function saveStateToStorage(state: StudyTrackerState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode write failures gracefully
  }
}
