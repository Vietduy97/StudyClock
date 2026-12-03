"use client";

import { useState } from "react";
import { CalendarRange, Minus, Plus, RotateCcw } from "lucide-react";
import { formatPercent } from "@/lib/stats";
import type { Subject } from "@/types/study";
import { ConfirmModal } from "@/components/ConfirmModal";

interface WeeklyTrackerTableProps {
  subject: Subject;
  subjectProgress: number;
  onAdjustWeek: (weekIndex: number, delta: 10 | -10) => void;
  onResetWeeks: () => void;
}

export function WeeklyTrackerTable({
  subject,
  subjectProgress,
  onAdjustWeek,
  onResetWeeks,
}: WeeklyTrackerTableProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const completedCount = subject.weeks.filter((w) => w === 100).length;
  const inProgressCount = subject.weeks.filter((w) => w >= 10 && w <= 90).length;
  const hasAnyProgress = subject.weeks.some((w) => w > 0);

  return (
    <>
      <section className="flex flex-col rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-zinc-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
              <CalendarRange className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-zinc-100">
                Tiến độ 15 tuần — {subject.name}
              </h3>
              <p className="text-xs text-zinc-500">
                {completedCount}/15 hoàn thành • {inProgressCount} đang học • Mỗi bước ±10%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-zinc-800 bg-[#0b0b0e] px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                Trung bình 15 tuần
              </div>
              <div className="font-mono text-sm font-semibold text-indigo-300 tabular-nums">
                {formatPercent(subjectProgress)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              disabled={!hasAnyProgress}
              title="Đặt lại tiến độ 15 tuần về 0%"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset tuần</span>
            </button>
          </div>
        </div>

        {/* Subject Overall 15-Week Progress Bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              subjectProgress >= 100 ? "bg-emerald-500" : "bg-indigo-500"
            }`}
            style={{ width: `${Math.min(100, Math.max(0, subjectProgress))}%` }}
          />
        </div>

        {/* 15-Week Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th className="w-28 py-2.5 pr-3 sm:w-32">Tuần</th>
                <th className="py-2.5 px-3">Tiến độ</th>
                <th className="w-32 py-2.5 pl-3 text-right sm:w-40">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {subject.weeks.map((progress, weekIdx) => {
                const weekNumber = weekIdx + 1;
                const isComplete = progress === 100;
                const isInProgress = progress >= 10 && progress <= 90;

                return (
                  <tr
                    key={`${subject.id}-week-${weekNumber}`}
                    className="transition-colors hover:bg-zinc-900/50"
                  >
                    <td className="py-2.5 pr-3 font-medium text-zinc-200">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isComplete
                              ? "bg-emerald-400"
                              : isInProgress
                              ? "bg-amber-400"
                              : "bg-zinc-700"
                          }`}
                        />
                        <span>Tuần {weekNumber}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800/90">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${
                              isComplete
                                ? "bg-emerald-500"
                                : isInProgress
                                ? "bg-indigo-500"
                                : "bg-zinc-700"
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span
                          className={`w-11 shrink-0 text-right font-mono text-xs font-semibold tabular-nums ${
                            isComplete
                              ? "text-emerald-400"
                              : isInProgress
                              ? "text-zinc-200"
                              : "text-zinc-500"
                          }`}
                        >
                          {progress}%
                        </span>
                      </div>
                    </td>

                    <td className="py-2.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustWeek(weekIdx, -10)}
                          disabled={progress <= 0}
                          aria-label={`Giảm 10% Tuần ${weekNumber}`}
                          className="inline-flex h-7 items-center justify-center gap-0.5 rounded-md border border-zinc-800 bg-zinc-900 px-2 font-mono text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Minus className="h-3 w-3" />
                          <span className="hidden sm:inline">10%</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustWeek(weekIdx, 10)}
                          disabled={progress >= 100}
                          aria-label={`Tăng 10% Tuần ${weekNumber}`}
                          className="inline-flex h-7 items-center justify-center gap-0.5 rounded-md border border-indigo-500/30 bg-indigo-500/15 px-2 font-mono text-xs font-medium text-indigo-200 transition-colors hover:border-indigo-400/50 hover:bg-indigo-500/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Plus className="h-3 w-3" />
                          <span className="hidden sm:inline">10%</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={confirmResetOpen}
        title={`Đặt lại tiến độ 15 tuần của "${subject.name}"?`}
        description="Toàn bộ 15 tuần của môn này sẽ được đặt lại về 0%. Thời gian đã học và bộ đếm thời gian của môn này sẽ không bị ảnh hưởng."
        confirmLabel="Xác nhận đặt lại tuần"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetWeeks();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
}
