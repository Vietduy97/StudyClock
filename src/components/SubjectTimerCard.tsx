"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Target,
} from "lucide-react";
import { MAX_GOAL_HOURS } from "@/lib/constants";
import {
  formatDurationMs,
  formatMsAsDecimalHours,
  hoursToMs,
} from "@/lib/time";
import type { Subject } from "@/types/study";
import { ConfirmModal } from "@/components/ConfirmModal";

interface SubjectTimerCardProps {
  subject: Subject;
  elapsedMs: number;
  onUpdateName: (name: string) => void;
  onUpdateGoalHours: (hours: number) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export function SubjectTimerCard({
  subject,
  elapsedMs,
  onUpdateName,
  onUpdateGoalHours,
  onStart,
  onPause,
  onResume,
  onReset,
}: SubjectTimerCardProps) {
  const [nameInput, setNameInput] = useState(subject.name);
  const [goalInput, setGoalInput] = useState(String(subject.goalHours));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Sync local inputs whenever switching between the 6 subject tabs or external sync
  useEffect(() => {
    setNameInput(subject.name);
  }, [subject.id, subject.name]);

  useEffect(() => {
    setGoalInput(String(subject.goalHours));
  }, [subject.id, subject.goalHours]);

  const isIdle = subject.timer.status === "idle";
  const isRunning = subject.timer.status === "running";
  const isPaused = subject.timer.status === "paused";

  const goalMs = hoursToMs(subject.goalHours);
  const remainingGoalMs = Math.max(0, goalMs - elapsedMs);
  const overtimeMs = goalMs > 0 ? Math.max(0, elapsedMs - goalMs) : 0;
  const hasReachedGoal = goalMs > 0 && elapsedMs >= goalMs;
  const goalCompletionPct = goalMs > 0 ? (elapsedMs / goalMs) * 100 : 0;

  const handleNameChange = (value: string) => {
    setNameInput(value);
    if (value.trim().length > 0) {
      onUpdateName(value);
    }
  };

  const handleNameBlur = () => {
    const trimmed = nameInput.trim();
    if (trimmed.length === 0) {
      const fallback = `Môn ${subject.index}`;
      setNameInput(fallback);
      onUpdateName(fallback);
    } else {
      setNameInput(trimmed);
      onUpdateName(trimmed);
    }
  };

  const handleGoalChange = (value: string) => {
    // Allow clean typing of decimal numbers (dot or comma)
    const normalized = value.replace(",", ".");
    if (normalized === "" || /^\d*\.?\d{0,2}$/.test(normalized)) {
      setGoalInput(normalized);
      if (normalized !== "" && normalized !== ".") {
        const parsed = parseFloat(normalized);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= MAX_GOAL_HOURS) {
          onUpdateGoalHours(parsed);
        }
      }
    }
  };

  const handleGoalBlur = () => {
    const parsed = parseFloat(goalInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setGoalInput("0");
      onUpdateGoalHours(0);
    } else {
      const clamped = Math.min(MAX_GOAL_HOURS, Math.round(parsed * 100) / 100);
      setGoalInput(String(clamped));
      onUpdateGoalHours(clamped);
    }
  };

  return (
    <>
      <section className="flex flex-col gap-5 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-indigo-400">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Bộ đếm thời gian môn #{subject.index}
              </h3>
              <p className="text-xs text-zinc-500">
                Hoạt động độc lập • Có thể chạy song song nhiều môn
              </p>
            </div>
          </div>

          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Đang học
            </span>
          ) : isPaused ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Tạm dừng
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-800/70 px-2.5 py-1 text-xs font-medium text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" />
              Chưa chạy
            </span>
          )}
        </div>

        {/* Editable Subject Name & Goal Hours */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <label
              htmlFor={`subject-name-${subject.id}`}
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400"
            >
              <Pencil className="h-3 w-3" />
              <span>Tên môn học</span>
            </label>
            <input
              id={`subject-name-${subject.id}`}
              type="text"
              maxLength={60}
              value={nameInput}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={handleNameBlur}
              placeholder={`Môn ${subject.index}`}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-sm text-zinc-100 outline-none transition-colors focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor={`subject-goal-${subject.id}`}
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-400"
            >
              <Target className="h-3 w-3" />
              <span>Mục tiêu (giờ)</span>
            </label>
            <input
              id={`subject-goal-${subject.id}`}
              type="text"
              inputMode="decimal"
              value={goalInput}
              onChange={(e) => handleGoalChange(e.target.value)}
              onBlur={handleGoalBlur}
              placeholder="30"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-zinc-100 tabular-nums outline-none transition-colors focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Read-only Studied Time Display */}
        <div className="rounded-xl border border-zinc-800/80 bg-[#0b0b0e] p-5 text-center">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Tổng thời gian đã học
          </span>
          <div
            className={`mt-2 font-mono text-4xl font-semibold tracking-tight tabular-nums ${
              isRunning
                ? "text-emerald-300"
                : isPaused
                ? "text-amber-200"
                : "text-zinc-100"
            }`}
          >
            {formatDurationMs(elapsedMs, "floor")}
          </div>
          <p className="mt-1.5 text-xs text-zinc-500">
            {formatMsAsDecimalHours(elapsedMs)}
          </p>

          {hasReachedGoal && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                Đạt 100% mục tiêu
                {overtimeMs >= 1000
                  ? ` (+${formatDurationMs(overtimeMs, "floor")} vượt mục tiêu)`
                  : " — Tiếp tục đếm"}
              </span>
            </div>
          )}
        </div>

        {/* Goal Progress Details */}
        <div className="rounded-xl border border-zinc-800/80 bg-[#0b0b0e] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Hoàn thành mục tiêu thời gian</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                hasReachedGoal ? "text-emerald-400" : "text-indigo-300"
              }`}
            >
              {goalMs > 0 ? `${goalCompletionPct.toFixed(2)}%` : "0.00%"}
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hasReachedGoal ? "bg-emerald-500" : "bg-indigo-500"
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, goalCompletionPct))}%`,
              }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-zinc-500">Thời gian còn lại so với mục tiêu</span>
            <span className="font-mono font-medium text-zinc-200 tabular-nums">
              {goalMs > 0
                ? formatDurationMs(
                    remainingGoalMs,
                    remainingGoalMs > 0 ? "ceil" : "floor"
                  )
                : "Chưa đặt mục tiêu"}
            </span>
          </div>
        </div>

        {/* Independent Timer Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isIdle && (
            <button
              type="button"
              onClick={onStart}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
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
            onClick={() => setConfirmResetOpen(true)}
            disabled={isIdle && elapsedMs === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmResetOpen}
        title={`Đặt lại thời gian học của "${subject.name}"?`}
        description="Tổng thời gian đã học của môn này sẽ trở về 00:00:00 và bộ đếm sẽ dừng lại. Tiến độ 15 tuần của môn này vẫn được giữ nguyên."
        confirmLabel="Xác nhận đặt lại timer"
        onConfirm={() => {
          setConfirmResetOpen(false);
          onReset();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </>
  );
}
