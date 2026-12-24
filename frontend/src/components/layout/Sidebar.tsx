import React from 'react';
import { 
  Briefcase, 
  UserCheck, 
  ChevronLeft,
  ChevronRight,
  Layers
} from 'lucide-react';

export type ModuleTab = 'ats' | 'onboarding';

interface SidebarProps {
  activeTab: ModuleTab;
  onSelectTab: (tab: ModuleTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavGroup {
  title: string;
  items: { id: ModuleTab; label: string; icon: React.FC<{ className?: string }>; badge?: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'TALENT ACQUISITION',
    items: [
      { id: 'ats', label: 'ATS Kanban Pipeline', icon: Briefcase, badge: 'AI Score' },
      { id: 'onboarding', label: 'Onboarding & Assets', icon: UserCheck }
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse
}) => {
  return (
    <aside
      id="main-sidebar"
      className={`relative z-20 flex flex-col bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80">
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-black shadow-md shadow-blue-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-black tracking-tight text-white leading-none">NEXUS HRMS</div>
              <div className="text-[10px] text-blue-400 font-mono mt-0.5">Enterprise v2.5</div>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 mx-auto rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-black">
            <Layers className="w-5 h-5" />
          </div>
        )}

        <button
          id="toggle-sidebar-btn"
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav Scroll Area */}
      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-6 custom-scrollbar">
        {NAV_GROUPS.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!collapsed && (
              <div className="px-3 text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-1">
                {group.title}
              </div>
            )}
            {group.items.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => onSelectTab(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/20'
                      : 'hover:bg-slate-800/80 text-slate-400 hover:text-slate-100'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                  {!collapsed && item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold uppercase ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-800 text-blue-400 border border-blue-500/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
};
