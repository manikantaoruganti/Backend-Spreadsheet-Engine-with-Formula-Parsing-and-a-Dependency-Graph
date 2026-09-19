import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { PlaySquare, Plus, Activity, Search } from 'lucide-react';
import Button from '../ui/Button';

export default function Topbar({ collapsed }) {
  const location = useLocation();
  const navigate = useNavigate();

  const getPageMeta = (pathname) => {
    if (pathname === '/') return { title: 'Engine Overview', subtitle: 'Real-time policy performance & evaluation statistics' };
    if (pathname === '/policies') return { title: 'Policies Directory', subtitle: 'Manage organization policies & rule sets' };
    if (pathname.startsWith('/policies/') && pathname.endsWith('/builder')) return { title: 'Policy Builder', subtitle: 'Visual rule & expression creation' };
    if (pathname.startsWith('/policies/')) return { title: 'Policy Configuration', subtitle: 'View rules, dependencies & history' };
    if (pathname === '/evaluate') return { title: 'Case Evaluator', subtitle: 'Run deterministic eligibility evaluation against policy' };
    if (pathname.startsWith('/decisions/')) return { title: 'Decision Explanation', subtitle: 'Structured evidence & decision tree inspection' };
    if (pathname === '/decisions') return { title: 'Decisions History', subtitle: 'Audit log of evaluated candidate cases' };
    if (pathname === '/simulator') return { title: 'Policy Simulator', subtitle: 'Compare current vs proposed policy configurations' };
    if (pathname === '/audit') return { title: 'Audit Trail', subtitle: 'Historical system events & version modifications' };
    if (pathname === '/system') return { title: 'System Status', subtitle: 'API server connection & health telemetry' };
    return { title: 'RuleFlow Platform', subtitle: 'Explainable decision engine' };
  };

  const meta = getPageMeta(location.pathname);

  return (
    <header
      className={`fixed top-0 right-0 z-30 h-16 bg-[#0E131F]/90 backdrop-blur-md border-b border-slate-800/80 transition-all duration-300 flex items-center justify-between px-6 ${
        collapsed ? 'left-16' : 'left-64'
      }`}
    >
      <div>
        <h1 className="text-base font-semibold text-slate-100 tracking-tight">{meta.title}</h1>
        <p className="text-xs text-slate-400 hidden sm:block">{meta.subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        <Link to="/evaluate">
          <Button variant="emerald" size="sm" icon={PlaySquare}>
            Evaluate Case
          </Button>
        </Link>
        <Link to="/policies">
          <Button variant="secondary" size="sm" icon={Plus}>
            New Policy
          </Button>
        </Link>
      </div>
    </header>
  );
}
