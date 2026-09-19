import React from 'react';

export default function Card({ title, subtitle, action, children, className = '', headerClassName = '' }) {
  return (
    <div className={`glass-panel rounded-xl overflow-hidden ${className}`}>
      {(title || action) && (
        <div className={`px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-4 ${headerClassName}`}>
          <div>
            {title && <h3 className="text-sm font-semibold text-slate-100 tracking-tight">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}
