"use client";

import { useState } from "react";
import { NotebookPen, RotateCcw, StickyNote } from "lucide-react";
import type { Subject } from "@/types/study";
import { ConfirmModal } from "@/components/ConfirmModal";

interface WeeklyTrackerTableProps {
  subject: Subject;
  notedCount: number;
  onUpdateWeekNote: (weekIndex: number, note: string) => void;
  onResetNotes: () => void;
}

export function WeeklyTrackerTable({
  subject,
  notedCount,
  onUpdateWeekNote,
  onResetNotes,
}: WeeklyTrackerTableProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const hasAnyNotes = notedCount > 0;

  return (
    <>
      <section className="flex flex-col rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-zinc-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
              <NotebookPen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-zinc-100">
                Ghi chú 15 tuần — {subject.name}
              </h3>
              <p className="text-xs text-zinc-500">
                {notedCount}/15 tuần đã có ghi chú • Tự động lưu khi nhập
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-zinc-800 bg-[#0b0b0e] px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                Đã ghi chú
              </div>
              <div className="font-mono text-sm font-semibold text-indigo-300 tabular-nums">
                {notedCount}/15 tuần
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              disabled={!hasAnyNotes}
              title="Xóa toàn bộ ghi chú 15 tuần của môn này"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Xóa ghi chú</span>
            </button>
          </div>
        </div>

        {/* 15-Week Notes Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th className="w-28 py-2.5 pr-3 sm:w-32">Tuần</th>
                <th className="py-2.5 pl-3">Ghi chú / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {subject.weekNotes.map((note, weekIdx) => {
                const weekNumber = weekIdx + 1;
                const hasNote = note.trim().length > 0;

                return (
                  <tr
                    key={`${subject.id}-week-${weekNumber}`}
                    className="align-top transition-colors hover:bg-zinc-900/40"
                  >
                    <td className="py-3 pr-3 font-medium text-zinc-200">
                      <div className="flex items-center gap-2 pt-1.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            hasNote ? "bg-indigo-400" : "bg-zinc-700"
                          }`}
                        />
                        <span>Tuần {weekNumber}</span>
                      </div>
                    </td>

                    <td className="py-2 pl-3">
                      <div className="relative">
                        <textarea
                          rows={1}
                          value={note}
                          maxLength={1000}
                          onChange={(e) =>
                            onUpdateWeekNote(weekIdx, e.target.value)
                          }
                          placeholder={`Nhập ghi chú cho Tuần ${weekNumber}...`}
                          aria-label={`Ghi chú Tuần ${weekNumber}`}
                          className="min-h-[38px] w-full resize-y rounded-lg border border-zinc-800/90 bg-[#0b0b0e] px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 transition-colors focus:border-indigo-500/60 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
                        />
                        {hasNote && (
                          <StickyNote className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-indigo-400/50" />
                        )}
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
        title={`Xóa toàn bộ ghi chú 15 tuần của "${subject.name}"?`}
        description="Toàn bộ ghi chú của 15 tuần trong môn này sẽ bị xóa trống. Thời gian đã học và bộ đếm thời gian của môn này sẽ không bị ảnh hưởng."
        confirmLabel="Xác nhận xóa ghi chú"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetNotes();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
}
