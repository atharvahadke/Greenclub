import {
  CC_CV_CYCLE_FACTOR,
  CHARGING_EFFICIENCY,
  CO2_GRAMS_PER_KWH,
  NOMINAL_BATTERY_VOLTAGE,
} from '../config/appConfig';
import type {
  ClubSummary,
  DeviceEnergyProfile,
  GreenClubDataset,
  PhoneConfig,
  SavingsBreakdown,
  StudentProfile,
  StudentSummary,
  SwitchOffLog,
} from '../types/greenClub';

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateDeviceEnergyProfile(
  config: PhoneConfig,
  electricityRatePerKwh: number,
): DeviceEnergyProfile {
  const safeMah = Math.max(500, config.batteryMah);
  const safeWatts = Math.max(5, config.chargerWatts);
  const safeMinutes = Math.max(10, config.fullChargeMinutes);
  const safeActiveHours = Math.max(1, config.activeHoursPerCharge);
  const safeRate = Math.max(0, electricityRatePerKwh);

  const batteryWh = (safeMah * NOMINAL_BATTERY_VOLTAGE) / 1000;
  const chargeHours = safeMinutes / 60;
  const chargerCycleWh = safeWatts * chargeHours * CC_CV_CYCLE_FACTOR;
  const minWallWh = batteryWh / CHARGING_EFFICIENCY;

  const energyPerFullChargeWh = Math.max(minWallWh, chargerCycleWh);
  const energyPerHourSavedWh = energyPerFullChargeWh / safeActiveHours;
  const costPerHourSavedInr = (energyPerHourSavedWh / 1000) * safeRate;

  return {
    batteryWh: roundTo(batteryWh, 2),
    chargerCycleWh: roundTo(chargerCycleWh, 2),
    energyPerFullChargeWh: roundTo(energyPerFullChargeWh, 2),
    energyPerHourSavedWh: roundTo(energyPerHourSavedWh, 2),
    costPerHourSavedInr: roundTo(costPerHourSavedInr, 4),
  };
}

export function calculateSwitchOffSavings(
  switchedOffHours: number,
  config: PhoneConfig,
  electricityRatePerKwh: number,
): SavingsBreakdown {
  const safeHours = Math.max(0, switchedOffHours);
  const safeActiveHours = Math.max(1, config.activeHoursPerCharge);
  const profile = calculateDeviceEnergyProfile(config, electricityRatePerKwh);

  const chargesAvoided = safeHours / safeActiveHours;
  const energySavedWh = chargesAvoided * profile.energyPerFullChargeWh;
  const energySavedKwh = energySavedWh / 1000;
  const moneySavedInr = energySavedKwh * Math.max(0, electricityRatePerKwh);
  const co2SavedGrams = energySavedKwh * CO2_GRAMS_PER_KWH;

  return {
    hours: roundTo(safeHours, 2),
    chargesAvoided: roundTo(chargesAvoided, 2),
    energySavedWh: roundTo(energySavedWh, 2),
    energySavedKwh: roundTo(energySavedKwh, 4),
    moneySavedInr: roundTo(moneySavedInr, 2),
    co2SavedGrams: roundTo(co2SavedGrams, 1),
  };
}

export function summarizeStudent(
  student: StudentProfile,
  logs: SwitchOffLog[],
  electricityRatePerKwh: number,
): StudentSummary {
  const studentLogs = logs
    .filter((log) => log.studentId === student.id)
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

  const totalHoursOff = studentLogs.reduce((sum, item) => sum + item.durationHours, 0);
  const deviceProfile = calculateDeviceEnergyProfile(student.phoneConfig, electricityRatePerKwh);
  const savings = calculateSwitchOffSavings(
    totalHoursOff,
    student.phoneConfig,
    electricityRatePerKwh,
  );
  const goal = Math.max(1, student.weeklyGoalHours);
  const goalProgressPct = Math.min(100, roundTo((totalHoursOff / goal) * 100, 1));

  return {
    student,
    deviceProfile,
    totalHoursOff: roundTo(totalHoursOff, 2),
    sessionCount: studentLogs.length,
    goalProgressPct,
    savings,
    studentLogs,
  };
}

export function summarizeClub(dataset: GreenClubDataset): ClubSummary {
  const studentSummaries = dataset.students
    .map((student) => summarizeStudent(student, dataset.logs, dataset.electricityRatePerKwh))
    .sort((a, b) => b.totalHoursOff - a.totalHoursOff);

  const totalHoursOff = studentSummaries.reduce((sum, s) => sum + s.totalHoursOff, 0);
  const totalGoalHours = studentSummaries.reduce((sum, s) => sum + s.student.weeklyGoalHours, 0);
  const combinedGoalProgressPct = Math.min(
    100,
    roundTo((totalHoursOff / Math.max(1, totalGoalHours)) * 100, 1),
  );
  const totalChargesAvoided = studentSummaries.reduce(
    (sum, s) => sum + s.savings.chargesAvoided,
    0,
  );
  const totalSessions = studentSummaries.reduce((sum, s) => sum + s.sessionCount, 0);
  const totalEnergySavedKwh = studentSummaries.reduce(
    (sum, s) => sum + s.savings.energySavedKwh,
    0,
  );
  const totalMoneySavedInr = studentSummaries.reduce(
    (sum, s) => sum + s.savings.moneySavedInr,
    0,
  );
  const totalCo2SavedGrams = studentSummaries.reduce(
    (sum, s) => sum + s.savings.co2SavedGrams,
    0,
  );

  return {
    totalStudents: dataset.students.length,
    totalHoursOff: roundTo(totalHoursOff, 2),
    totalGoalHours: roundTo(totalGoalHours, 1),
    combinedGoalProgressPct,
    totalChargesAvoided: roundTo(totalChargesAvoided, 2),
    totalSessions,
    totalEnergySavedKwh: roundTo(totalEnergySavedKwh, 3),
    totalMoneySavedInr: roundTo(totalMoneySavedInr, 2),
    totalCo2SavedKg: roundTo(totalCo2SavedGrams / 1000, 3),
    studentSummaries,
  };
}

export function validatePhoneConfig(config: PhoneConfig): string | null {
  if (!config.phoneModel.trim()) {
    return 'Phone model name is required.';
  }
  if (!Number.isFinite(config.batteryMah) || config.batteryMah < 1000 || config.batteryMah > 15000) {
    return 'Battery capacity must be between 1000 and 15000 mAh.';
  }
  if (!Number.isFinite(config.chargerWatts) || config.chargerWatts < 5 || config.chargerWatts > 240) {
    return 'Charger wattage must be between 5W and 240W.';
  }
  if (
    !Number.isFinite(config.fullChargeMinutes) ||
    config.fullChargeMinutes < 10 ||
    config.fullChargeMinutes > 480
  ) {
    return 'Full charge time must be between 10 and 480 minutes.';
  }
  if (
    !Number.isFinite(config.activeHoursPerCharge) ||
    config.activeHoursPerCharge < 2 ||
    config.activeHoursPerCharge > 24
  ) {
    return 'Average active hours per full charge must be between 2 and 24 hours.';
  }
  return null;
}

export function validateSwitchOffInput(durationHours: number, date: string): string | null {
  if (!Number.isFinite(durationHours) || durationHours <= 0 || durationHours > 24) {
    return 'Switch-off duration must be between 0.1 and 24 hours per session.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Please select a valid date.';
  }
  return null;
}
