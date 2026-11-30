import { useEffect, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import type { StudentProfile } from '../types/greenClub';
import {
  calculateSwitchOffSavings,
  validateSwitchOffInput,
} from '../utils/savingsCalculator';

interface LogModalProps {
  open: boolean;
  onClose: () => void;
  students: StudentProfile[];
  initialStudentId: string;
  electricityRatePerKwh: number;
  currencySymbol: string;
  onSubmitLog: (input: {
    studentId: string;
    durationHours: number;
    date: string;
    note: string;
  }) => void;
  onOpenAddStudentModal: () => void;
}

const PRESET_HOURS = [1, 2, 3, 4, 6];

export function LogModal({
  open,
  onClose,
  students,
  initialStudentId,
  electricityRatePerKwh,
  currencySymbol,
  onSubmitLog,
  onOpenAddStudentModal,
}: LogModalProps) {
  const [studentId, setStudentId] = useState(initialStudentId);
  const [durationHours, setDurationHours] = useState('2.5');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStudentId(initialStudentId || students[0]?.id || '');
      setError(null);
    }
  }, [open, initialStudentId, students]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedStudent = students.find((s) => s.id === studentId) ?? students[0];
  const parsedHours = Number.parseFloat(durationHours);
  const preview =
    selectedStudent && Number.isFinite(parsedHours) && parsedHours > 0
      ? calculateSwitchOffSavings(
          parsedHours,
          selectedStudent.phoneConfig,
          electricityRatePerKwh,
        )
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const validationError = validateSwitchOffInput(parsedHours, date);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSubmitLog({
      studentId: selectedStudent.id,
      durationHours: parsedHours,
      date,
      note: note.trim() || 'Phone switched off',
    });
    setNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E2E8E4] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EBF0ED] pb-4">
          <div>
            <h2 id="log-modal-title" className="font-display text-lg font-semibold text-[#0E1A14]">
              Log Phone Switch-Off Session
            </h2>
            <p className="mt-1 text-xs text-[#5C7065]">
              Uses the student&apos;s saved phone and charger profile automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C7065] hover:bg-[#F2F5F3] hover:text-[#0E1A14]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!selectedStudent ? (
          <div className="mt-5 space-y-4 text-center py-4">
            <p className="text-sm text-[#374B40]">
              Add at least one student and their phone details before logging switch-off hours.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAddStudentModal();
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Student</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="modal-student" className="block text-xs font-medium text-[#374B40]">
                Student
              </label>
              <select
                id="modal-student"
                value={selectedStudent.id}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] bg-white px-3 text-sm text-[#0E1A14] focus:border-[#15803D] focus:outline-none"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phoneConfig.phoneModel})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg border border-[#E2E8E4] bg-[#F8FAF9] px-3.5 py-2.5 text-xs text-[#4B5E54]">
              Saved profile: {selectedStudent.phoneConfig.phoneModel} ·{' '}
              <span className="font-mono tabular-nums">
                {selectedStudent.phoneConfig.batteryMah} mAh
              </span>{' '}
              ·{' '}
              <span className="font-mono tabular-nums">
                {selectedStudent.phoneConfig.chargerWatts}W
              </span>{' '}
              ·{' '}
              <span className="font-mono tabular-nums">
                {selectedStudent.phoneConfig.fullChargeMinutes} min
              </span>{' '}
              full charge
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="modal-hours" className="block text-xs font-medium text-[#374B40]">
                  Hours Switched Off
                </label>
                <input
                  id="modal-hours"
                  type="number"
                  step="any"
                  min="0.1"
                  max="24"
                  value={durationHours}
                  onChange={(e) => {
                    setDurationHours(e.target.value);
                    setError(null);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] bg-white px-3 font-mono text-sm tabular-nums text-[#0E1A14] focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="modal-date" className="block text-xs font-medium text-[#374B40]">
                  Date
                </label>
                <input
                  id="modal-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setError(null);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] bg-white px-3 font-mono text-sm tabular-nums text-[#0E1A14] focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#5C7065]">Quick duration:</span>
              {PRESET_HOURS.map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setDurationHours(String(hrs))}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                    Number(durationHours) === hrs
                      ? 'border-[#15803D] bg-[#ECFDF3] text-[#15803D] font-semibold'
                      : 'border-[#D4DDD7] bg-white text-[#374B40] hover:bg-[#F2F5F3]'
                  }`}
                >
                  {hrs}h
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="modal-note" className="block text-xs font-medium text-[#374B40]">
                Activity Note (optional)
              </label>
              <input
                id="modal-note"
                type="text"
                maxLength={120}
                placeholder="e.g., Library study block, evening walk"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] bg-white px-3 text-sm text-[#0E1A14] placeholder:text-[#8DA095] focus:border-[#15803D] focus:outline-none"
              />
            </div>

            {preview && (
              <div className="flex items-center justify-between rounded-lg border border-[#D8E7DD] bg-[#F2F9F4] px-4 py-3 text-xs">
                <span className="font-medium text-[#166534]">Estimated Session Savings</span>
                <span className="font-mono font-semibold tabular-nums text-[#14532D]">
                  {preview.energySavedWh.toFixed(1)} Wh · {currencySymbol}
                  {preview.moneySavedInr.toFixed(2)} · {preview.co2SavedGrams.toFixed(1)} g CO₂
                </span>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-[#D4DDD7] bg-white px-4 text-sm font-medium text-[#374B40] hover:bg-[#F2F5F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                Save Switch-Off Log
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
