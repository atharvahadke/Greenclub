import { useEffect, useState } from 'react';
import { Check, UserPlus } from 'lucide-react';
import { DEFAULT_ELECTRICITY_RATE_INR_PER_KWH } from '../config/appConfig';
import type { PhoneConfig, StudentProfile } from '../types/greenClub';
import {
  calculateDeviceEnergyProfile,
  calculateSwitchOffSavings,
  validatePhoneConfig,
} from '../utils/savingsCalculator';

interface DeviceConfigViewProps {
  students: StudentProfile[];
  activeStudentId: string;
  electricityRatePerKwh: number;
  currencySymbol: string;
  onSelectStudent: (studentId: string) => void;
  onSavePhoneConfig: (
    studentId: string,
    phoneConfig: PhoneConfig,
    weeklyGoalHours: number,
  ) => void;
  onUpdateElectricityRate: (nextRate: number) => void;
  onOpenAddStudentModal: () => void;
}

export function DeviceConfigView({
  students,
  activeStudentId,
  electricityRatePerKwh,
  currencySymbol,
  onSelectStudent,
  onSavePhoneConfig,
  onUpdateElectricityRate,
  onOpenAddStudentModal,
}: DeviceConfigViewProps) {
  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0];

  const [phoneModel, setPhoneModel] = useState(activeStudent?.phoneConfig.phoneModel ?? '');
  const [batteryMah, setBatteryMah] = useState(
    String(activeStudent?.phoneConfig.batteryMah ?? 5000),
  );
  const [chargerWatts, setChargerWatts] = useState(
    String(activeStudent?.phoneConfig.chargerWatts ?? 33),
  );
  const [fullChargeMinutes, setFullChargeMinutes] = useState(
    String(activeStudent?.phoneConfig.fullChargeMinutes ?? 70),
  );
  const [activeHoursPerCharge, setActiveHoursPerCharge] = useState(
    String(activeStudent?.phoneConfig.activeHoursPerCharge ?? 8),
  );
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(
    String(activeStudent?.weeklyGoalHours ?? 12),
  );
  const [rateInput, setRateInput] = useState(String(electricityRatePerKwh));
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!activeStudent) return;
    setPhoneModel(activeStudent.phoneConfig.phoneModel);
    setBatteryMah(String(activeStudent.phoneConfig.batteryMah));
    setChargerWatts(String(activeStudent.phoneConfig.chargerWatts));
    setFullChargeMinutes(String(activeStudent.phoneConfig.fullChargeMinutes));
    setActiveHoursPerCharge(String(activeStudent.phoneConfig.activeHoursPerCharge));
    setWeeklyGoalHours(String(activeStudent.weeklyGoalHours));
    setError(null);
    setSavedNotice(null);
  }, [activeStudent]);

  useEffect(() => {
    setRateInput(String(electricityRatePerKwh));
  }, [electricityRatePerKwh]);

  const draftConfig: PhoneConfig = {
    phoneModel,
    batteryMah: Number(batteryMah) || 0,
    chargerWatts: Number(chargerWatts) || 0,
    fullChargeMinutes: Number(fullChargeMinutes) || 0,
    activeHoursPerCharge: Number(activeHoursPerCharge) || 1,
  };

  const previewProfile = calculateDeviceEnergyProfile(draftConfig, electricityRatePerKwh);
  const sample4hSavings = calculateSwitchOffSavings(4, draftConfig, electricityRatePerKwh);

  const handleSaveDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const validationErr = validatePhoneConfig(draftConfig);
    if (validationErr) {
      setError(validationErr);
      setSavedNotice(null);
      return;
    }
    const goal = Number(weeklyGoalHours);
    if (!Number.isFinite(goal) || goal < 1 || goal > 100) {
      setError('Weekly goal must be between 1 and 100 hours.');
      setSavedNotice(null);
      return;
    }
    onSavePhoneConfig(activeStudent.id, draftConfig, goal);
    setError(null);
    setSavedNotice(`Saved ${draftConfig.phoneModel} profile for ${activeStudent.name}.`);
  };

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRate = Number.parseFloat(rateInput);
    if (!Number.isFinite(parsedRate) || parsedRate <= 0 || parsedRate > 50) {
      setError('Electricity tariff must be between 0.5 and 50 INR/kWh.');
      return;
    }
    onUpdateElectricityRate(parsedRate);
    setError(null);
    setSavedNotice(`Updated club electricity rate to ${currencySymbol}${parsedRate}/kWh.`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E2E8E4] bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0E1A14]">
              One-Time Phone &amp; Charger Setup
            </h2>
            <p className="mt-1 text-xs text-[#5C7065]">
              Enter each student&apos;s phone model, battery mAh, charger wattage, and full charge time once. Future switch-off logs reuse these saved specs automatically.
            </p>
          </div>
          {activeStudent && (
            <div className="shrink-0">
              <label htmlFor="device-student-select" className="sr-only">
                Select student to configure
              </label>
              <select
                id="device-student-select"
                value={activeStudent.id}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="h-10 rounded-lg border border-[#D4DDD7] bg-white px-3 text-sm font-medium text-[#0E1A14] focus:border-[#15803D] focus:outline-none"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form or Empty State */}
        {!activeStudent ? (
          <section className="lg:col-span-7 rounded-xl border border-[#E2E8E4] bg-white p-8 text-center space-y-3">
            <h3 className="font-display text-base font-semibold text-[#0E1A14]">
              No Students Configured Yet
            </h3>
            <p className="text-xs text-[#5C7065] max-w-md mx-auto">
              Add your first Green Club student along with their phone model, battery capacity, charger wattage, and full charge time.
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
          </section>
        ) : (
          <form
            onSubmit={handleSaveDevice}
            className="lg:col-span-7 rounded-xl border border-[#E2E8E4] bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="border-b border-[#EBF0ED] pb-3">
              <h3 className="font-display text-base font-semibold text-[#0E1A14]">
                {activeStudent.name}&apos;s Device Specifications
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="cfg-model" className="block text-xs font-medium text-[#374B40]">
                  Phone Model
                </label>
                <input
                  id="cfg-model"
                  type="text"
                  value={phoneModel}
                  onChange={(e) => setPhoneModel(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-mah" className="block text-xs font-medium text-[#374B40]">
                  Battery Capacity (mAh)
                </label>
                <input
                  id="cfg-mah"
                  type="number"
                  min="1000"
                  max="15000"
                  value={batteryMah}
                  onChange={(e) => setBatteryMah(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-watts" className="block text-xs font-medium text-[#374B40]">
                  Charger Wattage (W)
                </label>
                <input
                  id="cfg-watts"
                  type="number"
                  min="5"
                  max="240"
                  value={chargerWatts}
                  onChange={(e) => setChargerWatts(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-charge-mins" className="block text-xs font-medium text-[#374B40]">
                  Time to Full Charge 0–100% (Minutes)
                </label>
                <input
                  id="cfg-charge-mins"
                  type="number"
                  min="10"
                  max="480"
                  value={fullChargeMinutes}
                  onChange={(e) => setFullChargeMinutes(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-active-hours" className="block text-xs font-medium text-[#374B40]">
                  Active Hours per Full Charge
                </label>
                <input
                  id="cfg-active-hours"
                  type="number"
                  step="0.5"
                  min="2"
                  max="24"
                  value={activeHoursPerCharge}
                  onChange={(e) => setActiveHoursPerCharge(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-goal" className="block text-xs font-medium text-[#374B40]">
                  Weekly Switch-Off Goal (Hours)
                </label>
                <input
                  id="cfg-goal"
                  type="number"
                  min="1"
                  max="100"
                  value={weeklyGoalHours}
                  onChange={(e) => setWeeklyGoalHours(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {error}
              </p>
            )}
            {savedNotice && (
              <p role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{savedNotice}</span>
              </p>
            )}

            <div className="pt-1">
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#15803D] px-5 text-sm font-semibold text-white hover:bg-[#166534] transition-colors"
              >
                Save Phone Configuration
              </button>
            </div>
          </form>
        )}

        {/* Right: Live Formula & Tariff Panel */}
        <div className="lg:col-span-5 space-y-6">
          {activeStudent && (
            <section
              aria-label="Live Savings Formula Preview"
              className="rounded-xl border border-[#E2E8E4] bg-white p-5 sm:p-6 space-y-4"
            >
              <h3 className="font-display text-base font-semibold text-[#0E1A14]">
                Personalized Energy Math
              </h3>
              <dl className="divide-y divide-[#EEF2EF] text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5C7065]">Battery Capacity</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#0E1A14]">
                    {previewProfile.batteryWh.toFixed(2)} Wh
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5C7065]">Charger Cycle Draw (CC-CV)</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#0E1A14]">
                    {previewProfile.chargerCycleWh.toFixed(2)} Wh
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5C7065]">Wall Energy / Full Charge</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0E1A14]">
                    {previewProfile.energyPerFullChargeWh.toFixed(2)} Wh
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5C7065]">Saved per Hour Off</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#0E1A14]">
                    {previewProfile.energyPerHourSavedWh.toFixed(2)} Wh/hr
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#5C7065]">4-Hour Fast Example</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#15803D]">
                    {sample4hSavings.energySavedWh.toFixed(1)} Wh · {currencySymbol}
                    {sample4hSavings.moneySavedInr.toFixed(2)}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <form
            onSubmit={handleSaveRate}
            className="rounded-xl border border-[#E2E8E4] bg-white p-5 sm:p-6 space-y-3"
          >
            <h3 className="font-display text-base font-semibold text-[#0E1A14]">
              Electricity Tariff ({currencySymbol}/kWh)
            </h3>
            <p className="text-xs text-[#5C7065]">
              Default is set to{' '}
              <span className="font-mono font-semibold text-[#0E1A14]">
                {DEFAULT_ELECTRICITY_RATE_INR_PER_KWH}
              </span>{' '}
              in <span className="font-mono">src/config/appConfig.ts</span> and{' '}
              <span className="font-mono">src/data/greenClubData.json</span>.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <label htmlFor="tariff-rate" className="sr-only">
                Electricity rate per kWh
              </label>
              <input
                id="tariff-rate"
                type="number"
                step="0.25"
                min="0.5"
                max="50"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="h-10 w-28 rounded-lg border border-[#D4DDD7] px-3 font-mono text-sm tabular-nums focus:border-[#15803D] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-lg border border-[#D4DDD7] bg-white px-4 text-xs font-semibold text-[#0E1A14] hover:bg-[#F2F5F3]"
              >
                Update Tariff
              </button>
              {electricityRatePerKwh !== DEFAULT_ELECTRICITY_RATE_INR_PER_KWH && (
                <button
                  type="button"
                  onClick={() => onUpdateElectricityRate(DEFAULT_ELECTRICITY_RATE_INR_PER_KWH)}
                  className="text-xs font-medium text-[#5C7065] hover:text-[#0E1A14]"
                >
                  Reset to {DEFAULT_ELECTRICITY_RATE_INR_PER_KWH}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
