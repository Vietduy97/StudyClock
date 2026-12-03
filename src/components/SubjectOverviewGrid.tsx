"use client";

import { BookOpen, Clock } from "lucide-react";
import { formatPercent } from "@/lib/stats";
import { formatDurationMs, formatHoursCompact, hoursToMs } from "@/lib/time";
import type { Subject } from "@/types/study";

interface SubjectOverviewGridProps {
  subjects: Subject[];
  activeSubjectId: string;
  subjectProgressMap: Record<string, number>;
  subjectElapsedMap: Record<string, number>;
  onSelectSubject: (subjectId: string) => void;
}

export function SubjectOverviewGrid({
  subjects,
  activeSubjectId,
  subjectProgressMap,
  subjectElapsedMap,
  onSelectSubject,
}: SubjectOverviewGridProps) {
  return (
    <section aria-labelledby="subject-overview-heading">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-400" />
          <h2
            id="subject-overview-heading"
            className="text-sm font-semibold text-zinc-100"
          >
            Tổng quan 6 môn học
          </h2>
        </div>
        <span className="text-xs text-zinc-500">
          Chọn môn để quản lý timer &amp; 15 tuần
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((subject) => {
          const isActive = subject.id === activeSubjectId;
          const isRunning = subject.timer.status === "running";
          const isPaused = subject.timer.status === "paused";
          const weekProgress = subjectProgressMap[subject.id] ?? 0;
          const elapsedMs = subjectElapsedMap[subject.id] ?? 0;
          const goalMs = hoursToMs(subject.goalHours);
          const timeGoalPct = goalMs > 0 ? (elapsedMs / goalMs) * 100 : 0;
          const completedWeeks = subject.weeks.filter((w) => w === 100).length;

          return (
            <button
              key={subject.id}
              type="button"
              onClick={() => onSelectSubject(subject.id)}
              className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? "border-indigo-500/60 bg-[#14141a] ring-1 ring-indigo-500/30"
                  : "border-zinc-800/90 bg-[#111114] hover:border-zinc-700 hover:bg-[#141418]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 items-center rounded bg-zinc-800/90 px-1.5 font-mono text-[11px] font-medium text-zinc-400">
                      #{subject.index}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-zinc-100 group-hover:text-white">
                      {subject.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {completedWeeks}/15 tuần hoàn thành
                  </p>
                </div>

                {isRunning ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Đang chạy
                  </span>
                ) : isPaused ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    Tạm dừng
                  </span>
                ) : null}
              </div>

              {/* 15-Week Progress */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Tiến độ 15 tuần</span>
                  <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                    {formatPercent(weekProgress)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      weekProgress >= 100 ? "bg-emerald-500" : "bg-indigo-500"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, weekProgress))}%` }}
                  />
                </div>
              </div>

              {/* Study Time Summary */}
              <div className="mt-3.5 flex items-center justify-between border-t border-zinc-800/70 pt-3 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-zinc-300 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{formatDurationMs(elapsedMs, "floor")}</span>
                </div>
                <div className="font-mono text-zinc-500 tabular-nums">
                  Mục tiêu {formatHoursCompact(subject.goalHours)}
                  {goalMs > 0 && (
                    <span
                      className={`ml-1.5 ${
                        timeGoalPct >= 100 ? "text-emerald-400" : "text-zinc-400"
                      }`}
                    >
                      ({timeGoalPct.toFixed(0)}%)
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
