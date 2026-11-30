import { useEffect, useState } from 'react';
import { ArrowUpRight, Play, Square, Timer, UserPlus } from 'lucide-react';
import type { ClubSummary, StudentSummary } from '../types/greenClub';
import {
  calculateSwitchOffSavings,
  validateSwitchOffInput,
} from '../utils/savingsCalculator';

interface DashboardViewProps {
  clubSummary: ClubSummary;
  selectedStudentId: string;
  activeStudentSummary?: StudentSummary;
  electricityRatePerKwh: number;
  currencySymbol: string;
  onSelectStudent: (studentId: string) => void;
  onOpenStudentDetail: (studentId: string) => void;
  onOpenAllLogs: () => void;
  onOpenDeviceConfig: (studentId: string) => void;
  onOpenAddStudentModal: () => void;
  onAddLog: (input: {
    studentId: string;
    durationHours: number;
    date: string;
    note: string;
  }) => void;
}

const TIMER_STORAGE_KEY = 'green_club_active_timer_v1';

interface ActiveTimerState {
  studentId: string;
  startedAtMs: number;
}

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function DashboardView({
  clubSummary,
  selectedStudentId,
  activeStudentSummary,
  electricityRatePerKwh,
  currencySymbol,
  onSelectStudent,
  onOpenStudentDetail,
  onOpenAllLogs,
  onOpenDeviceConfig,
  onOpenAddStudentModal,
  onAddLog,
}: DashboardViewProps) {
  const hasStudents = clubSummary.totalStudents > 0 && Boolean(activeStudentSummary);
  const isAllStudents = selectedStudentId === 'all' || !activeStudentSummary;
  const [hoursInput, setHoursInput] = useState('2');
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [timerState, setTimerState] = useState<ActiveTimerState | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
    } catch {
      return null;
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!timerState) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timerState]);

  const activeStudent = activeStudentSummary?.student;
  const parsedHours = Number.parseFloat(hoursInput);
  const livePreview =
    activeStudent && Number.isFinite(parsedHours) && parsedHours > 0
      ? calculateSwitchOffSavings(
          parsedHours,
          activeStudent.phoneConfig,
          electricityRatePerKwh,
        )
      : null;

  const isTimerRunningForActive = Boolean(
    activeStudent && timerState?.studentId === activeStudent.id,
  );
  const elapsedMs = timerState ? Math.max(0, nowMs - timerState.startedAtMs) : 0;

  // Dynamic KPIs based on whether "All Students" or a specific student is selected
  const displayHoursOff = isAllStudents
    ? clubSummary.totalHoursOff
    : activeStudentSummary.totalHoursOff;
  const displaySessions = isAllStudents
    ? clubSummary.totalSessions
    : activeStudentSummary.sessionCount;
  const displayEnergyKwh = isAllStudents
    ? clubSummary.totalEnergySavedKwh
    : activeStudentSummary.savings.energySavedKwh;
  const displayEnergyWh = isAllStudents
    ? clubSummary.totalEnergySavedKwh * 1000
    : activeStudentSummary.savings.energySavedWh;
  const displayMoneySaved = isAllStudents
    ? clubSummary.totalMoneySavedInr
    : activeStudentSummary.savings.moneySavedInr;
  const displayCo2Kg = isAllStudents
    ? clubSummary.totalCo2SavedKg
    : activeStudentSummary.savings.co2SavedGrams / 1000;
  const scopeCaption = isAllStudents
    ? `All ${clubSummary.totalStudents} students · ${displaySessions} sessions`
    : `${activeStudentSummary.student.name} · ${displaySessions} sessions`;

  const handleStartTimer = () => {
    if (!activeStudent) return;
    const next: ActiveTimerState = {
      studentId: activeStudent.id,
      startedAtMs: Date.now(),
    };
    setTimerState(next);
    setNowMs(next.startedAtMs);
    window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(next));
    setFormSuccess(null);
  };

  const handleStopAndLogTimer = () => {
    if (!timerState) return;
    const elapsedHours = Math.max(0.1, Math.round((elapsedMs / 3600000) * 100) / 100);
    const today = new Date().toISOString().slice(0, 10);
    onAddLog({
      studentId: timerState.studentId,
      durationHours: elapsedHours,
      date: today,
      note: 'Live phone switch-off timer',
    });
    setTimerState(null);
    window.localStorage.removeItem(TIMER_STORAGE_KEY);
    setFormSuccess(`Logged ${elapsedHours}h from live switch-off timer.`);
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const err = validateSwitchOffInput(parsedHours, dateInput);
    if (err) {
      setFormError(err);
      setFormSuccess(null);
      return;
    }
    onAddLog({
      studentId: activeStudent.id,
      durationHours: parsedHours,
      date: dateInput,
      note: noteInput.trim() || 'Phone switched off',
    });
    setFormError(null);
    setNoteInput('');
    setFormSuccess(`Added ${parsedHours}h switch-off session for ${activeStudent.name}.`);
  };

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip (Combined All Students OR Selected Student) */}
      <section aria-label="Club Totals" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E8E4] bg-white p-5">
          <p className="text-xs font-medium text-[#5C7065]">
            {isAllStudents ? 'Combined Switch-Off Time' : 'Student Switch-Off Time'}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0E1A14]">
            {displayHoursOff.toFixed(1)} hrs
          </p>
          <p className="mt-1.5 text-xs text-[#64786D] tabular-nums">{scopeCaption}</p>
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-white p-5">
          <p className="text-xs font-medium text-[#5C7065]">Electricity Saved</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0E1A14]">
            {displayEnergyKwh.toFixed(3)} kWh
          </p>
          <p className="mt-1.5 text-xs text-[#64786D] tabular-nums">
            {displayEnergyWh.toFixed(1)} Wh avoided
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-white p-5">
          <p className="text-xs font-medium text-[#5C7065]">Money Saved</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
            {currencySymbol}
            {displayMoneySaved.toFixed(2)}
          </p>
          <p className="mt-1.5 text-xs text-[#64786D] tabular-nums">
            Calculated at {currencySymbol}
            {electricityRatePerKwh}/kWh tariff
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8E4] bg-white p-5">
          <p className="text-xs font-medium text-[#5C7065]">Grid CO₂ Avoided</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0E1A14]">
            {displayCo2Kg.toFixed(3)} kg
          </p>
          <p className="mt-1.5 text-xs text-[#64786D] tabular-nums">
            {(displayCo2Kg * 1000).toFixed(0)} g emissions offset
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Student List with Combined "All Students" Option */}
        <section
          aria-label="Student Savings Leaderboard"
          className="xl:col-span-7 rounded-xl border border-[#E2E8E4] bg-white overflow-hidden"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#EBF0ED] px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0E1A14]">
                Student Mobile Fasting Leaderboard
              </h2>
              <p className="mt-0.5 text-xs text-[#5C7065]">
                Select All Students for combined totals, or click any student for individual savings.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAddStudentModal}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D4DDD7] bg-white px-3 text-xs font-medium text-[#0E1A14] hover:bg-[#F2F5F3] whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              <span>Add Student</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBF0ED] bg-[#F8FAF9] text-xs font-medium text-[#5C7065]">
                  <th className="py-3 pl-5 pr-3">Student &amp; Phone</th>
                  <th className="py-3 px-3 text-right">Hours Off</th>
                  <th className="py-3 px-3 text-right">Energy</th>
                  <th className="py-3 px-3 text-right">Saved</th>
                  <th className="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF] text-sm">
                {/* Combined All Students Row */}
                <tr
                  className={`transition-colors ${
                    isAllStudents ? 'bg-[#F2F9F4]' : 'bg-[#FAFBF9] hover:bg-[#F4F8F5]'
                  }`}
                >
                  <td className="py-3.5 pl-5 pr-3 align-top">
                    <button
                      type="button"
                      onClick={() => onSelectStudent('all')}
                      className="text-left group"
                    >
                      <span className="font-semibold text-[#0E1A14] group-hover:text-[#15803D]">
                        All Students
                      </span>
                    </button>
                    <p className="mt-0.5 text-xs text-[#5C7065]">
                      Combined total ·{' '}
                      <span className="font-mono tabular-nums">
                        {clubSummary.totalStudents} students
                      </span>{' '}
                      ·{' '}
                      <span className="font-mono tabular-nums">
                        {clubSummary.totalSessions} sessions
                      </span>
                    </p>
                    <div className="mt-2 flex items-center gap-2 max-w-[200px]">
                      <div className="h-1.5 flex-1 rounded-full bg-[#E5ECE8] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#15803D]"
                          style={{ width: `${clubSummary.combinedGoalProgressPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#5C7065]">
                        {clubSummary.combinedGoalProgressPct}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 text-right align-top font-mono text-sm font-semibold tabular-nums text-[#0E1A14]">
                    {clubSummary.totalHoursOff.toFixed(1)}h
                    <p className="mt-0.5 text-xs font-normal text-[#64786D]">
                      / {clubSummary.totalGoalHours}h goal
                    </p>
                  </td>

                  <td className="py-3.5 px-3 text-right align-top font-mono text-sm tabular-nums text-[#283B31]">
                    {(clubSummary.totalEnergySavedKwh * 1000).toFixed(1)} Wh
                    <p className="mt-0.5 text-xs text-[#64786D]">
                      {clubSummary.totalChargesAvoided.toFixed(2)} chg
                    </p>
                  </td>

                  <td className="py-3.5 px-3 text-right align-top font-mono text-sm font-semibold tabular-nums text-[#15803D]">
                    {currencySymbol}
                    {clubSummary.totalMoneySavedInr.toFixed(2)}
                  </td>

                  <td className="py-3.5 pl-3 pr-5 text-right align-top">
                    <button
                      type="button"
                      onClick={onOpenAllLogs}
                      aria-label="View all students logs"
                      className="inline-flex items-center gap-1 rounded-md border border-[#D4DDD7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#283B31] hover:bg-[#F2F5F3] whitespace-nowrap"
                    >
                      <span>Logs</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>

                {/* Individual Students */}
                {clubSummary.studentSummaries.map((item) => {
                  const isActive = !isAllStudents && item.student.id === activeStudent?.id;
                  return (
                    <tr
                      key={item.student.id}
                      className={`transition-colors ${
                        isActive ? 'bg-[#F2F9F4]' : 'hover:bg-[#FAFBF9]'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectStudent(item.student.id)}
                          className="text-left group"
                        >
                          <span className="font-semibold text-[#0E1A14] group-hover:text-[#15803D]">
                            {item.student.name}
                          </span>
                        </button>
                        <p className="mt-0.5 text-xs text-[#5C7065]">
                          {item.student.phoneConfig.phoneModel} ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.student.phoneConfig.batteryMah} mAh
                          </span>{' '}
                          ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.student.phoneConfig.chargerWatts}W
                          </span>{' '}
                          ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.student.phoneConfig.fullChargeMinutes}m
                          </span>
                        </p>
                        <div className="mt-2 flex items-center gap-2 max-w-[200px]">
                          <div className="h-1.5 flex-1 rounded-full bg-[#E5ECE8] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#16A34A]"
                              style={{ width: `${item.goalProgressPct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-[#5C7065]">
                            {item.goalProgressPct}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right align-top font-mono text-sm font-medium tabular-nums text-[#0E1A14]">
                        {item.totalHoursOff.toFixed(1)}h
                        <p className="mt-0.5 text-xs font-normal text-[#64786D]">
                          / {item.student.weeklyGoalHours}h goal
                        </p>
                      </td>

                      <td className="py-3.5 px-3 text-right align-top font-mono text-sm tabular-nums text-[#283B31]">
                        {item.savings.energySavedWh.toFixed(1)} Wh
                        <p className="mt-0.5 text-xs text-[#64786D]">
                          {item.savings.chargesAvoided.toFixed(2)} chg
                        </p>
                      </td>

                      <td className="py-3.5 px-3 text-right align-top font-mono text-sm font-semibold tabular-nums text-[#15803D]">
                        {currencySymbol}
                        {item.savings.moneySavedInr.toFixed(2)}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right align-top">
                        <button
                          type="button"
                          onClick={() => onOpenStudentDetail(item.student.id)}
                          aria-label={`View ${item.student.name} logs`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D4DDD7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#283B31] hover:bg-[#F2F5F3] whitespace-nowrap"
                        >
                          <span>Logs</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!hasStudents && (
              <div className="border-t border-[#EBF0ED] px-6 py-8 text-center">
                <p className="text-sm font-medium text-[#0E1A14]">No students added yet</p>
                <p className="mt-1 text-xs text-[#5C7065]">
                  Add each club member and their phone specs once to start tracking switch-off savings.
                </p>
                <button
                  type="button"
                  onClick={onOpenAddStudentModal}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add First Student</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Combined Summary / Active Student Timer & Quick Logger OR Empty State */}
        <section
          aria-label="Quick Switch-Off Logger"
          className="xl:col-span-5 rounded-xl border border-[#E2E8E4] bg-white p-5 space-y-5"
        >
          {!hasStudents || !activeStudent || !activeStudentSummary ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs font-medium text-[#5C7065]">Quick Switch-Off Logger</p>
              <h2 className="font-display text-lg font-semibold text-[#0E1A14]">
                Add a Student to Begin
              </h2>
              <p className="text-xs text-[#5C7065] max-w-xs mx-auto">
                All counters start at zero. Once you add a student with their phone model, mAh, charger watts, and charge time, you can run the live timer or log sessions here.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenAddStudentModal}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Add First Student</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {isAllStudents ? (
                <div className="border-b border-[#EBF0ED] pb-4 space-y-3">
                  <div>
                    <p className="text-xs font-medium text-[#5C7065]">Combined Club View</p>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-[#0E1A14]">
                      All Students ({clubSummary.totalStudents})
                    </h2>
                    <p className="mt-1 text-xs text-[#5C7065]">
                      Avg{' '}
                      <span className="font-mono tabular-nums">
                        {(
                          clubSummary.totalHoursOff / Math.max(1, clubSummary.totalStudents)
                        ).toFixed(1)}
                        h
                      </span>{' '}
                      per student ·{' '}
                      <span className="font-mono tabular-nums">
                        {clubSummary.totalChargesAvoided.toFixed(2)}
                      </span>{' '}
                      full charges avoided
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="logger-student-select"
                      className="block text-xs font-medium text-[#374B40]"
                    >
                      Log or Time Session For
                    </label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <select
                        id="logger-student-select"
                        value={activeStudent.id}
                        onChange={(e) => onSelectStudent(e.target.value)}
                        className="h-9 flex-1 rounded-lg border border-[#D4DDD7] bg-white px-3 text-sm text-[#0E1A14] focus:border-[#15803D] focus:outline-none"
                      >
                        {clubSummary.studentSummaries.map((s) => (
                          <option key={s.student.id} value={s.student.id}>
                            {s.student.name} ({s.student.phoneConfig.phoneModel})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onOpenDeviceConfig(activeStudent.id)}
                        className="h-9 rounded-lg border border-[#D4DDD7] bg-white px-3 text-xs font-medium text-[#283B31] hover:bg-[#F2F5F3] whitespace-nowrap shrink-0"
                      >
                        Edit Phone
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3 border-b border-[#EBF0ED] pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#5C7065]">Active Student</p>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-[#0E1A14]">
                      {activeStudent.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#5C7065]">
                      {activeStudent.phoneConfig.phoneModel} ·{' '}
                      <span className="font-mono tabular-nums">
                        {activeStudentSummary.deviceProfile.energyPerFullChargeWh.toFixed(1)} Wh/charge
                      </span>{' '}
                      ·{' '}
                      <span className="font-mono tabular-nums">
                        {currencySymbol}
                        {activeStudentSummary.deviceProfile.costPerHourSavedInr.toFixed(3)}/hr
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDeviceConfig(activeStudent.id)}
                    className="rounded-lg border border-[#D4DDD7] bg-white px-3 py-1.5 text-xs font-medium text-[#283B31] hover:bg-[#F2F5F3] whitespace-nowrap shrink-0"
                  >
                    Edit Phone
                  </button>
                </div>
              )}

              {/* Live Switch-Off Stopwatch */}
              <div className="border-b border-[#EBF0ED] pb-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#374B40]">
                    <Timer className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                    <span>Live Phone Switch-Off Timer</span>
                  </div>
                  {timerState && !isTimerRunningForActive && (
                    <span className="text-xs text-amber-700">Running for another student</span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-4">
                  <span
                    data-testid="live-timer-display"
                    className="font-mono text-2xl font-semibold tabular-nums text-[#0E1A14]"
                  >
                    {isTimerRunningForActive ? formatElapsed(elapsedMs) : '00:00:00'}
                  </span>

                  {!isTimerRunningForActive ? (
                    <button
                      type="button"
                      onClick={handleStartTimer}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#15803D] bg-[#ECFDF3] px-4 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7] whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Start Timer</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopAndLogTimer}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0E1A14] px-4 text-xs font-semibold text-white hover:bg-[#1E3529] whitespace-nowrap"
                    >
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Stop &amp; Log</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Manual Log Form */}
              <form onSubmit={handleQuickSubmit} className="space-y-4">
                <p className="text-xs font-semibold text-[#0E1A14]">Log Completed Switch-Off Hours</p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dash-hours" className="block text-xs font-medium text-[#374B40]">
                      Hours Off
                    </label>
                    <input
                      id="dash-hours"
                      type="number"
                      step="any"
                      min="0.1"
                      max="24"
                      value={hoursInput}
                      onChange={(e) => {
                        setHoursInput(e.target.value);
                        setFormError(null);
                      }}
                      className="mt-1 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="dash-date" className="block text-xs font-medium text-[#374B40]">
                      Date
                    </label>
                    <input
                      id="dash-date"
                      type="date"
                      value={dateInput}
                      onChange={(e) => {
                        setDateInput(e.target.value);
                        setFormError(null);
                      }}
                      className="mt-1 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dash-note" className="block text-xs font-medium text-[#374B40]">
                    Note
                  </label>
                  <input
                    id="dash-note"
                    type="text"
                    maxLength={120}
                    placeholder="What did you do offline?"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm placeholder:text-[#8DA095] focus:border-[#15803D] focus:outline-none"
                  />
                </div>

                {livePreview && (
                  <div className="flex items-center justify-between text-xs text-[#4B5E54] bg-[#F8FAF9] border border-[#E2E8E4] rounded-lg px-3 py-2.5">
                    <span>Session savings</span>
                    <span className="font-mono font-semibold tabular-nums text-[#15803D]">
                      {livePreview.energySavedWh.toFixed(1)} Wh · {currencySymbol}
                      {livePreview.moneySavedInr.toFixed(2)}
                    </span>
                  </div>
                )}

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {formError}
                  </p>
                )}
                {formSuccess && (
                  <p role="status" className="text-xs font-medium text-[#15803D]">
                    {formSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="h-10 w-full rounded-lg bg-[#15803D] px-4 text-sm font-semibold text-white hover:bg-[#166534] transition-colors"
                >
                  Save Switch-Off Session
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
