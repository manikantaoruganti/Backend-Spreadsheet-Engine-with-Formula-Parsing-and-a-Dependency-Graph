import React from 'react';
import { AlertOctagon, ArrowRight, ShieldAlert } from 'lucide-react';

export default function ErrorAlert({ error, className = '' }) {
  if (!error) return null;

  const errorObj = typeof error === 'string' ? { message: error } : error;
  const errorCode = errorObj.error || errorObj.error_code || 'ERROR';
  const message = errorObj.message || 'An unexpected error occurred.';
  const cycle = errorObj.cycle || (errorObj.details && errorObj.details.cycle);

  return (
    <div className={`p-4 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-200 animate-fade-in ${className}`}>
      <div className="flex items-start gap-3">
        <AlertOctagon className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold tracking-wider text-rose-400 uppercase bg-rose-900/50 px-2 py-0.5 rounded">
              {errorCode}
            </span>
          </div>
          <p className="text-sm text-rose-200 leading-relaxed font-medium">{message}</p>

          {/* Render circular dependency cycle visualization if present */}
          {errorCode === 'CIRCULAR_RULE_DEPENDENCY' && cycle && Array.isArray(cycle) && (
            <div className="mt-3 p-3 rounded-lg bg-rose-900/30 border border-rose-800/40">
              <span className="text-xs font-semibold text-rose-300 block mb-2">Detected Dependency Cycle:</span>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-rose-200">
                {cycle.map((node, i) => (
                  <React.Fragment key={i}>
                    <span className="px-2 py-1 rounded bg-rose-950/80 border border-rose-700/60 font-semibold">
                      {node}
                    </span>
                    {i < cycle.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
