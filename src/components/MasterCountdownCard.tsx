"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import { MAX_COUNTDOWN_HOURS } from "@/lib/constants";
import { formatDurationMs, hmsToMs } from "@/lib/time";
import type { MasterCountdownState } from "@/types/study";
import { ConfirmModal } from "@/components/ConfirmModal";

interface MasterCountdownCardProps {
  countdown: MasterCountdownState;
  remainingMs: number;
  onUpdateInputs: (hours: number, minutes: number, seconds: number) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export function MasterCountdownCard({
  countdown,
  remainingMs,
  onUpdateInputs,
  onStart,
  onPause,
  onResume,
  onReset,
}: MasterCountdownCardProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isIdle = countdown.status === "idle";
  const isRunning = countdown.status === "running";
  const isPaused = countdown.status === "paused";
  const isCompleted = countdown.status === "completed";

  const configuredMs = hmsToMs(
    countdown.inputHours,
    countdown.inputMinutes,
    countdown.inputSeconds
  );

  const displayTime = formatDurationMs(
    remainingMs,
    isRunning || isPaused ? "ceil" : "floor"
  );

  const progressPercent =
    countdown.initialDurationMs > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((countdown.initialDurationMs - remainingMs) /
              countdown.initialDurationMs) *
              100
          )
        )
      : isCompleted
      ? 100
      : 0;

  const handleHoursChange = (raw: string) => {
    const parsed = raw === "" ? 0 : parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    onUpdateInputs(
      Math.max(0, Math.min(MAX_COUNTDOWN_HOURS, parsed)),
      countdown.inputMinutes,
      countdown.inputSeconds
    );
  };

  const handleMinutesChange = (raw: string) => {
    const parsed = raw === "" ? 0 : parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    onUpdateInputs(
      countdown.inputHours,
      Math.max(0, Math.min(59, parsed)),
      countdown.inputSeconds
    );
  };

  const handleSecondsChange = (raw: string) => {
    const parsed = raw === "" ? 0 : parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    onUpdateInputs(
      countdown.inputHours,
      countdown.inputMinutes,
      Math.max(0, Math.min(59, parsed))
    );
  };

  const handleResetClick = () => {
    if (isRunning || isPaused) {
      setConfirmResetOpen(true);
    } else {
      onReset();
    }
  };

  const statusBadge = isCompleted
    ? {
        label: "Hoàn thành",
        className:
          "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
        dot: "bg-emerald-400",
      }
    : isRunning
    ? {
        label: "Đang đếm ngược",
        className: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
        dot: "bg-indigo-400 animate-pulse",
      }
    : isPaused
    ? {
        label: "Tạm dừng",
        className: "border-amber-500/30 bg-amber-500/15 text-amber-300",
        dot: "bg-amber-400",
      }
    : {
        label: "Sẵn sàng",
        className: "border-zinc-700/80 bg-zinc-800/70 text-zinc-300",
        dot: "bg-zinc-500",
      };

  return (
    <>
      <section className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
                <Timer className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Đồng hồ đếm ngược tổng
                </h2>
                <p className="text-xs text-zinc-500">
                  Hỗ trợ vượt 24 giờ (50h, 60h, 100h+)
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${statusBadge.className}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
              {statusBadge.label}
            </span>
          </div>

          {/* Main HH:MM:SS Readout */}
          <div className="mt-6 rounded-xl border border-zinc-800/80 bg-[#0b0b0e] px-4 py-6 text-center">
            <div
              className={`font-mono text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl ${
                isCompleted
                  ? "text-emerald-400"
                  : isRunning
                  ? "text-zinc-50"
                  : isPaused
                  ? "text-amber-200"
                  : "text-zinc-200"
              }`}
              aria-live="off"
            >
              {displayTime}
            </div>

            {isCompleted ? (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Đã hết giờ — Hoàn thành mục tiêu đếm ngược</span>
              </div>
            ) : (
              <p className="mt-2 text-xs text-zinc-500">
                {isIdle
                  ? "Nhập giờ, phút, giây bên dưới rồi bấm Start"
                  : `Tổng thời lượng đặt trước: ${formatDurationMs(
                      countdown.initialDurationMs,
                      "floor"
                    )}`}
              </p>
            )}

            {/* Slim Progress Bar */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800/90">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted ? "bg-emerald-500" : "bg-indigo-500"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* H / M / S Inputs */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="countdown-hours"
                className="mb-1.5 block text-xs font-medium text-zinc-400"
              >
                Giờ (HH)
              </label>
              <input
                id="countdown-hours"
                type="number"
                min={0}
                max={MAX_COUNTDOWN_HOURS}
                step={1}
                disabled={!isIdle}
                value={countdown.inputHours}
                onChange={(e) => handleHoursChange(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums outline-none transition-colors focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="countdown-minutes"
                className="mb-1.5 block text-xs font-medium text-zinc-400"
              >
                Phút (MM)
              </label>
              <input
                id="countdown-minutes"
                type="number"
                min={0}
                max={59}
                step={1}
                disabled={!isIdle}
                value={countdown.inputMinutes}
                onChange={(e) => handleMinutesChange(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums outline-none transition-colors focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="countdown-seconds"
                className="mb-1.5 block text-xs font-medium text-zinc-400"
              >
                Giây (SS)
              </label>
              <input
                id="countdown-seconds"
                type="number"
                min={0}
                max={59}
                step={1}
                disabled={!isIdle}
                value={countdown.inputSeconds}
                onChange={(e) => handleSecondsChange(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums outline-none transition-colors focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {isIdle && (
            <button
              type="button"
              onClick={onStart}
              disabled={configuredMs <= 0}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              <span>Start</span>
            </button>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500/90 px-4 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-amber-400"
            >
              <Pause className="h-4 w-4" />
              <span>Pause</span>
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              <Play className="h-4 w-4" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetClick}
            disabled={isIdle}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 ${
              isCompleted ? "flex-1 border-emerald-500/30 text-emerald-300 hover:border-emerald-500/50" : ""
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmResetOpen}
        title="Đặt lại đồng hồ đếm ngược tổng?"
        description="Đồng hồ đếm ngược tổng sẽ trở về trạng thái ban đầu theo thời lượng bạn đã nhập. Thao tác này không ảnh hưởng đến thời gian học hoặc tiến độ 15 tuần của 6 môn."
        confirmLabel="Đặt lại đồng hồ"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onReset();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
}
