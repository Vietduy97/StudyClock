"use client";

import { BarChart3, Clock, NotebookPen } from "lucide-react";
import { formatDurationMs, formatMsAsDecimalHours } from "@/lib/time";
import type { NoteStatistics } from "@/types/study";

interface OverallStatsPanelProps {
  totalStudiedMs: number;
  runningSubjectsCount: number;
  noteStats: NoteStatistics;
}

export function OverallStatsPanel({
  totalStudiedMs,
  runningSubjectsCount,
  noteStats,
}: OverallStatsPanelProps) {
  return (
    <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Thống kê tổng quan
            </h2>
            <p className="text-xs text-zinc-500">
              Tổng thời gian học &amp; ghi chú của 6 môn (15 tuần/môn)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-800/80 bg-[#0b0b0e] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Tổng thời gian đã học (6 môn)</span>
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums sm:text-3xl">
            {formatDurationMs(totalStudiedMs, "floor")}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500">
            <span>{formatMsAsDecimalHours(totalStudiedMs)}</span>
            {runningSubjectsCount > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                {runningSubjectsCount} môn đang chạy
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/80 bg-[#0b0b0e] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Ghi chú đã tạo (90 tuần)</span>
            <NotebookPen className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-indigo-300 tabular-nums sm:text-3xl">
            {noteStats.totalNotedWeeks}/{noteStats.totalWeeks}
          </div>
          <div className="mt-1.5 text-xs text-zinc-500">
            Tuần học đã có nội dung ghi chú
          </div>
        </div>
      </div>
    </section>
  );
}
