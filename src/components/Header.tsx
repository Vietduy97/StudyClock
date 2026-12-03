"use client";

import { Calendar, Clock3, GraduationCap } from "lucide-react";

interface HeaderProps {
  formattedDate: string;
  runningSubjectsCount: number;
  isCountdownRunning: boolean;
}

export function Header({
  formattedDate,
  runningSubjectsCount,
  isCountdownRunning,
}: HeaderProps) {
  const totalRunning = runningSubjectsCount + (isCountdownRunning ? 1 : 0);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-500/10 text-indigo-400">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-wider text-zinc-100 sm:text-lg">
              STUDY TRACKER
            </h1>
            <p className="text-xs text-zinc-500">
              Quản lý thời gian &amp; tiến độ 6 môn học (15 tuần/môn)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {totalRunning > 0 ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <Clock3 className="h-3.5 w-3.5" />
              <span>Đang chạy {totalRunning} bộ đếm</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-zinc-600" />
              <span>Sẵn sàng</span>
            </div>
          )}

          <div className="inline-flex items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300">
            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
            <span>{formattedDate || "Đang tải ngày..."}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
