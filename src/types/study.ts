export type CountdownStatus = "idle" | "running" | "paused" | "completed";
export type SubjectTimerStatus = "idle" | "running" | "paused";

export type WeekPercentage = 0 | 10 | 20 | 30 | 40 | 50 | 60 | 70 | 80 | 90 | 100;

export interface MasterCountdownState {
  inputHours: number;
  inputMinutes: number;
  inputSeconds: number;
  initialDurationMs: number;
  remainingMs: number;
  status: CountdownStatus;
  sessionStartMs: number | null;
  lastSeenMs: number | null;
}

export interface SubjectTimerState {
  status: SubjectTimerStatus;
  accumulatedMs: number;
  sessionStartMs: number | null;
  lastSeenMs: number | null;
}

export interface Subject {
  id: string;
  index: number;
  name: string;
  goalHours: number;
  timer: SubjectTimerState;
  weeks: WeekPercentage[];
}

export interface StudyTrackerState {
  version: number;
  activeSubjectId: string;
  countdown: MasterCountdownState;
  subjects: Subject[];
}

export interface WeekStatusCounts {
  completed: number;
  inProgress: number;
  notStarted: number;
  total: number;
}

export interface SubjectProgressSummary {
  subjectId: string;
  subjectName: string;
  progress: number;
}

export interface ProgressStatistics {
  overallProgress: number;
  subjectProgressMap: Record<string, number>;
  weekCounts: WeekStatusCounts;
  highestProgress: number;
  lowestProgress: number;
  highestSubjects: SubjectProgressSummary[];
  lowestSubjects: SubjectProgressSummary[];
  isAllEqual: boolean;
}
