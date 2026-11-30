import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Smartphone, Trash2, UserPlus } from 'lucide-react';
import type { ClubSummary, StudentSummary } from '../types/greenClub';
import { calculateSwitchOffSavings } from '../utils/savingsCalculator';

interface StudentsViewProps {
  clubSummary: ClubSummary;
  selectedStudentId: string;
  activeStudentSummary?: StudentSummary;
  electricityRatePerKwh: number;
  currencySymbol: string;
  onSelectStudent: (studentId: string) => void;
  onDeleteLog: (logId: string) => void;
  onOpenLogModal: () => void;
  onOpenAddStudentModal: () => void;
  onOpenDeviceConfig: (studentId: string) => void;
}

export function StudentsView({
  clubSummary,
  selectedStudentId,
  activeStudentSummary,
  electricityRatePerKwh,
  currencySymbol,
  onSelectStudent,
  onDeleteLog,
  onOpenLogModal,
  onOpenAddStudentModal,
  onOpenDeviceConfig,
}: StudentsViewProps) {
  const isAllSelected = selectedStudentId === 'all' || !activeStudentSummary;
  const [scope, setScope] = useState<'active' | 'all'>(isAllSelected ? 'all' : 'active');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setScope(isAllSelected ? 'all' : 'active');
  }, [isAllSelected]);

  const studentMap = useMemo(() => {
    const map = new Map<string, StudentSummary>();
    for (const summary of clubSummary.studentSummaries) {
      map.set(summary.student.id, summary);
    }
    return map;
  }, [clubSummary.studentSummaries]);

  const rows = useMemo(() => {
    const baseLogs =
      scope === 'active' && activeStudentSummary
        ? activeStudentSummary.studentLogs
        : clubSummary.studentSummaries
            .flatMap((s) => s.studentLogs)
            .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

    const q = searchQuery.trim().toLowerCase();
    if (!q) return baseLogs;

    return baseLogs.filter((log) => {
      const stu = studentMap.get(log.studentId);
      return (
        log.note.toLowerCase().includes(q) ||
        log.date.includes(q) ||
        (stu?.student.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scope, activeStudentSummary, clubSummary.studentSummaries, searchQuery, studentMap]);

  const student = activeStudentSummary?.student;
  const deviceProfile = activeStudentSummary?.deviceProfile;
  const savings = activeStudentSummary?.savings;

  return (
    <div className="space-y-6">
      {/* Student Tabs & Add Student */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select student profile">
          <button
            type="button"
            role="tab"
            aria-selected={isAllSelected}
            onClick={() => onSelectStudent('all')}
            className={`h-9 rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
              isAllSelected
                ? 'border-[#15803D] bg-[#15803D] text-white'
                : 'border-[#D4DDD7] bg-white text-[#283B31] hover:bg-[#F2F5F3]'
            }`}
          >
            All Students
          </button>

          {clubSummary.studentSummaries.map((item) => {
            const isSelected = !isAllSelected && item.student.id === student?.id;
            return (
              <button
                key={item.student.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectStudent(item.student.id)}
                className={`h-9 rounded-lg border px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : 'border-[#D4DDD7] bg-white text-[#283B31] hover:bg-[#F2F5F3]'
                }`}
              >
                {item.student.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenAddStudentModal}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#D4DDD7] bg-white px-3.5 text-sm font-medium text-[#0E1A14] hover:bg-[#F2F5F3] whitespace-nowrap"
        >
          <UserPlus className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Selected Student or Combined All Students Breakdown */}
      {isAllSelected || !student || !deviceProfile || !savings ? (
        <section
          aria-label="All Students Combined Breakdown"
          className="rounded-xl border border-[#E2E8E4] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#EBF0ED] pb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0E1A14]">
                All Students (Combined)
              </h2>
              <p className="mt-1 text-sm text-[#5C7065]">
                {clubSummary.totalStudents} students · Combined weekly goal{' '}
                <span className="font-mono tabular-nums">{clubSummary.totalGoalHours} hrs</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              {clubSummary.totalStudents > 0 ? (
                <button
                  type="button"
                  onClick={onOpenLogModal}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Log Session</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAddStudentModal}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add First Student</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <p className="text-xs font-medium text-[#5C7065]">Club Coverage</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0E1A14]">
                {clubSummary.totalStudents} Students
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {clubSummary.totalSessions} total switch-off sessions
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Combined Electricity Saved</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0E1A14]">
                {(clubSummary.totalEnergySavedKwh * 1000).toFixed(1)} Wh
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {clubSummary.totalEnergySavedKwh.toFixed(3)} kWh avoided
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Combined Switch-Off Time</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0E1A14]">
                {clubSummary.totalHoursOff.toFixed(2)} hrs
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {clubSummary.totalChargesAvoided.toFixed(2)} full charges avoided
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Combined Money Saved</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#15803D]">
                {currencySymbol}
                {clubSummary.totalMoneySavedInr.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {clubSummary.totalCo2SavedKg.toFixed(3)} kg CO₂ offset
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="Selected Student Breakdown"
          className="rounded-xl border border-[#E2E8E4] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#EBF0ED] pb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#0E1A14]">{student.name}</h2>
              <p className="mt-1 text-sm text-[#5C7065]">
                {student.gradeOrDept} · {student.role} · Weekly goal{' '}
                <span className="font-mono tabular-nums">{student.weeklyGoalHours} hrs</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenDeviceConfig(student.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4DDD7] bg-white px-3 text-xs font-medium text-[#283B31] hover:bg-[#F2F5F3]"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Configure Phone</span>
              </button>
              <button
                type="button"
                onClick={onOpenLogModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 text-xs font-semibold text-white hover:bg-[#166534]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Session</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <p className="text-xs font-medium text-[#5C7065]">Saved Phone Profile</p>
              <p className="mt-1 text-sm font-semibold text-[#0E1A14]">
                {student.phoneConfig.phoneModel}
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {student.phoneConfig.batteryMah} mAh · {student.phoneConfig.chargerWatts}W ·{' '}
                {student.phoneConfig.fullChargeMinutes}m full charge
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Per Full Charge Wall Draw</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0E1A14]">
                {deviceProfile.energyPerFullChargeWh.toFixed(2)} Wh
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                Battery {deviceProfile.batteryWh.toFixed(2)} Wh ·{' '}
                {deviceProfile.energyPerHourSavedWh.toFixed(2)} Wh/hr off
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Total Switched Off</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0E1A14]">
                {activeStudentSummary.totalHoursOff.toFixed(2)} hrs
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {savings.chargesAvoided.toFixed(2)} full charges avoided
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#5C7065]">Individual Money Saved</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#15803D]">
                {currencySymbol}
                {savings.moneySavedInr.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-[#5C7065] font-mono tabular-nums">
                {savings.energySavedKwh.toFixed(4)} kWh × {currencySymbol}
                {electricityRatePerKwh}/kWh
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Switch-Off Logs Table */}
      <section
        aria-label="Switch-Off Session History"
        className="rounded-xl border border-[#E2E8E4] bg-white overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EBF0ED] px-5 py-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#F2F5F3] p-1 w-fit">
            {student && (
              <button
                type="button"
                onClick={() => setScope('active')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  scope === 'active'
                    ? 'bg-white text-[#0E1A14] shadow-xs'
                    : 'text-[#5C7065] hover:text-[#0E1A14]'
                }`}
              >
                {student.name.split(' ')[0]}&apos;s Logs
              </button>
            )}
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === 'all' || !student
                  ? 'bg-white text-[#0E1A14] shadow-xs'
                  : 'text-[#5C7065] hover:text-[#0E1A14]'
              }`}
            >
              All Club Logs
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8F84]"
              aria-hidden="true"
            />
            <label htmlFor="log-search" className="sr-only">
              Search switch-off logs
            </label>
            <input
              id="log-search"
              type="text"
              placeholder="Search date, note, or student"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#D4DDD7] bg-white pl-9 pr-3 text-sm text-[#0E1A14] placeholder:text-[#8DA095] focus:border-[#15803D] focus:outline-none"
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#0E1A14]">No switch-off sessions recorded yet</p>
            <p className="mt-1 text-xs text-[#5C7065]">
              {student
                ? `Log ${student.name}'s first phone switch-off block to calculate electricity and cost savings.`
                : 'Add a student and log their first phone switch-off session to see savings here.'}
            </p>
            <button
              type="button"
              onClick={clubSummary.totalStudents > 0 ? onOpenLogModal : onOpenAddStudentModal}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#166534]"
            >
              {clubSummary.totalStudents > 0 ? (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Log First Entry</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add First Student</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EBF0ED] bg-[#F8FAF9] text-xs font-medium text-[#5C7065]">
                  <th className="py-3 pl-5 pr-3">Date</th>
                  {scope === 'all' && <th className="py-3 px-3">Student</th>}
                  <th className="py-3 px-3">Activity Note</th>
                  <th className="py-3 px-3 text-right">Duration</th>
                  <th className="py-3 px-3 text-right">Energy</th>
                  <th className="py-3 px-3 text-right">Saved</th>
                  <th className="py-3 pl-3 pr-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF] text-sm">
                {rows.map((log) => {
                  const stuSummary = studentMap.get(log.studentId);
                  const sessionSavings = stuSummary
                    ? calculateSwitchOffSavings(
                        log.durationHours,
                        stuSummary.student.phoneConfig,
                        electricityRatePerKwh,
                      )
                    : null;

                  return (
                    <tr key={log.id} className="hover:bg-[#FAFBF9]">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-[#374B40] whitespace-nowrap">
                        {log.date}
                      </td>
                      {scope === 'all' && (
                        <td className="py-3 px-3 font-medium text-[#0E1A14] whitespace-nowrap">
                          {stuSummary?.student.name ?? log.studentId}
                        </td>
                      )}
                      <td className="py-3 px-3 text-[#283B31]">{log.note}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0E1A14] whitespace-nowrap">
                        {log.durationHours.toFixed(2)}h
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#374B40] whitespace-nowrap">
                        {sessionSavings ? `${sessionSavings.energySavedWh.toFixed(1)} Wh` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#15803D] whitespace-nowrap">
                        {sessionSavings
                          ? `${currencySymbol}${sessionSavings.moneySavedInr.toFixed(2)}`
                          : '—'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          aria-label={`Delete switch-off log from ${log.date}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64786D] hover:bg-red-50 hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
