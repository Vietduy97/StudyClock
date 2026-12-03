"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleDashed,
  Clock,
  Loader2,
} from "lucide-react";
import { formatPercent } from "@/lib/stats";
import { formatDurationMs, formatMsAsDecimalHours } from "@/lib/time";
import type { ProgressStatistics, SubjectProgressSummary } from "@/types/study";

interface OverallStatsPanelProps {
  totalStudiedMs: number;
  runningSubjectsCount: number;
  stats: ProgressStatistics;
}

function formatSubjectGroupLabel(group: SubjectProgressSummary[]): string {
  if (group.length === 0) return "—";
  if (group.length === 1) return group[0].subjectName;
  return `${group[0].subjectName} (+${group.length - 1} môn cùng mức)`;
}

export function OverallStatsPanel({
  totalStudiedMs,
  runningSubjectsCount,
  stats,
}: OverallStatsPanelProps) {
  const { weekCounts, overallProgress, highestSubjects, lowestSubjects, isAllEqual } =
    stats;

  const completedPct =
    weekCounts.total > 0 ? (weekCounts.completed / weekCounts.total) * 100 : 0;
  const inProgressPct =
    weekCounts.total > 0 ? (weekCounts.inProgress / weekCounts.total) * 100 : 0;

  return (
    <section className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Thống kê tiến độ tổng quan
            </h2>
            <p className="text-xs text-zinc-500">
              Tính trực tiếp từ dữ liệu thực tế của 6 môn &amp; 90 tuần
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Row: Total Study Time + Overall Progress */}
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
            <span>Tiến độ học tập chung (90 tuần)</span>
            <span className="font-mono text-[11px] text-zinc-500">
              Tổng / 90
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-indigo-300 tabular-nums sm:text-3xl">
            {formatPercent(overallProgress)}
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, overallProgress))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Middle Row: 90-Week Breakdown */}
      <div className="rounded-xl border border-zinc-800/80 bg-[#0b0b0e] p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-300">
            Trạng thái 90 tuần học
          </span>
          <span className="font-mono text-zinc-500 tabular-nums">
            {weekCounts.completed + weekCounts.inProgress + weekCounts.notStarted}/
            {weekCounts.total} tuần
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-zinc-800/80 bg-[#111114] p-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Hoàn thành</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="font-mono text-xl font-semibold text-zinc-100 tabular-nums">
                {weekCounts.completed}
              </span>
              <span className="text-[11px] text-zinc-500">100%</span>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800/80 bg-[#111114] p-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-400">
              <Loader2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Đang học</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="font-mono text-xl font-semibold text-zinc-100 tabular-nums">
                {weekCounts.inProgress}
              </span>
              <span className="text-[11px] text-zinc-500">10–90%</span>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800/80 bg-[#111114] p-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <CircleDashed className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Chưa bắt đầu</span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="font-mono text-xl font-semibold text-zinc-100 tabular-nums">
                {weekCounts.notStarted}
              </span>
              <span className="text-[11px] text-zinc-500">0%</span>
            </div>
          </div>
        </div>

        {/* 3-Segment Distribution Bar */}
        <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${completedPct}%` }}
            title={`Hoàn thành: ${weekCounts.completed} tuần`}
          />
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${inProgressPct}%` }}
            title={`Đang học: ${weekCounts.inProgress} tuần`}
          />
        </div>
      </div>

      {/* Bottom Row: Highest & Lowest Progress Subjects */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-[#0b0b0e] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-xs text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span>Tiến độ cao nhất</span>
            </div>
            <p
              className="mt-1 truncate text-sm font-medium text-zinc-100"
              title={highestSubjects.map((s) => s.subjectName).join(", ")}
            >
              {isAllEqual
                ? "Tất cả 6 môn bằng nhau"
                : formatSubjectGroupLabel(highestSubjects)}
            </p>
          </div>
          <span className="shrink-0 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            {formatPercent(stats.highestProgress)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-[#0b0b0e] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-xs text-zinc-400">
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>Tiến độ thấp nhất</span>
            </div>
            <p
              className="mt-1 truncate text-sm font-medium text-zinc-100"
              title={lowestSubjects.map((s) => s.subjectName).join(", ")}
            >
              {isAllEqual
                ? "Tất cả 6 môn bằng nhau"
                : formatSubjectGroupLabel(lowestSubjects)}
            </p>
          </div>
          <span className="shrink-0 font-mono text-sm font-semibold text-zinc-300 tabular-nums">
            {formatPercent(stats.lowestProgress)}
          </span>
        </div>
      </div>
    </section>
  );
}
