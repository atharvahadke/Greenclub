import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeviceEnergyProfile,
  calculateSwitchOffSavings,
  summarizeClub,
  validatePhoneConfig,
  validateSwitchOffInput,
} from './savingsCalculator';
import type { GreenClubDataset, PhoneConfig } from '../types/greenClub';

const phoneA: PhoneConfig = {
  phoneModel: 'Nothing Phone (2a)',
  batteryMah: 5000,
  chargerWatts: 45,
  fullChargeMinutes: 65,
  activeHoursPerCharge: 8,
};

const phoneB: PhoneConfig = {
  phoneModel: 'iPhone 15',
  batteryMah: 3349,
  chargerWatts: 20,
  fullChargeMinutes: 95,
  activeHoursPerCharge: 7.5,
};

test('calculateDeviceEnergyProfile differs meaningfully by phone, mAh, charger watt, and charge time', () => {
  const profileA = calculateDeviceEnergyProfile(phoneA, 5);
  const profileB = calculateDeviceEnergyProfile(phoneB, 5);

  assert.ok(profileA.energyPerFullChargeWh > profileB.energyPerFullChargeWh);
  assert.ok(profileA.costPerHourSavedInr !== profileB.costPerHourSavedInr);
  assert.equal(profileA.batteryWh, 19.25);
});

test('calculateSwitchOffSavings scales proportionally with electricity rate and hours', () => {
  const sAt5 = calculateSwitchOffSavings(8, phoneA, 5);
  const sAt10 = calculateSwitchOffSavings(8, phoneA, 10);

  assert.equal(sAt5.chargesAvoided, 1);
  assert.ok(Math.abs(sAt10.moneySavedInr - sAt5.energySavedKwh * 10) <= 0.01);
  assert.ok(sAt5.co2SavedGrams > 0);
});

test('summarizeClub aggregates hours, energy, and money across all students', () => {
  const dataset: GreenClubDataset = {
    clubName: 'Green Club',
    electricityRatePerKwh: 5,
    currencySymbol: '₹',
    lastUpdated: '2026-11-29T00:00:00.000Z',
    students: [
      {
        id: 's1',
        name: 'Aarav',
        gradeOrDept: 'CSE',
        role: 'Lead',
        weeklyGoalHours: 10,
        phoneConfig: phoneA,
      },
      {
        id: 's2',
        name: 'Diya',
        gradeOrDept: 'ECE',
        role: 'Member',
        weeklyGoalHours: 10,
        phoneConfig: phoneB,
      },
    ],
    logs: [
      { id: 'l1', studentId: 's1', date: '2026-11-29', durationHours: 4, note: 'Study', createdAt: '2026-11-29T10:00:00Z' },
      { id: 'l2', studentId: 's2', date: '2026-11-29', durationHours: 3, note: 'Walk', createdAt: '2026-11-29T11:00:00Z' },
    ],
  };

  const summary = summarizeClub(dataset);
  assert.equal(summary.totalStudents, 2);
  assert.equal(summary.totalHoursOff, 7);
  assert.equal(summary.totalGoalHours, 20);
  assert.equal(summary.combinedGoalProgressPct, 35);
  assert.ok(summary.totalChargesAvoided > 0);
  assert.equal(summary.totalSessions, 2);
  assert.ok(summary.totalMoneySavedInr > 0);
  assert.equal(summary.studentSummaries[0].student.id, 's1');
});

test('validators reject invalid inputs and accept valid inputs', () => {
  assert.equal(validatePhoneConfig(phoneA), null);
  assert.ok(validatePhoneConfig({ ...phoneA, phoneModel: '  ' }) !== null);
  assert.ok(validatePhoneConfig({ ...phoneA, batteryMah: 100 }) !== null);
  assert.equal(validateSwitchOffInput(2.5, '2026-11-29'), null);
  assert.ok(validateSwitchOffInput(0, '2026-11-29') !== null);
  assert.ok(validateSwitchOffInput(30, '2026-11-29') !== null);
});
