import React, { useState, useEffect } from 'react';
import { SystemAPI } from '../../api';

export default function StatusFooter({ collapsed }) {
  const [healthy, setHealthy] = useState(true);
  const [latency, setLatency] = useState(null);

  useEffect(() => {
    const checkHealth = async () => {
      const start = Date.now();
      try {
        await SystemAPI.health();
        setLatency(Date.now() - start);
        setHealthy(true);
      } catch (err) {
        setHealthy(false);
        setLatency(null);
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`fixed bottom-0 right-0 z-30 h-8 bg-[#0B0F17]/95 border-t border-slate-800/80 px-4 text-[11px] font-mono flex items-center justify-between transition-all duration-300 ${
        collapsed ? 'left-16' : 'left-64'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${healthy ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
          <span className="text-slate-300 font-semibold">
            {healthy ? 'BACKEND CONNECTED' : 'BACKEND DISCONNECTED'}
          </span>
        </div>
        {healthy && latency !== null && (
          <span className="text-slate-400">
            ping: <span className="text-emerald-400">{latency}ms</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-slate-400">
        <span>Engine API: <span className="text-slate-300">FastAPI / Python</span></span>
        <span>Version: <span className="text-indigo-400">v2.0.0</span></span>
      </div>
    </div>
  );
}
