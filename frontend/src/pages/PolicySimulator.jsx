import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GitCompare, PlaySquare, ArrowRight, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorAlert from '../components/ui/ErrorAlert';
import { Skeleton } from '../components/ui/Skeleton';
import { PoliciesAPI } from '../api';

export default function PolicySimulator() {
  const [searchParams] = useSearchParams();
  const [policies, setPolicies] = useState([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState(searchParams.get('policyId') || '');
  const [policy, setPolicy] = useState(null);

  // Simulation test cases JSON / fields
  const [testCases, setTestCases] = useState([
    { caseId: 'STU-101', age: 20, annualIncome: 180000, cgpa: 7.8, attendance: 80, backlogs: 0 },
    { caseId: 'STU-102', age: 21, annualIncome: 200000, cgpa: 8.2, attendance: 85, backlogs: 0 },
    { caseId: 'STU-103', age: 19, annualIncome: 240000, cgpa: 7.6, attendance: 78, backlogs: 0 },
    { caseId: 'STU-104', age: 22, annualIncome: 150000, cgpa: 8.5, attendance: 90, backlogs: 0 },
  ]);

  // Proposed Rule override value e.g. CGPA >= 8.0 instead of 7.5
  const [proposedCgpa, setProposedCgpa] = useState('8.0');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPolList = async () => {
      try {
        const list = await PoliciesAPI.list();
        setPolicies(list || []);
        const target = searchParams.get('policyId') || (list && list.length > 0 ? list[0].id : '');
        setSelectedPolicyId(target);
      } catch (err) {
        setError(err);
      }
    };
    fetchPolList();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedPolicyId) return;
    PoliciesAPI.get(selectedPolicyId)
      .then(setPolicy)
      .catch(setError);
  }, [selectedPolicyId]);

  const handleRunSimulation = async () => {
    if (!selectedPolicyId || !policy) return;

    setSimulating(true);
    setError(null);

    // Build proposed rules list by overriding CGPA expected value
    const proposedRules = policy.rules.map((r) => {
      if (r.field === 'cgpa' || r.id === 'cgpa') {
        return {
          ...r,
          expectedValue: Number(proposedCgpa)
        };
      }
      return r;
    });

    try {
      const result = await PoliciesAPI.simulate(selectedPolicyId, {
        cases: testCases,
        proposedRules: proposedRules
      });
      setSimResult(result);
    } catch (err) {
      setError(err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 glass-panel rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/30 via-slate-900/60 to-slate-900/40">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-indigo-400" /> Policy Rule Simulator
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compare decision outcomes between current policy rules and proposed rule modifications.
          </p>
        </div>

        <div className="w-72">
          <select
            value={selectedPolicyId}
            onChange={(e) => setSelectedPolicyId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-medium"
          >
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorAlert error={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Rule Comparison Config (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <Card title="Proposed Policy Change Configuration">
            <div className="space-y-4">
              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-xs font-mono">
                <span className="text-slate-400 block text-[10px] uppercase">Current Rule Criteria</span>
                <span className="text-indigo-300 font-semibold">Minimum CGPA &gt;= 7.5</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Proposed Modified Minimum CGPA Value
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">cgpa &gt;=</span>
                  <input
                    type="number"
                    step="0.1"
                    value={proposedCgpa}
                    onChange={(e) => setProposedCgpa(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-emerald-400 font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button variant="primary" className="w-full" onClick={handleRunSimulation} loading={simulating} icon={GitCompare}>
                  RUN POLICY SIMULATION
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Side: Simulation Results & Comparison (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {!simResult ? (
            <Card className="h-full min-h-[360px] flex flex-col items-center justify-center text-center">
              <GitCompare className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="text-base font-semibold text-slate-300">Run Simulation</h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                Configure proposed rule modifications and click <span className="text-indigo-400 font-semibold">"RUN POLICY SIMULATION"</span> to calculate decision diff.
              </p>
            </Card>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Before vs After Summary Cards */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl glass-panel border border-slate-800 text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">CURRENT ELIGIBLE</span>
                  <span className="text-2xl font-bold text-slate-200 mt-1 block">{simResult.before?.eligible}</span>
                </div>

                <div className="p-4 rounded-xl glass-panel border border-indigo-500/40 text-center bg-indigo-950/20">
                  <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider block">PROPOSED ELIGIBLE</span>
                  <span className="text-2xl font-bold text-indigo-300 mt-1 block">{simResult.after?.eligible}</span>
                </div>

                <div className="p-4 rounded-xl glass-panel border border-amber-500/40 text-center bg-amber-950/20">
                  <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider block">CHANGED DECISIONS</span>
                  <span className="text-2xl font-bold text-amber-300 mt-1 block">{simResult.changedCases}</span>
                </div>
              </div>

              {/* Case-by-Case Comparison Table */}
              <Card title="Simulation Case Comparison Table">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 uppercase">
                        <th className="pb-3 px-2">Case ID</th>
                        <th className="pb-3 px-2">Current Decision</th>
                        <th className="pb-3 px-2">Proposed Decision</th>
                        <th className="pb-3 px-2 text-right">Outcome Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {simResult.details?.map((item) => (
                        <tr key={item.caseId} className="hover:bg-slate-800/40">
                          <td className="py-3 px-2 font-bold text-slate-200">{item.caseId}</td>
                          <td className="py-3 px-2">
                            <Badge status={item.beforeDecision} />
                          </td>
                          <td className="py-3 px-2">
                            <Badge status={item.afterDecision} />
                          </td>
                          <td className="py-3 px-2 text-right">
                            {item.changed ? (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded text-[11px] font-semibold">
                                DECISION CHANGED
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[11px]">Unchanged</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
