import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  PlaySquare,
  FileCheck2,
  GitCompare,
  History,
  Server,
  ChevronLeft,
  ChevronRight,
  Sparkles
} from 'lucide-react';

export default function Sidebar({ collapsed, setCollapsed }) {
  const navItems = [
    { label: 'Overview', path: '/', icon: LayoutDashboard },
    { label: 'Policies', path: '/policies', icon: ShieldCheck },
    { label: 'Evaluate', path: '/evaluate', icon: PlaySquare, highlight: true },
    { label: 'Decisions', path: '/decisions', icon: FileCheck2 },
    { label: 'Simulator', path: '/simulator', icon: GitCompare },
    { label: 'Audit', path: '/audit', icon: History },
    { label: 'System', path: '/system', icon: Server },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 bottom-0 z-40 bg-[#0E131F] border-r border-slate-800/80 transition-all duration-300 flex flex-col ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand header */}
      <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-base font-bold text-slate-100 tracking-tight flex items-center gap-1.5">
                RULEFLOW
                <span className="text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30">
                  ENGINE
                </span>
              </span>
              <span className="text-[11px] text-slate-400 truncate">Policy & Decision Infrastructure</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors hidden md:block"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation menu */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              } ${collapsed ? 'justify-center px-0' : ''}`
            }

            title={collapsed ? item.label : undefined}
          >
            <item.icon className={`w-4 h-4 flex-shrink-0 ${item.highlight ? 'text-indigo-400' : ''}`} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Demo callout banner */}
      {!collapsed && (
        <div className="p-3 m-3 rounded-lg bg-slate-900/80 border border-slate-800 text-xs space-y-2">
          <div className="flex items-center gap-1.5 text-indigo-400 font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Deterministic Engine</span>
          </div>
          <p className="text-slate-400 text-[11px] leading-relaxed">
            100% Explainable eligibility logic. Zero LLM hallucination in evaluation.
          </p>
        </div>
      )}
    </aside>
  );
}
