import type { StudyTrackerState, Subject, WeekPercentage } from "@/types/study";

export const STORAGE_KEY = "personal-study-tracker:v1";
export const STATE_VERSION = 1;

export const SUBJECT_COUNT = 6;
export const WEEKS_PER_SUBJECT = 15;
export const TOTAL_WEEKS = SUBJECT_COUNT * WEEKS_PER_SUBJECT; // 90

export const MAX_COUNTDOWN_HOURS = 9999;
export const MAX_GOAL_HOURS = 10000;
export const DEFAULT_GOAL_HOURS = 30;

export const VALID_WEEK_STEPS: readonly WeekPercentage[] = [
  0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
] as const;

export function createEmptyWeekNotes(): string[] {
  return Array.from({ length: WEEKS_PER_SUBJECT }, () => "");
}

export function createEmptyWeeks(): WeekPercentage[] {
  return Array.from({ length: WEEKS_PER_SUBJECT }, () => 0 as WeekPercentage);
}

export function createDefaultSubject(index: number): Subject {
  return {
    id: `subject-${index}`,
    index,
    name: `Môn ${index}`,
    goalHours: DEFAULT_GOAL_HOURS,
    timer: {
      status: "idle",
      accumulatedMs: 0,
      sessionStartMs: null,
      lastSeenMs: null,
    },
    weekNotes: createEmptyWeekNotes(),
    weeks: createEmptyWeeks(),
  };
}

export function createDefaultState(): StudyTrackerState {
  const subjects = Array.from({ length: SUBJECT_COUNT }, (_, idx) =>
    createDefaultSubject(idx + 1)
  );

  return {
    version: STATE_VERSION,
    activeSubjectId: subjects[0].id,
    subjects,
  };
}
