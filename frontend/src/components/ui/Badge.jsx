import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, ShieldCheck, Activity } from 'lucide-react';

export default function Badge({ status, variant, children, icon = true, className = '' }) {
  const text = children || status;
  const normalized = String(status || variant || text).toUpperCase();

  let styles = 'bg-slate-800/80 text-slate-300 border-slate-700/60';
  let IconComponent = null;

  if (['ELIGIBLE', 'PASSED', 'ACTIVE', 'HEALTHY', 'SUCCESS'].includes(normalized)) {
    styles = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    IconComponent = CheckCircle2;
  } else if (['NOT_ELIGIBLE', 'FAILED', 'INACTIVE', 'REJECTED', 'ERROR'].includes(normalized)) {
    styles = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    IconComponent = XCircle;
  } else if (['WARNING', 'CYCLE', 'CIRCULAR', 'FLAGGED'].includes(normalized)) {
    styles = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    IconComponent = AlertTriangle;
  } else if (['INFO', 'DRAFT', 'SIMULATION'].includes(normalized)) {
    styles = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
    IconComponent = Activity;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border backdrop-blur-sm transition-all ${styles} ${className}`}>
      {icon && IconComponent && <IconComponent className="w-3.5 h-3.5 flex-shrink-0" />}
      <span>{text}</span>
    </span>
  );
}
