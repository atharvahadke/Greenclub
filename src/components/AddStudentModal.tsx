import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { PhoneConfig, StudentProfile } from '../types/greenClub';
import { validatePhoneConfig } from '../utils/savingsCalculator';

interface AddStudentModalProps {
  open: boolean;
  onClose: () => void;
  onAddStudent: (student: StudentProfile) => void;
}

export function AddStudentModal({ open, onClose, onAddStudent }: AddStudentModalProps) {
  const [name, setName] = useState('');
  const [gradeOrDept, setGradeOrDept] = useState('');
  const [role, setRole] = useState('Member');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState('12');
  const [phoneModel, setPhoneModel] = useState('');
  const [batteryMah, setBatteryMah] = useState('5000');
  const [chargerWatts, setChargerWatts] = useState('33');
  const [fullChargeMinutes, setFullChargeMinutes] = useState('70');
  const [activeHoursPerCharge, setActiveHoursPerCharge] = useState('8');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Student name is required.');
      return;
    }

    const phoneConfig: PhoneConfig = {
      phoneModel: phoneModel.trim(),
      batteryMah: Number(batteryMah),
      chargerWatts: Number(chargerWatts),
      fullChargeMinutes: Number(fullChargeMinutes),
      activeHoursPerCharge: Number(activeHoursPerCharge),
    };

    const configError = validatePhoneConfig(phoneConfig);
    if (configError) {
      setError(configError);
      return;
    }

    const goal = Number(weeklyGoalHours);
    if (!Number.isFinite(goal) || goal < 1 || goal > 100) {
      setError('Weekly goal must be between 1 and 100 hours.');
      return;
    }

    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    onAddStudent({
      id: `stu-${slug || 'member'}-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      gradeOrDept: gradeOrDept.trim() || 'Green Club',
      role: role.trim() || 'Member',
      weeklyGoalHours: goal,
      phoneConfig,
    });

    setName('');
    setGradeOrDept('');
    setPhoneModel('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-student-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E8E4] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EBF0ED] pb-4">
          <div>
            <h2 id="add-student-title" className="font-display text-lg font-semibold text-[#0E1A14]">
              Add Green Club Student
            </h2>
            <p className="mt-1 text-xs text-[#5C7065]">
              Configure student profile and phone hardware specs once; saved to JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add student modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C7065] hover:bg-[#F2F5F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-stu-name" className="block text-xs font-medium text-[#374B40]">
                Full Name
              </label>
              <input
                id="new-stu-name"
                type="text"
                placeholder="e.g., Ananya Rao"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="new-stu-dept" className="block text-xs font-medium text-[#374B40]">
                Class / Department
              </label>
              <input
                id="new-stu-dept"
                type="text"
                placeholder="e.g., B.Sc. Physics"
                value={gradeOrDept}
                onChange={(e) => setGradeOrDept(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-stu-role" className="block text-xs font-medium text-[#374B40]">
                Club Role
              </label>
              <input
                id="new-stu-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm focus:border-[#15803D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="new-stu-goal" className="block text-xs font-medium text-[#374B40]">
                Weekly Target (Hours Off)
              </label>
              <input
                id="new-stu-goal"
                type="number"
                min="1"
                max="100"
                value={weeklyGoalHours}
                onChange={(e) => setWeeklyGoalHours(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-[#EBF0ED] pt-4">
            <p className="text-xs font-semibold text-[#0E1A14]">Phone & Charger Configuration</p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="new-phone-model" className="block text-xs font-medium text-[#374B40]">
                  Phone Model
                </label>
                <input
                  id="new-phone-model"
                  type="text"
                  placeholder="e.g., Pixel 8a"
                  value={phoneModel}
                  onChange={(e) => setPhoneModel(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="new-battery-mah" className="block text-xs font-medium text-[#374B40]">
                  Battery Capacity (mAh)
                </label>
                <input
                  id="new-battery-mah"
                  type="number"
                  value={batteryMah}
                  onChange={(e) => setBatteryMah(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="new-charger-w" className="block text-xs font-medium text-[#374B40]">
                  Charger Output (Watts)
                </label>
                <input
                  id="new-charger-w"
                  type="number"
                  value={chargerWatts}
                  onChange={(e) => setChargerWatts(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="new-charge-min" className="block text-xs font-medium text-[#374B40]">
                  Full Charge Time (Minutes)
                </label>
                <input
                  id="new-charge-min"
                  type="number"
                  value={fullChargeMinutes}
                  onChange={(e) => setFullChargeMinutes(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="new-active-hrs" className="block text-xs font-medium text-[#374B40]">
                  Active Hours per Full Charge
                </label>
                <input
                  id="new-active-hrs"
                  type="number"
                  step="0.5"
                  value={activeHoursPerCharge}
                  onChange={(e) => setActiveHoursPerCharge(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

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
              Add Student
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
