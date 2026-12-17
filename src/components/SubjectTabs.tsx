"use client";

import type { Subject } from "@/types/study";

interface SubjectTabsProps {
  subjects: Subject[];
  activeSubjectId: string;
  subjectNotedCountMap: Record<string, number>;
  onSelectSubject: (subjectId: string) => void;
}

export function SubjectTabs({
  subjects,
  activeSubjectId,
  subjectNotedCountMap,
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
        const notedCount = subjectNotedCountMap[subject.id] ?? 0;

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
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                isActive
                  ? "bg-indigo-500/20 text-indigo-200"
                  : "bg-zinc-800/80 text-zinc-400"
              }`}
              title={`${notedCount}/15 tuần có ghi chú`}
            >
              {notedCount}/15
            </span>
          </button>
        );
      })}
    </div>
  );
}
