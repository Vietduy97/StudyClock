import { TOTAL_WEEKS, WEEKS_PER_SUBJECT } from "@/lib/constants";
import type {
  ProgressStatistics,
  Subject,
  SubjectProgressSummary,
  WeekPercentage,
  WeekStatusCounts,
} from "@/types/study";

/**
 * Subject progress = (W1 + W2 + ... + W15) / 15
 */
export function calculateSubjectProgress(weeks: readonly WeekPercentage[]): number {
  if (weeks.length === 0) return 0;
  const sum = weeks.reduce<number>((acc, value) => acc + value, 0);
  return sum / WEEKS_PER_SUBJECT;
}

/**
 * Overall progress across all 6 subjects = (Sum of all 90 weeks) / 90
 */
export function calculateOverallProgress(subjects: readonly Subject[]): number {
  let totalSum = 0;
  for (const subject of subjects) {
    for (const weekProgress of subject.weeks) {
      totalSum += weekProgress;
    }
  }
  return totalSum / TOTAL_WEEKS;
}

/**
 * Counts week statuses across all 90 weeks:
 * - Completed: 100%
 * - In progress: 10% - 90%
 * - Not started: 0%
 */
export function calculateWeekStatusCounts(
  subjects: readonly Subject[]
): WeekStatusCounts {
  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;

  for (const subject of subjects) {
    for (const value of subject.weeks) {
      if (value === 100) {
        completed += 1;
      } else if (value >= 10 && value <= 90) {
        inProgress += 1;
      } else {
        notStarted += 1;
      }
    }
  }

  return {
    completed,
    inProgress,
    notStarted,
    total: completed + inProgress + notStarted,
  };
}

/**
 * Computes complete real-time progress statistics across all 6 subjects and 90 weeks.
 */
export function calculateProgressStatistics(
  subjects: readonly Subject[]
): ProgressStatistics {
  const overallProgress = calculateOverallProgress(subjects);
  const weekCounts = calculateWeekStatusCounts(subjects);
  const subjectProgressMap: Record<string, number> = {};

  const summaries: SubjectProgressSummary[] = subjects.map((subject) => {
    const progress = calculateSubjectProgress(subject.weeks);
    subjectProgressMap[subject.id] = progress;
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      progress,
    };
  });

  if (summaries.length === 0) {
    return {
      overallProgress: 0,
      subjectProgressMap,
      weekCounts,
      highestProgress: 0,
      lowestProgress: 0,
      highestSubjects: [],
      lowestSubjects: [],
      isAllEqual: true,
    };
  }

  let highestProgress = summaries[0].progress;
  let lowestProgress = summaries[0].progress;

  for (const item of summaries) {
    if (item.progress > highestProgress) highestProgress = item.progress;
    if (item.progress < lowestProgress) lowestProgress = item.progress;
  }

  const EPSILON = 1e-9;
  const highestSubjects = summaries.filter(
    (s) => Math.abs(s.progress - highestProgress) < EPSILON
  );
  const lowestSubjects = summaries.filter(
    (s) => Math.abs(s.progress - lowestProgress) < EPSILON
  );

  return {
    overallProgress,
    subjectProgressMap,
    weekCounts,
    highestProgress,
    lowestProgress,
    highestSubjects,
    lowestSubjects,
    isAllEqual: Math.abs(highestProgress - lowestProgress) < EPSILON,
  };
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  return `${safe.toFixed(2)}%`;
}
