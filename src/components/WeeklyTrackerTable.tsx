"use client";

import { useState } from "react";
import { NotebookPen, RotateCcw } from "lucide-react";
import type { Subject } from "@/types/study";
import { ConfirmModal } from "@/components/ConfirmModal";

interface WeeklyTrackerTableProps {
  subject: Subject;
  onUpdateNote: (note: string) => void;
  onResetNote: () => void;
}

export function WeeklyTrackerTable({
  subject,
  onUpdateNote,
  onResetNote,
}: WeeklyTrackerTableProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const hasNote = subject.note.trim().length > 0;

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
                Ghi chú — {subject.name}
              </h3>
              <p className="text-xs text-zinc-500">
                Ghi chú chung cho môn học • Tự động lưu khi nhập
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            disabled={!hasNote}
            title="Xóa ghi chú của môn này"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Xóa ghi chú</span>
          </button>
        </div>

        {/* Single Large Note Area */}
        <div className="mt-4">
          <textarea
            value={subject.note}
            maxLength={10000}
            onChange={(e) => onUpdateNote(e.target.value)}
            placeholder={`Nhập ghi chú chung cho môn ${subject.name}...`}
            aria-label={`Ghi chú môn ${subject.name}`}
            className="min-h-[340px] w-full resize-y rounded-xl border border-zinc-800/90 bg-[#0b0b0e] p-4 text-sm leading-relaxed text-zinc-200 placeholder:text-zinc-600 transition-colors focus:border-indigo-500/60 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
          />
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
            <span>Lưu tự động vào trình duyệt</span>
            <span className="font-mono tabular-nums">
              {subject.note.length.toLocaleString("vi-VN")}/10.000 ký tự
            </span>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmResetOpen}
        title={`Xóa ghi chú của "${subject.name}"?`}
        description="Nội dung ghi chú của môn này sẽ bị xóa trống. Thời gian đã học và bộ đếm thời gian của môn này sẽ không bị ảnh hưởng."
        confirmLabel="Xác nhận xóa ghi chú"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetNote();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
}
