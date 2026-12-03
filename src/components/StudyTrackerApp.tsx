"use client";

import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { MasterCountdownCard } from "@/components/MasterCountdownCard";
import { OverallStatsPanel } from "@/components/OverallStatsPanel";
import { SubjectOverviewGrid } from "@/components/SubjectOverviewGrid";
import { SubjectTabs } from "@/components/SubjectTabs";
import { SubjectTimerCard } from "@/components/SubjectTimerCard";
import { WeeklyTrackerTable } from "@/components/WeeklyTrackerTable";
import { useStudyTracker } from "@/hooks/useStudyTracker";
import { formatCurrentDateVi } from "@/lib/time";

export function StudyTrackerApp() {
  const {
    state,
    isHydrated,
    activeSubject,
    stats,
    countdownRemainingMs,
    subjectElapsedMap,
    totalStudiedMs,
    runningSubjectsCount,
    setActiveSubjectId,
    updateCountdownInputs,
    startCountdown,
    pauseCountdown,
    resumeCountdown,
    resetCountdown,
    updateSubjectName,
    updateSubjectGoalHours,
    startSubjectTimer,
    pauseSubjectTimer,
    resumeSubjectTimer,
    resetSubjectTimer,
    adjustWeekProgress,
    resetSubjectWeeks,
  } = useStudyTracker();

  const [formattedDate, setFormattedDate] = useState<string>("");
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  // Client-only date formatting to prevent SSR/client timezone hydration mismatches
  useEffect(() => {
    const updateDate = () => setFormattedDate(formatCurrentDateVi(new Date()));
    updateDate();
    const timer = window.setInterval(updateDate, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSelectFromOverview = (subjectId: string) => {
    setActiveSubjectId(subjectId);
    if (workspaceRef.current && window.innerWidth < 1024) {
      workspaceRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#09090b]">
        <Header
          formattedDate=""
          runningSubjectsCount={0}
          isCountdownRunning={false}
        />
        <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-[360px] animate-pulse rounded-xl border border-zinc-800/80 bg-[#111114] lg:col-span-5" />
            <div className="h-[360px] animate-pulse rounded-xl border border-zinc-800/80 bg-[#111114] lg:col-span-7" />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-xl border border-zinc-800/80 bg-[#111114]"
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] pb-16">
      <Header
        formattedDate={formattedDate}
        runningSubjectsCount={runningSubjectsCount}
        isCountdownRunning={state.countdown.status === "running"}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {/* 2. Dashboard: Master Countdown + Overall Statistics */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MasterCountdownCard
              countdown={state.countdown}
              remainingMs={countdownRemainingMs}
              onUpdateInputs={updateCountdownInputs}
              onStart={startCountdown}
              onPause={pauseCountdown}
              onResume={resumeCountdown}
              onReset={resetCountdown}
            />
          </div>

          <div className="lg:col-span-7">
            <OverallStatsPanel
              totalStudiedMs={totalStudiedMs}
              runningSubjectsCount={runningSubjectsCount}
              stats={stats}
            />
          </div>
        </div>

        {/* 3. Subject Overview: 6 Subjects & Individual Progress */}
        <SubjectOverviewGrid
          subjects={state.subjects}
          activeSubjectId={activeSubject.id}
          subjectProgressMap={stats.subjectProgressMap}
          subjectElapsedMap={subjectElapsedMap}
          onSelectSubject={handleSelectFromOverview}
        />

        {/* 4, 5, 6. Subject Tabs + Subject Timer + 15-Week Weekly Tracker */}
        <section
          ref={workspaceRef}
          aria-label="Chi tiết môn học đang chọn"
          className="space-y-4 scroll-mt-20"
        >
          <SubjectTabs
            subjects={state.subjects}
            activeSubjectId={activeSubject.id}
            subjectProgressMap={stats.subjectProgressMap}
            onSelectSubject={setActiveSubjectId}
          />

          <div
            role="tabpanel"
            id={`subject-panel-${activeSubject.id}`}
            aria-labelledby={`subject-tab-${activeSubject.id}`}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <SubjectTimerCard
                subject={activeSubject}
                elapsedMs={subjectElapsedMap[activeSubject.id] ?? 0}
                onUpdateName={(name) => updateSubjectName(activeSubject.id, name)}
                onUpdateGoalHours={(hours) =>
                  updateSubjectGoalHours(activeSubject.id, hours)
                }
                onStart={() => startSubjectTimer(activeSubject.id)}
                onPause={() => pauseSubjectTimer(activeSubject.id)}
                onResume={() => resumeSubjectTimer(activeSubject.id)}
                onReset={() => resetSubjectTimer(activeSubject.id)}
              />
            </div>

            <div className="lg:col-span-7">
              <WeeklyTrackerTable
                subject={activeSubject}
                subjectProgress={stats.subjectProgressMap[activeSubject.id] ?? 0}
                onAdjustWeek={(weekIndex, delta) =>
                  adjustWeekProgress(activeSubject.id, weekIndex, delta)
                }
                onResetWeeks={() => resetSubjectWeeks(activeSubject.id)}
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
