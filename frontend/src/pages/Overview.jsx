import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  PlaySquare,
  FileCheck2,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Plus,
  GitCompare,
  ArrowRight
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { Skeleton, SkeletonTable } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import { PoliciesAPI, AuditAPI } from '../api';

export default function Overview() {
  const [loading, setLoading] = useState(true);
  const [policies, setPolicies] = useState([]);
  const [audits, setAudits] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [polList, auditList] = await Promise.all([
          PoliciesAPI.list(),
          AuditAPI.getHistory(),
        ]);
        setPolicies(polList || []);
        setAudits(auditList || []);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const evalAudits = audits.filter((a) => a.action === 'POLICY_EVALUATED');
  const eligibleCount = evalAudits.filter((a) => a.metadata?.decision === 'ELIGIBLE').length;
  const ineligibleCount = evalAudits.filter((a) => a.metadata?.decision === 'NOT_ELIGIBLE').length;
  const totalEvaluations = evalAudits.length;

  const chartData = [
    { name: 'Eligible', value: eligibleCount, color: '#10B981' },
    { name: 'Not Eligible', value: ineligibleCount, color: '#F43F5E' },
  ].filter(item => item.value > 0);

  // Default fallback chart data if 0 evaluations performed yet
  const displayChartData = chartData.length > 0 ? chartData : [
    { name: 'No Data Yet', value: 1, color: '#334155' }
  ];

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 via-slate-900/60 to-slate-900/40">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            Decision Infrastructure Dashboard
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Deterministic rule evaluation engine & transparent reasoning metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/evaluate">
            <Button variant="emerald" icon={PlaySquare}>
              Evaluate Case
            </Button>
          </Link>
          <Link to="/policies">
            <Button variant="secondary" icon={Plus}>
              Create Policy
            </Button>
          </Link>
          <Link to="/simulator">
            <Button variant="outline" icon={GitCompare}>
              Open Simulator
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Telemetry Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Policies</span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {loading ? <Skeleton className="h-8 w-16" /> : (
              <span className="text-2xl font-bold text-slate-100">{policies.length}</span>
            )}
            <span className="text-xs text-slate-400 block mt-1">Active policy definitions</span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Evaluations</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {loading ? <Skeleton className="h-8 w-16" /> : (
              <span className="text-2xl font-bold text-slate-100">{totalEvaluations}</span>
            )}
            <span className="text-xs text-slate-400 block mt-1">Evaluated candidate cases</span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Eligible Decisions</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {loading ? <Skeleton className="h-8 w-16" /> : (
              <span className="text-2xl font-bold text-emerald-400">{eligibleCount}</span>
            )}
            <span className="text-xs text-slate-400 block mt-1">
              {totalEvaluations > 0 ? `${Math.round((eligibleCount / totalEvaluations) * 100)}% approval rate` : 'No evaluations yet'}
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Not Eligible</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {loading ? <Skeleton className="h-8 w-16" /> : (
              <span className="text-2xl font-bold text-rose-400">{ineligibleCount}</span>
            )}
            <span className="text-xs text-slate-400 block mt-1">Failed policy criteria</span>
          </div>
        </Card>
      </div>

      {/* Main Visual Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Evaluations Table */}
        <Card
          className="lg:col-span-2"
          title="Recent Decision Evaluations"
          subtitle="Audit of recent candidate case evaluations"
          action={
            <Link to="/decisions" className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {loading ? (
            <SkeletonTable rows={4} cols={5} />
          ) : evalAudits.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No evaluations yet"
              description="Evaluate a case against a policy to start generating decision audit history."
              actionLabel="Evaluate First Case"
              onAction={() => window.location.href = '#/evaluate'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <th className="pb-3 px-2">Decision ID</th>
                    <th className="pb-3 px-2">Case ID</th>
                    <th className="pb-3 px-2">Policy ID</th>
                    <th className="pb-3 px-2">Result</th>
                    <th className="pb-3 px-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {evalAudits.slice(-5).reverse().map((audit) => (
                    <tr key={audit.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-2">
                        <Link to={`/decisions/${audit.decisionId}`} className="text-indigo-400 hover:underline">
                          {audit.decisionId || audit.id}
                        </Link>
                      </td>
                      <td className="py-3 px-2 text-slate-200">{audit.caseId || 'STU-1001'}</td>
                      <td className="py-3 px-2 text-slate-400">{audit.policyId}</td>
                      <td className="py-3 px-2">
                        <Badge status={audit.metadata?.decision || 'ELIGIBLE'} />
                      </td>
                      <td className="py-3 px-2 text-slate-400 font-sans">
                        {new Date(audit.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right Col: Decision Distribution Chart */}
        <Card title="Decision Outcomes Ratio" subtitle="Eligible vs Not Eligible distribution">
          <div className="h-64 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={displayChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {displayChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="rgba(15, 23, 42, 0.8)" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#111726', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-100">{totalEvaluations}</span>
              <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Cases</span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-slate-300">Eligible ({eligibleCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="text-slate-300">Not Eligible ({ineligibleCount})</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
