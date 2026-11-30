import { useCallback, useMemo, useState } from 'react';
import { AddStudentModal } from './components/AddStudentModal';
import { DashboardView } from './components/DashboardView';
import { DeviceConfigView } from './components/DeviceConfigView';
import { LogModal } from './components/LogModal';
import { BottomNav, type NavTab } from './components/BottomNav';
import { StudentsView } from './components/StudentsView';
import { TopBar } from './components/TopBar';
import { GITHUB_SYNC_CONFIG } from './config/githubConfig';
import { loadDataset, saveDatasetLocally } from './services/dataStore';
import { pushDatasetToGitHub } from './services/githubSync';
import type { GreenClubDataset, PhoneConfig, StudentProfile } from './types/greenClub';
import { summarizeClub } from './utils/savingsCalculator';

export default function App() {
  const [dataset, setDataset] = useState<GreenClubDataset>(() => loadDataset());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [lastIndividualStudentId, setLastIndividualStudentId] = useState<string>(
    () => loadDataset().students[0]?.id ?? '',
  );
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);

  const clubSummary = useMemo(() => summarizeClub(dataset), [dataset]);

  const activeStudentSummary = useMemo(() => {
    const targetId = selectedStudentId === 'all' ? lastIndividualStudentId : selectedStudentId;
    return (
      clubSummary.studentSummaries.find((s) => s.student.id === targetId) ??
      clubSummary.studentSummaries[0]
    );
  }, [clubSummary.studentSummaries, selectedStudentId, lastIndividualStudentId]);

  const handleSelectStudent = useCallback((studentId: string) => {
    setSelectedStudentId(studentId);
    if (studentId !== 'all') {
      setLastIndividualStudentId(studentId);
    }
  }, []);

  const commitDatasetChange = useCallback(
    (nextDataset: GreenClubDataset, commitMessage: string) => {
      const stamped: GreenClubDataset = {
        ...nextDataset,
        lastUpdated: new Date().toISOString(),
      };
      setDataset(stamped);
      saveDatasetLocally(stamped);

      // Automatically commits updated JSON to GitHub when token & repo are configured in src/config/githubConfig.ts
      void pushDatasetToGitHub(stamped, commitMessage, GITHUB_SYNC_CONFIG);
    },
    [],
  );

  const handleAddLog = useCallback(
    (input: { studentId: string; durationHours: number; date: string; note: string }) => {
      const studentName =
        dataset.students.find((s) => s.id === input.studentId)?.name ?? 'student';
      const nextLog = {
        id: `log-${Date.now()}`,
        studentId: input.studentId,
        date: input.date,
        durationHours: Math.round(input.durationHours * 100) / 100,
        note: input.note,
        createdAt: new Date().toISOString(),
      };
      commitDatasetChange(
        {
          ...dataset,
          logs: [nextLog, ...dataset.logs],
        },
        `chore(data): log ${nextLog.durationHours}h switch-off for ${studentName}`,
      );
    },
    [dataset, commitDatasetChange],
  );

  const handleDeleteLog = useCallback(
    (logId: string) => {
      commitDatasetChange(
        {
          ...dataset,
          logs: dataset.logs.filter((l) => l.id !== logId),
        },
        `chore(data): remove switch-off log ${logId}`,
      );
    },
    [dataset, commitDatasetChange],
  );

  const handleSavePhoneConfig = useCallback(
    (studentId: string, phoneConfig: PhoneConfig, weeklyGoalHours: number) => {
      const target = dataset.students.find((s) => s.id === studentId);
      commitDatasetChange(
        {
          ...dataset,
          students: dataset.students.map((s) =>
            s.id === studentId ? { ...s, phoneConfig, weeklyGoalHours } : s,
          ),
        },
        `chore(data): update ${target?.name ?? studentId} phone config (${phoneConfig.phoneModel})`,
      );
    },
    [dataset, commitDatasetChange],
  );

  const handleAddStudent = useCallback(
    (student: StudentProfile) => {
      handleSelectStudent(student.id);
      commitDatasetChange(
        {
          ...dataset,
          students: [...dataset.students, student],
        },
        `chore(data): add student ${student.name}`,
      );
    },
    [dataset, commitDatasetChange, handleSelectStudent],
  );

  const handleUpdateElectricityRate = useCallback(
    (nextRate: number) => {
      commitDatasetChange(
        {
          ...dataset,
          electricityRatePerKwh: nextRate,
        },
        `chore(data): set electricity rate to ${nextRate} INR/kWh`,
      );
    },
    [dataset, commitDatasetChange],
  );

  const topBarSelectedId =
    activeTab === 'devices'
      ? (activeStudentSummary?.student.id ?? lastIndividualStudentId)
      : selectedStudentId;

  const hasStudents = dataset.students.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8F7] text-[#0E1A14]">
      <TopBar
        activeTab={activeTab}
        students={dataset.students}
        selectedStudentId={topBarSelectedId}
        allowAllOption={activeTab !== 'devices'}
        onSelectStudent={handleSelectStudent}
        onOpenLogModal={() => setLogModalOpen(true)}
        onOpenAddStudentModal={() => setAddStudentOpen(true)}
      />

      <main className="flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pb-28 lg:px-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              clubSummary={clubSummary}
              selectedStudentId={selectedStudentId}
              activeStudentSummary={activeStudentSummary}
              electricityRatePerKwh={dataset.electricityRatePerKwh}
              currencySymbol={dataset.currencySymbol}
              onSelectStudent={handleSelectStudent}
              onOpenStudentDetail={(studentId) => {
                handleSelectStudent(studentId);
                setActiveTab('students');
              }}
              onOpenAllLogs={() => {
                setSelectedStudentId('all');
                setActiveTab('students');
              }}
              onOpenDeviceConfig={(studentId) => {
                handleSelectStudent(studentId);
                setActiveTab('devices');
              }}
              onOpenAddStudentModal={() => setAddStudentOpen(true)}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'students' && (
            <StudentsView
              clubSummary={clubSummary}
              selectedStudentId={selectedStudentId}
              activeStudentSummary={activeStudentSummary}
              electricityRatePerKwh={dataset.electricityRatePerKwh}
              currencySymbol={dataset.currencySymbol}
              onSelectStudent={handleSelectStudent}
              onDeleteLog={handleDeleteLog}
              onOpenLogModal={() => setLogModalOpen(true)}
              onOpenAddStudentModal={() => setAddStudentOpen(true)}
              onOpenDeviceConfig={(studentId) => {
                handleSelectStudent(studentId);
                setActiveTab('devices');
              }}
            />
          )}

          {activeTab === 'devices' && (
            <DeviceConfigView
              students={dataset.students}
              activeStudentId={activeStudentSummary?.student.id ?? lastIndividualStudentId}
              electricityRatePerKwh={dataset.electricityRatePerKwh}
              currencySymbol={dataset.currencySymbol}
              onSelectStudent={handleSelectStudent}
              onSavePhoneConfig={handleSavePhoneConfig}
              onUpdateElectricityRate={handleUpdateElectricityRate}
              onOpenAddStudentModal={() => setAddStudentOpen(true)}
            />
          )}
        </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasStudents={hasStudents}
        onQuickAction={() => {
          if (hasStudents) {
            setLogModalOpen(true);
          } else {
            setAddStudentOpen(true);
          }
        }}
      />

      <LogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        students={dataset.students}
        initialStudentId={activeStudentSummary?.student.id ?? lastIndividualStudentId}
        electricityRatePerKwh={dataset.electricityRatePerKwh}
        currencySymbol={dataset.currencySymbol}
        onSubmitLog={handleAddLog}
        onOpenAddStudentModal={() => setAddStudentOpen(true)}
      />

      <AddStudentModal
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        onAddStudent={handleAddStudent}
      />
    </div>
  );
}
