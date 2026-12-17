import type { NoteStatistics, Subject } from "@/types/study";

/**
 * Counts how many subjects currently have a non-empty note.
 */
export function calculateNoteStatistics(
  subjects: readonly Subject[]
): NoteStatistics {
  let notedSubjectsCount = 0;

  for (const subject of subjects) {
    if (subject.note.trim().length > 0) {
      notedSubjectsCount += 1;
    }
  }

  return {
    notedSubjectsCount,
    totalSubjectsCount: subjects.length,
  };
}
