"use client";

import { StickyNote } from "lucide-react";
import type { Subject } from "@/types/study";

interface SubjectTabsProps {
  subjects: Subject[];
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
}

export function SubjectTabs({
  subjects,
  activeSubjectId,
  onSelectSubject,
}: SubjectTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Danh sách 6 môn học"
      className="flex gap-2 overflow-x-auto pb-1"
    >
      {subjects.map((subject) => {
        const isActive = subject.id === activeSubjectId;
        const isRunning = subject.timer.status === "running";
        const hasNote = subject.note.trim().length > 0;

        return (
          <button
            key={subject.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            aria-controls={`subject-panel-${subject.id}`}
            id={`subject-tab-${subject.id}`}
            onClick={() => onSelectSubject(subject.id)}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                : "border-zinc-800/90 bg-[#111114] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isRunning
                  ? "animate-pulse bg-emerald-400"
                  : isActive
                  ? "bg-indigo-400"
                  : "bg-zinc-600"
              }`}
            />
            <span className="max-w-[160px] truncate">{subject.name}</span>
            {hasNote && (
              <StickyNote
                className={`h-3.5 w-3.5 shrink-0 ${
                  isActive ? "text-indigo-300" : "text-zinc-500"
                }`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
