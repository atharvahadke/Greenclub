import { Leaf, Plus, UserPlus } from 'lucide-react';
import type { NavTab } from './BottomNav';
import type { StudentProfile } from '../types/greenClub';

interface TopBarProps {
  activeTab: NavTab;
  students: StudentProfile[];
  selectedStudentId: string;
  allowAllOption: boolean;
  onSelectStudent: (studentId: string) => void;
  onOpenLogModal: () => void;
  onOpenAddStudentModal: () => void;
}

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Club Overview',
  students: 'Student Logs',
  devices: 'Phone Config',
};

export function TopBar({
  activeTab,
  students,
  selectedStudentId,
  allowAllOption,
  onSelectStudent,
  onOpenLogModal,
  onOpenAddStudentModal,
}: TopBarProps) {
  const hasStudents = students.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-4 border-b border-[#E2E8E4] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-[#16A34A] text-white">
          <Leaf className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </div>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="font-display font-semibold text-[#0E1A14] hidden sm:inline whitespace-nowrap">
            Green Club
          </span>
          <span className="text-[#9AAEA3] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#0E1A14] truncate">
            {TAB_TITLES[activeTab]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {hasStudents && (
          <>
            <label htmlFor="topbar-student-select" className="sr-only">
              Active student
            </label>
            <select
              id="topbar-student-select"
              value={selectedStudentId}
              onChange={(e) => onSelectStudent(e.target.value)}
              className="h-10 max-w-[128px] sm:max-w-[210px] rounded-lg border border-[#D4DDD7] bg-white px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[#0E1A14] focus:border-[#16A34A] focus:outline-none"
            >
              {allowAllOption && <option value="all">All Students</option>}
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>
          </>
        )}

        {hasStudents ? (
          <button
            type="button"
            onClick={onOpenLogModal}
            aria-label="Log Switch-Off"
            className="inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-lg bg-[#15803D] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Log</span>
            <span className="hidden sm:inline">Log Switch-Off</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddStudentModal}
            aria-label="Add Student"
            className="inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-lg bg-[#15803D] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Add Student</span>
          </button>
        )}
      </div>
    </header>
  );
}
