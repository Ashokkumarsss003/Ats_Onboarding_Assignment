import React, { useState } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, ModuleTab } from './components/layout/Sidebar';
import { ATSKanbanModule } from './components/modules/ATSKanbanModule';
import { OnboardingModule } from './components/modules/OnboardingModule';

// Mock Data & Types
import { INITIAL_TENANTS, INITIAL_NOTIFICATIONS } from './data/mockData';
import { Tenant, UserRole } from './types';

export default function App() {
  // State management
  const [tenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [activeTenant, setActiveTenant] = useState<Tenant>(INITIAL_TENANTS[0]);
  const [activeRole, setActiveRole] = useState<UserRole>('SUPER_ADMIN');
  const [activeTab, setActiveTab] = useState<ModuleTab>('ats');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);

  // Candidates and onboarding tasks are loaded from the API by each module
  const [candidateSearch, setCandidateSearch] = useState('');
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const getModuleTitle = (tab: ModuleTab) => {
    switch (tab) {
      case 'ats': return 'ATS Candidate Pipeline Kanban';
      case 'onboarding': return 'Automated Onboarding & Offboarding';
      default: return 'HRMS Workspace';
    }
  };

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans antialiased`}>
      
      {/* Collapsible Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Dynamic Top Header */}
        <Header
          tenants={tenants}
          activeTenant={activeTenant}
          onSelectTenant={setActiveTenant}
          activeRole={activeRole}
          onSelectRole={setActiveRole}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          notifications={notifications}
          onMarkNotificationRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))}
          onClearNotifications={() => setNotifications([])}
          currentModuleTitle={getModuleTitle(activeTab)}
          searchQuery={candidateSearch}
          onSearchChange={(value) => {
            setCandidateSearch(value);
            setActiveTab('ats');
          }}
        />

        {/* Dynamic Content Container */}
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto custom-scrollbar space-y-6">
          {activeTab === 'ats' && (
            <ATSKanbanModule
              key={activeTenant.id}
              tenantId={activeTenant.id}
              searchQuery={candidateSearch}
              onSearchChange={setCandidateSearch}
            />
          )}

          {activeTab === 'onboarding' && (
            <OnboardingModule key={activeTenant.id} tenantId={activeTenant.id} />
          )}
        </main>
      </div>
    </div>
  );
}
