import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  PlaySquare,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  HelpCircle,
  FileCheck2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorAlert from '../components/ui/ErrorAlert';
import { Skeleton } from '../components/ui/Skeleton';
import { PoliciesAPI, EvaluationsAPI } from '../api';

export default function EvaluateCase() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [policies, setPolicies] = useState([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState(searchParams.get('policyId') || '');
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [loadingPolicies, setLoadingPolicies] = useState(true);

  // Form input data
  const [caseId, setCaseId] = useState('STU-1001');
  const [caseData, setCaseData] = useState({
    age: 20,
    annualIncome: 180000,
    cgpa: 8.1,
    attendance: 86,
    backlogs: 0
  });

  const [evaluating, setEvaluating] = useState(false);
  const [decision, setDecision] = useState(null);
  const [error, setError] = useState(null);
  const [expandedRule, setExpandedRule] = useState(null);

  useEffect(() => {
    const fetchPolList = async () => {
      setLoadingPolicies(true);
      try {
        const list = await PoliciesAPI.list();
        setPolicies(list || []);

        const targetId = searchParams.get('policyId') || (list && list.length > 0 ? list[0].id : '');
        setSelectedPolicyId(targetId);
      } catch (err) {
        setError(err);
      } finally {
        setLoadingPolicies(false);
      }
    };
    fetchPolList();
  }, [searchParams]);

  useEffect(() => {
    if (selectedPolicyId) {
      const p = policies.find((item) => item.id === selectedPolicyId);
      if (p) setSelectedPolicy(p);
      else {
        PoliciesAPI.get(selectedPolicyId)
          .then(setSelectedPolicy)
          .catch(() => {});
      }
    }
  }, [selectedPolicyId, policies]);

  // Handle preset sample buttons
  const loadEligibleSample = () => {
    setCaseId('STU-ELIGIBLE-101');
    setCaseData({
      age: 20,
      annualIncome: 180000,
      cgpa: 8.2,
      attendance: 88,
      backlogs: 0
    });
  };

  const loadIneligibleSample = () => {
    setCaseId('STU-INELIGIBLE-202');
    setCaseData({
      age: 20,
      annualIncome: 180000,
      cgpa: 8.1,
      attendance: 68, // Fails attendance >= 75
      backlogs: 0
    });
  };

  const handleInputChange = (field, val) => {
    let parsed = val;
    if (val !== '' && !isNaN(val)) parsed = Number(val);
    setCaseData((prev) => ({ ...prev, [field]: parsed }));
  };

  const handleEvaluate = async (e) => {
    if (e) e.preventDefault();
    if (!selectedPolicyId) return;

    setEvaluating(true);
    setError(null);
    try {
      const result = await EvaluationsAPI.evaluate(selectedPolicyId, {
        caseId: caseId.trim() || undefined,
        data: caseData
      });
      setDecision(result);
    } catch (err) {
      setError(err);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-950/20 via-slate-900/60 to-slate-900/40">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <PlaySquare className="w-5 h-5 text-emerald-400" />
            Deterministic Case Evaluator
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Test candidate application data against active policy rules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadEligibleSample}>
            Sample: Eligible
          </Button>
          <Button variant="outline" size="sm" onClick={loadIneligibleSample}>
            Sample: Ineligible
          </Button>
        </div>
      </div>

      {error && <ErrorAlert error={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Form Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <Card title="1. Select Policy & Input Case Data">
            <form onSubmit={handleEvaluate} className="space-y-4">
              {/* Policy Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Target Policy *
                </label>
                {loadingPolicies ? (
                  <Skeleton className="h-10 w-full" />
                ) : (
                  <select
                    value={selectedPolicyId}
                    onChange={(e) => setSelectedPolicyId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-medium"
                  >
                    {policies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (v{p.version})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Case ID */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Candidate Case Reference ID
                </label>
                <input
                  type="text"
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  placeholder="e.g. STU-1001"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm font-mono text-indigo-300 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Input Case Data JSON / Fields */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Case Attributes & Measurements
                </label>

                {Object.entries(caseData).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                    <span className="text-xs font-mono text-slate-300 capitalize">{key}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      className="w-32 bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-right text-emerald-400 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                ))}
              </div>

              <div className="pt-3">
                <Button variant="emerald" size="lg" className="w-full" type="submit" loading={evaluating} icon={PlaySquare}>
                  EVALUATE CASE
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right Side: Evaluation Result Panel (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {!decision ? (
            <Card className="h-full min-h-[420px] flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-emerald-400 animate-pulse-subtle">
                <PlaySquare className="w-8 h-8" />
              </div>
              <h3 className="text-base font-semibold text-slate-200">Ready to Evaluate</h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1 mb-6 leading-relaxed">
                Click <span className="text-emerald-400 font-semibold">"EVALUATE CASE"</span> to run deterministic rule verification and extract structured evidence.
              </p>
            </Card>
          ) : (
            <Card
              className={`border-2 animate-fade-in ${
                decision.decision === 'ELIGIBLE' ? 'border-emerald-500/40 glow-eligible' : 'border-rose-500/40 glow-ineligible'
              }`}
            >
              {/* Decision Result Badge Header */}
              <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Final Decision Outcome
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-3xl font-extrabold tracking-tight flex items-center gap-2 ${
                        decision.decision === 'ELIGIBLE' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {decision.decision === 'ELIGIBLE' ? (
                        <>
                          <CheckCircle2 className="w-8 h-8" /> ELIGIBLE
                        </>
                      ) : (
                        <>
                          <XCircle className="w-8 h-8" /> NOT ELIGIBLE
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono border-l border-slate-800 pl-4">
                  <div>
                    <span className="text-slate-400 block">Passed</span>
                    <span className="text-base font-bold text-emerald-400">{decision.passedRules}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Failed</span>
                    <span className="text-base font-bold text-rose-400">{decision.failedRules}</span>
                  </div>
                  <Link to={`/decisions/${decision.id}/explanation`}>
                    <Button variant="secondary" size="sm" icon={ArrowRight}>
                      Inspect Why
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Rule Breakdown List */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Evaluated Rule Evidence Summary
                </h4>

                {decision.evidence?.map((ev, idx) => {
                  const isExpanded = expandedRule === idx;
                  return (
                    <div
                      key={ev.ruleId || idx}
                      className={`p-3.5 rounded-xl border transition-all ${
                        ev.passed
                          ? 'bg-emerald-950/10 border-emerald-900/30'
                          : 'bg-rose-950/20 border-rose-900/40'
                      }`}
                    >
                      <div
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setExpandedRule(isExpanded ? null : idx)}
                      >
                        <div className="flex items-center gap-3">
                          {ev.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                          )}
                          <div>
                            <span className="text-sm font-semibold text-slate-100">{ev.ruleName}</span>
                            <span className="text-xs font-mono text-slate-400 ml-2">({ev.ruleId})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-medium text-slate-300">
                            {ev.reason}
                          </span>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>

                      {/* Expanded Evidence detail */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono animate-fade-in">
                          <div>
                            <span className="text-slate-500 block text-[10px]">FIELD</span>
                            <span className="text-slate-200">{ev.inputField || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">ACTUAL VALUE</span>
                            <span className="text-emerald-300 font-bold">{String(ev.actualValue ?? ev.actual ?? '-')}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">OPERATOR</span>
                            <span className="text-indigo-400">{ev.operator || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">EXPECTED</span>
                            <span className="text-slate-200">{String(ev.expectedValue ?? ev.expected ?? '-')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
