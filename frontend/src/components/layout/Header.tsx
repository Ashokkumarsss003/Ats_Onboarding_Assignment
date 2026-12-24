import React, { useState } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  Bell, 
  Search, 
  Sun, 
  Moon, 
  ChevronDown, 
  UserCircle, 
  CheckCircle2, 
  Lock,
  X,
  Sparkles,
  Zap,
  Globe
} from 'lucide-react';
import { Tenant, UserRole, NotificationItem } from '../../types';

interface HeaderProps {
  tenants: Tenant[];
  activeTenant: Tenant;
  onSelectTenant: (tenant: Tenant) => void;
  activeRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onClearNotifications: () => void;
  currentModuleTitle: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

const ROLES_LIST: { role: UserRole; label: string; badgeColor: string }[] = [
  { role: 'SUPER_ADMIN', label: 'Super Admin', badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300' },
  { role: 'HR_MANAGER', label: 'HR Manager', badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300' },
  { role: 'FINANCE_ADMIN', label: 'Finance Admin', badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' },
  { role: 'DEPT_MANAGER', label: 'Department Lead', badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' },
  { role: 'EMPLOYEE', label: 'Employee (ESS)', badgeColor: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300' },
  { role: 'RECRUITER', label: 'ATS Recruiter', badgeColor: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300' }
];

export const Header: React.FC<HeaderProps> = ({
  tenants,
  activeTenant,
  onSelectTenant,
  activeRole,
  onSelectRole,
  darkMode,
  onToggleDarkMode,
  notifications,
  onMarkNotificationRead,
  onClearNotifications,
  currentModuleTitle,
  searchQuery,
  onSearchChange
}) => {
  const [showTenantDropdown, setShowTenantDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const currentRoleInfo = ROLES_LIST.find(r => r.role === activeRole) || ROLES_LIST[1];

  return (
    <header id="main-header" className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between transition-colors">
      
      {/* Left: Module Breadcrumb & Tenant Switcher */}
      <div className="flex items-center gap-4">
        {/* Tenant Switcher */}
        <div className="relative">
          <button
            id="tenant-switcher-btn"
            onClick={() => {
              setShowTenantDropdown(!showTenantDropdown);
              setShowRoleDropdown(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="max-w-[140px] sm:max-w-[180px] truncate">{activeTenant.name}</span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-mono">
              {activeTenant.code}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {showTenantDropdown && (
            <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 mb-1">
                Select Tenant Organization
              </div>
              {tenants.map(t => (
                <button
                  key={t.id}
                  onClick={() => {
                    onSelectTenant(t);
                    setShowTenantDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-blue-50 dark:hover:bg-slate-800/80 transition-colors ${
                    t.id === activeTenant.id ? 'bg-blue-50/80 dark:bg-slate-800 font-medium text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-slate-400" />
                    <div>
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{t.domain} • {t.currency}</div>
                    </div>
                  </div>
                  {t.id === activeTenant.id && <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Breadcrumb Separator */}
        <span className="hidden sm:inline-block text-slate-300 dark:text-slate-700">/</span>

        {/* Current View Title */}
        <div className="hidden sm:flex items-center gap-2">
          <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">{currentModuleTitle}</h1>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="hidden md:flex items-center relative max-w-xs w-full">
        <Search className="w-4 h-4 absolute left-3 text-slate-400" />
        <input
          id="global-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search candidates..."
          className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
        />
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Security Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>RLS & AES-256 Enforced</span>
        </div>

        {/* RBAC Role Selector Dropdown */}
        <div className="relative">
          <button
            id="role-switcher-btn"
            onClick={() => {
              setShowRoleDropdown(!showRoleDropdown);
              setShowTenantDropdown(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${currentRoleInfo.badgeColor} border border-transparent hover:border-slate-300 transition-all`}
          >
            <Lock className="w-3 h-3" />
            <span className="hidden sm:inline">{currentRoleInfo.label}</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showRoleDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50">
              <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 mb-1">
                Simulate User Role (RBAC)
              </div>
              {ROLES_LIST.map(r => (
                <button
                  key={r.role}
                  onClick={() => {
                    onSelectRole(r.role);
                    setShowRoleDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
                    r.role === activeRole ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{r.label}</span>
                  {r.role === activeRole && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dark/Light Theme Toggle */}
        <button
          id="theme-toggle-btn"
          onClick={onToggleDarkMode}
          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Toggle Dark/Light Mode"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Drawer Toggle */}
        <div className="relative">
          <button
            id="notifications-btn"
            onClick={() => setShowNotifDrawer(!showNotifDrawer)}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {/* Notifications Popover */}
          {showNotifDrawer && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-3 z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between px-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">Audit & System Alerts</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <button
                  onClick={onClearNotifications}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Clear All
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto px-2 py-1 space-y-1">
                {notifications.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400">No active alerts or audit notifications.</div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => onMarkNotificationRead(n.id)}
                      className={`p-3 rounded-xl cursor-pointer text-xs transition-colors ${
                        n.read ? 'bg-transparent opacity-75' : 'bg-blue-50/60 dark:bg-blue-950/30 font-medium'
                      } hover:bg-slate-100 dark:hover:bg-slate-800/80`}
                    >
                      <div className="flex items-center justify-between text-slate-900 dark:text-slate-100 font-semibold mb-1">
                        <span className="flex items-center gap-1.5">
                          {n.type === 'PERFORMANCE' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              PMS
                            </span>
                          )}
                          <span>{n.title}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop"
            alt="Elena Rostova"
            className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/30"
          />
          <div className="hidden xl:block text-left">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-none">Elena Rostova</div>
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">CTO • Super Admin</div>
          </div>
        </div>

      </div>
    </header>
  );
};
