export interface PhoneConfig {
  phoneModel: string;
  batteryMah: number;
  chargerWatts: number;
  fullChargeMinutes: number;
  activeHoursPerCharge: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  gradeOrDept: string;
  role: string;
  weeklyGoalHours: number;
  phoneConfig: PhoneConfig;
}

export interface SwitchOffLog {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  durationHours: number;
  note: string;
  createdAt: string; // ISO string
}

export interface GreenClubDataset {
  clubName: string;
  electricityRatePerKwh: number;
  currencySymbol: string;
  lastUpdated: string;
  students: StudentProfile[];
  logs: SwitchOffLog[];
}

export interface DeviceEnergyProfile {
  batteryWh: number;
  chargerCycleWh: number;
  energyPerFullChargeWh: number;
  energyPerHourSavedWh: number;
  costPerHourSavedInr: number;
}

export interface SavingsBreakdown {
  hours: number;
  chargesAvoided: number;
  energySavedWh: number;
  energySavedKwh: number;
  moneySavedInr: number;
  co2SavedGrams: number;
}

export interface StudentSummary {
  student: StudentProfile;
  deviceProfile: DeviceEnergyProfile;
  totalHoursOff: number;
  sessionCount: number;
  goalProgressPct: number;
  savings: SavingsBreakdown;
  studentLogs: SwitchOffLog[];
}

export interface ClubSummary {
  totalStudents: number;
  totalHoursOff: number;
  totalGoalHours: number;
  combinedGoalProgressPct: number;
  totalChargesAvoided: number;
  totalSessions: number;
  totalEnergySavedKwh: number;
  totalMoneySavedInr: number;
  totalCo2SavedKg: number;
  studentSummaries: StudentSummary[];
}
