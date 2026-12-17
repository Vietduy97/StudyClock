import { TOTAL_WEEKS } from "@/lib/constants";
import type { NoteStatistics, Subject } from "@/types/study";

/**
 * Counts how many weeks have non-empty notes per subject and across all 90 weeks.
 */
export function calculateNoteStatistics(
  subjects: readonly Subject[]
): NoteStatistics {
  let totalNotedWeeks = 0;
  const subjectNotedCountMap: Record<string, number> = {};

  for (const subject of subjects) {
    let count = 0;
    for (const note of subject.weekNotes) {
      if (note.trim().length > 0) {
        count += 1;
      }
    }
    subjectNotedCountMap[subject.id] = count;
    totalNotedWeeks += count;
  }

  return {
    totalNotedWeeks,
    totalWeeks: TOTAL_WEEKS,
    subjectNotedCountMap,
  };
}
