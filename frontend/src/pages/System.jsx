import React, { useState, useEffect } from 'react';
import { Server, Activity, ShieldCheck, Cpu, HardDrive, CheckCircle2 } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { SystemAPI } from '../api';

export default function System() {
  const [healthData, setHealthData] = useState(null);
  const [ping, setPing] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = async () => {
    const start = Date.now();
    try {
      const res = await SystemAPI.health();
      setPing(Date.now() - start);
      setHealthData(res);
    } catch (err) {
      setHealthData({ status: 'unhealthy' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <Server className="w-5 h-5 text-indigo-400" /> System Connection & Telemetry
        </h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Backend API server status, latency telemetry, and platform configuration details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Backend API Health">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-xs font-semibold text-slate-400">Connection State</span>
              <Badge status={healthData?.status === 'healthy' ? 'HEALTHY' : 'FAILED'} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-xs font-semibold text-slate-400">HTTP Ping Latency</span>
              <span className="text-xs font-mono font-bold text-emerald-400">{ping !== null ? `${ping} ms` : '-'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-xs font-semibold text-slate-400">Engine API Framework</span>
              <span className="text-xs font-mono text-indigo-300">FastAPI / Uvicorn</span>
            </div>
          </div>
        </Card>

        <Card title="RuleFlow Infrastructure">
          <div className="space-y-4 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase">Engine Evaluation Mode</span>
              <span className="text-emerald-400 font-bold">100% Deterministic (No LLM in decision path)</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase">Graph Algorithm</span>
              <span className="text-indigo-300 font-bold">DFS Cycle Detection & Kahn's Topological Sort</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase">Formula Parser</span>
              <span className="text-slate-200">RPN Shunting-yard Expression Tokenizer</span>
            </div>
          </div>
        </Card>

        <Card title="Platform Version Specs">
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center font-mono">
              <span className="text-slate-400">Frontend UI</span>
              <span className="text-slate-200 font-bold">RuleFlow React SPA v2.0</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center font-mono">
              <span className="text-slate-400">Decision Engine API</span>
              <span className="text-indigo-400 font-bold">RuleFlow Core v2.0.0</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center font-mono">
              <span className="text-slate-400">Python Runtime</span>
              <span className="text-slate-300">Python 3.10+ / Pydantic v2</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
