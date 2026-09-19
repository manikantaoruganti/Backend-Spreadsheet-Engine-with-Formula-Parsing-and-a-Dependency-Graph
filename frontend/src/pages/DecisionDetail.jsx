import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ArrowLeft,
  GitBranch,
  ShieldCheck,
  Clock,
  FileCheck2,
  HelpCircle
} from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorAlert from '../components/ui/ErrorAlert';
import { Skeleton } from '../components/ui/Skeleton';
import { DecisionsAPI } from '../api';

export default function DecisionDetail() {
  const { decisionId } = useParams();
  const [loading, setLoading] = useState(true);
  const [explanation, setExplanation] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchExplanation = async () => {
      setLoading(true);
      try {
        const data = await DecisionsAPI.getExplanation(decisionId);
        setExplanation(data);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    if (decisionId) fetchExplanation();
  }, [decisionId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !explanation) {
    return (
      <div className="space-y-4">
        <Link to="/decisions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Decisions History
        </Link>
        <ErrorAlert error={error || 'Decision explanation not found'} />
      </div>
    );
  }

  const isEligible = explanation.decision === 'ELIGIBLE';

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link to="/decisions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Decisions History
      </Link>

      {/* Header Banner */}
      <div
        className={`p-6 glass-panel rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isEligible ? 'border-emerald-500/30 glow-eligible' : 'border-rose-500/30 glow-ineligible'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span
              className={`text-2xl font-black tracking-tight flex items-center gap-2 ${
                isEligible ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isEligible ? (
                <>
                  <CheckCircle2 className="w-7 h-7" /> ELIGIBLE
                </>
              ) : (
                <>
                  <XCircle className="w-7 h-7" /> NOT ELIGIBLE
                </>
              )}
            </span>
            <span className="text-xs font-mono bg-slate-900 px-2.5 py-1 rounded border border-slate-700/80 text-slate-300">
              Decision ID: {explanation.decisionId}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
            <span>Case ID: <strong className="text-slate-200">{explanation.caseId}</strong></span>
            <span>Policy: <strong className="text-indigo-300">{explanation.policyName}</strong></span>
            <span>Version: <strong className="text-indigo-400">v{explanation.policyVersion}</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-4 border-l border-slate-800 pl-6 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[11px] uppercase">Passed Rules</span>
            <span className="text-xl font-bold text-emerald-400">{explanation.passedRules}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px] uppercase">Failed Rules</span>
            <span className="text-xl font-bold text-rose-400">{explanation.failedRules}</span>
          </div>
        </div>
      </div>

      {/* Primary Section: WHY WAS THIS DECISION MADE? */}
      <Card title="WHY WAS THIS DECISION MADE?" subtitle="Vertical decision evaluation tree & evidence breakdown">
        <div className="space-y-6 pt-2">
          {/* Decision Root Node */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
            <div className={`p-2 rounded-lg ${isEligible ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
              <GitBranch className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                FINAL POLICY DECISION: {explanation.decision}
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Evaluated against Policy '<span className="text-indigo-300">{explanation.policyName}</span>' (version v{explanation.policyVersion})
              </p>
            </div>
          </div>

          {/* Decision Tree Timeline */}
          <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
            {explanation.evidence?.map((ev, index) => {
              const passed = ev.passed;
              return (
                <div key={ev.ruleId || index} className="relative group">
                  {/* Tree node indicator icon */}
                  <div
                    className={`absolute -left-6 top-1.5 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-[#0B0F17] ${
                      passed ? 'border-emerald-500 text-emerald-400' : 'border-rose-500 text-rose-400'
                    }`}
                  >
                    {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  </div>

                  {/* Rule Card Detail */}
                  <div
                    className={`p-4 rounded-xl border transition-all ${
                      passed
                        ? 'bg-emerald-950/10 border-emerald-900/40 hover:border-emerald-700/60'
                        : 'bg-rose-950/20 border-rose-900/50 hover:border-rose-700/70 shadow-lg shadow-rose-950/20'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-100">{ev.ruleName}</span>
                          <span className="text-xs font-mono text-slate-500">({ev.ruleId})</span>
                        </div>
                        <p className={`text-xs font-mono font-medium mt-1 ${passed ? 'text-emerald-300' : 'text-rose-300'}`}>
                          {ev.reason}
                        </p>
                      </div>

                      <Badge status={passed ? 'PASSED' : 'FAILED'} />
                    </div>

                    {/* Detailed Rule Attributes Table */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                      <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold">Input Field</span>
                        <span className="text-slate-200 font-semibold">{ev.inputField || '-'}</span>
                      </div>

                      <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold">Actual Value</span>
                        <span className={`font-bold ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {String(ev.actualValue ?? ev.actual ?? '-')}
                        </span>
                      </div>

                      <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold">Operator</span>
                        <span className="text-indigo-400 font-bold">{ev.operator || '-'}</span>
                      </div>

                      <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[10px] uppercase font-sans font-semibold">Expected Value</span>
                        <span className="text-slate-200">{String(ev.expectedValue ?? ev.expected ?? '-')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
