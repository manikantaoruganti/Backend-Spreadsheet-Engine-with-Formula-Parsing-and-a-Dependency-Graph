import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import StatusFooter from './StatusFooter';

export default function Shell({ children }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <Topbar collapsed={collapsed} />

      <main
        className={`flex-1 pt-20 pb-12 px-6 transition-all duration-300 ${
          collapsed ? 'ml-16' : 'ml-64'
        }`}
      >
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
          {children}
        </div>
      </main>

      <StatusFooter collapsed={collapsed} />
    </div>
  );
}
