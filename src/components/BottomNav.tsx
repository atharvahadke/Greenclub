import { LayoutDashboard, Plus, Smartphone, Users } from 'lucide-react';

export type NavTab = 'dashboard' | 'students' | 'devices';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hasStudents: boolean;
  onQuickAction: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  shortLabel: string;
  fullLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', shortLabel: 'Overview', fullLabel: 'Club Overview', icon: LayoutDashboard },
  { id: 'students', shortLabel: 'Logs', fullLabel: 'Student Logs', icon: Users },
  { id: 'devices', shortLabel: 'Config', fullLabel: 'Phone Config', icon: Smartphone },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  hasStudents,
  onQuickAction,
}: BottomNavProps) {
  const quickActionLabel = hasStudents ? 'Quick Log Switch-Off' : 'Quick Add Student';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-5 z-40 flex justify-center px-4">
      <nav
        aria-label="Main navigation"
        className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 rounded-full border border-white/10 bg-[#0E1A14]/95 p-1.5 shadow-[0_14px_36px_rgba(14,26,20,0.28)] backdrop-blur-md"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-label={item.fullLabel}
              aria-current={isActive ? 'page' : undefined}
              title={item.fullLabel}
              className={`flex h-11 items-center justify-center rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80] ${
                isActive
                  ? 'gap-2 bg-white px-4 text-xs sm:text-sm font-semibold text-[#0E1A14] shadow-xs'
                  : 'w-11 text-[#9CB3A6] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px] shrink-0" aria-hidden="true" />
              {isActive && <span>{item.shortLabel}</span>}
            </button>
          );
        })}

        <span className="mx-0.5 h-6 w-px bg-white/15 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onQuickAction}
          aria-label={quickActionLabel}
          title={quickActionLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#4ADE80] bg-[#16A34A]/15 text-[#4ADE80] transition-colors duration-200 hover:border-[#16A34A] hover:bg-[#16A34A] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
