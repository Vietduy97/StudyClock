import type { MasterCountdownState, SubjectTimerState } from "@/types/study";

export function hmsToMs(hours: number, minutes: number, seconds: number): number {
  const safeH = Math.max(0, Math.floor(Number.isFinite(hours) ? hours : 0));
  const safeM = Math.max(0, Math.min(59, Math.floor(Number.isFinite(minutes) ? minutes : 0)));
  const safeS = Math.max(0, Math.min(59, Math.floor(Number.isFinite(seconds) ? seconds : 0)));
  return (safeH * 3600 + safeM * 60 + safeS) * 1000;
}

export function hoursToMs(hours: number): number {
  if (!Number.isFinite(hours) || hours <= 0) return 0;
  return Math.round(hours * 3600 * 1000);
}

/**
 * Formats milliseconds into HH:MM:SS without capping hours at 24.
 * Supports arbitrary hours such as 50:00:00, 100:15:30, 1024:05:00.
 */
export function formatDurationMs(
  ms: number,
  rounding: "floor" | "ceil" = "floor"
): string {
  const safeMs = Math.max(0, Number.isFinite(ms) ? ms : 0);
  const totalSeconds =
    rounding === "ceil" ? Math.ceil(safeMs / 1000) : Math.floor(safeMs / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return `${hh}:${mm}:${ss}`;
}

/**
 * Formats decimal hours cleanly (e.g. 30 -> "30h", 15.5 -> "15.5h", 12.25 -> "12.25h").
 */
export function formatHoursCompact(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return "0h";
  const rounded = Math.round(hours * 100) / 100;
  return `${rounded}h`;
}

/**
 * Converts milliseconds to decimal hours with 2 decimals (e.g. "12.50 giờ").
 */
export function formatMsAsDecimalHours(ms: number): string {
  const safeMs = Math.max(0, Number.isFinite(ms) ? ms : 0);
  const hours = safeMs / 3_600_000;
  return `${hours.toFixed(2)} giờ`;
}

/**
 * Computes accurate remaining milliseconds for the Master Countdown using real timestamps.
 * Never returns a negative value and never lets remaining time increase on backward clock jumps.
 */
export function getCountdownRemainingMs(
  countdown: MasterCountdownState,
  now: number
): number {
  if (countdown.status === "completed") {
    return 0;
  }

  if (countdown.status === "idle") {
    return hmsToMs(
      countdown.inputHours,
      countdown.inputMinutes,
      countdown.inputSeconds
    );
  }

  if (countdown.status === "paused") {
    return Math.max(0, countdown.remainingMs);
  }

  // status === "running"
  if (countdown.sessionStartMs === null) {
    return Math.max(0, countdown.remainingMs);
  }

  const effectiveNow = Math.max(
    now,
    countdown.lastSeenMs ?? countdown.sessionStartMs
  );
  const elapsed = Math.max(0, effectiveNow - countdown.sessionStartMs);
  return Math.max(0, countdown.remainingMs - elapsed);
}

/**
 * Computes accurate elapsed study milliseconds for a subject using real timestamps.
 * Guarantees monotonic non-decreasing behavior even if the system clock is adjusted backward.
 */
export function getSubjectElapsedMs(
  timer: SubjectTimerState,
  now: number
): number {
  const base = Math.max(0, timer.accumulatedMs);

  if (timer.status !== "running" || timer.sessionStartMs === null) {
    return base;
  }

  const effectiveNow = Math.max(now, timer.lastSeenMs ?? timer.sessionStartMs);
  const currentDelta = Math.max(0, effectiveNow - timer.sessionStartMs);
  return base + currentDelta;
}

/**
 * Re-anchors a running subject timer if the system clock jumped backward.
 * Commits all time earned up to `lastSeenMs` so total studied time never drops.
 */
export function syncSubjectTimerClock(
  timer: SubjectTimerState,
  now: number
): SubjectTimerState {
  if (timer.status !== "running" || timer.sessionStartMs === null) {
    return timer;
  }

  const lastSeen = timer.lastSeenMs ?? timer.sessionStartMs;

  if (now < lastSeen) {
    const earnedBeforeJump = Math.max(0, lastSeen - timer.sessionStartMs);
    return {
      ...timer,
      accumulatedMs: Math.max(0, timer.accumulatedMs) + earnedBeforeJump,
      sessionStartMs: now,
      lastSeenMs: now,
    };
  }

  if (now > lastSeen) {
    return {
      ...timer,
      lastSeenMs: now,
    };
  }

  return timer;
}

/**
 * Re-anchors a running countdown timer on backward clock jumps and auto-completes when expired.
 */
export function syncCountdownClock(
  countdown: MasterCountdownState,
  now: number
): MasterCountdownState {
  if (countdown.status !== "running" || countdown.sessionStartMs === null) {
    return countdown;
  }

  const remaining = getCountdownRemainingMs(countdown, now);
  if (remaining <= 0) {
    return {
      ...countdown,
      remainingMs: 0,
      status: "completed",
      sessionStartMs: null,
      lastSeenMs: null,
    };
  }

  const lastSeen = countdown.lastSeenMs ?? countdown.sessionStartMs;
  if (now < lastSeen) {
    const elapsedBeforeJump = Math.max(0, lastSeen - countdown.sessionStartMs);
    const updatedRemaining = Math.max(0, countdown.remainingMs - elapsedBeforeJump);
    if (updatedRemaining <= 0) {
      return {
        ...countdown,
        remainingMs: 0,
        status: "completed",
        sessionStartMs: null,
        lastSeenMs: null,
      };
    }

    return {
      ...countdown,
      remainingMs: updatedRemaining,
      sessionStartMs: now,
      lastSeenMs: now,
    };
  }

  if (now > lastSeen) {
    return {
      ...countdown,
      lastSeenMs: now,
    };
  }

  return countdown;
}

export function formatCurrentDateVi(date: Date): string {
  try {
    const formatted = new Intl.DateTimeFormat("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);

    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return date.toLocaleDateString("vi-VN");
  }
}
