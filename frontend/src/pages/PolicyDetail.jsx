import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  PlaySquare,
  GitCompare,
  GitGraph,
  Trash2,
  Edit3,
  Layers,
  ArrowLeft,
  AlertTriangle,
  Code
} from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Skeleton, SkeletonTable } from '../components/ui/Skeleton';
import ErrorAlert from '../components/ui/ErrorAlert';
import EmptyState from '../components/ui/EmptyState';
import { PoliciesAPI, RulesAPI } from '../api';

export default function PolicyDetail() {
  const { policyId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [policy, setPolicy] = useState(null);
  const [graphData, setGraphData] = useState(null);
  const [error, setError] = useState(null);

  // Quick Rule Modal state
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    id: '',
    name: '',
    field: '',
    operator: '>=',
    expectedValue: '',
    expression: '',
    dependsOn: []
  });
  const [submittingRule, setSubmittingRule] = useState(false);
  const [ruleError, setRuleError] = useState(null);

  const fetchPolicyData = async () => {
    setLoading(true);
    try {
      const [polData, gData] = await Promise.all([
        PoliciesAPI.get(policyId),
        PoliciesAPI.getGraph(policyId).catch(() => null)
      ]);
      setPolicy(polData);
      setGraphData(gData);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (policyId) fetchPolicyData();
  }, [policyId]);

  const handleDeleteRule = async (ruleId) => {
    if (!window.confirm(`Are you sure you want to delete rule '${ruleId}'?`)) return;
    try {
      await RulesAPI.delete(ruleId);
      fetchPolicyData();
    } catch (err) {
      setError(err);
    }
  };

  const handleAddSimpleRule = async (e) => {
    e.preventDefault();
    setSubmittingRule(true);
    setRuleError(null);

    let parsedVal = ruleForm.expectedValue;
    if (!isNaN(parsedVal) && parsedVal.trim() !== '') {
      parsedVal = Number(parsedVal);
    }

    try {
      await RulesAPI.create(policyId, {
        id: ruleForm.id.trim() || undefined,
        name: ruleForm.name.trim(),
        field: ruleForm.field.trim() || undefined,
        operator: ruleForm.operator,
        expectedValue: parsedVal,
        expression: ruleForm.expression.trim() || undefined,
        dependsOn: ruleForm.dependsOn
      });
      setIsRuleModalOpen(false);
      setRuleForm({ id: '', name: '', field: '', operator: '>=', expectedValue: '', expression: '', dependsOn: [] });
      fetchPolicyData();
    } catch (err) {
      setRuleError(err);
    } finally {
      setSubmittingRule(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 rounded-xl" />
        <SkeletonTable rows={5} cols={5} />
      </div>
    );
  }

  if (error && !policy) {
    return <ErrorAlert error={error} />;
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link to="/policies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Policies
      </Link>

      {/* Header Banner */}
      <div className="p-6 glass-panel rounded-2xl border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Badge status={policy.status || 'ACTIVE'} />
            <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
              Policy Version v{policy.version}
            </span>
            <span className="text-xs text-slate-400 font-mono">ID: {policy.id}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight">{policy.name}</h2>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">{policy.description || 'No description provided.'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`/evaluate?policyId=${policy.id}`}>
            <Button variant="emerald" icon={PlaySquare}>
              Evaluate Case
            </Button>
          </Link>
          <Link to={`/policies/${policy.id}/builder`}>
            <Button variant="primary" icon={Code}>
              Visual Builder
            </Button>
          </Link>
          <Link to={`/simulator?policyId=${policy.id}`}>
            <Button variant="secondary" icon={GitCompare}>
              Simulate
            </Button>
          </Link>
        </div>
      </div>

      {/* Cycle Detection Warning Banner */}
      {graphData?.hasCycle && (
        <ErrorAlert
          error={{
            error: 'CIRCULAR_RULE_DEPENDENCY',
            message: 'Policy contains a circular dependency which prevents deterministic evaluation.',
            cycle: graphData.cycle
          }}
        />
      )}

      {/* Rules Table */}
      <Card
        title={`Policy Rules (${policy.rules?.length || 0})`}
        subtitle="Deterministic rules evaluated in topological order"
        action={
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setIsRuleModalOpen(true)}>
            Quick Add Rule
          </Button>
        }
      >
        {policy.rules?.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No rules defined for this policy"
            description="Add simple comparison rules (e.g. attendance >= 75) or composite rules to start evaluating candidate cases."
            actionLabel="Use Visual Rule Builder"
            onAction={() => navigate(`/policies/${policy.id}/builder`)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3 px-3">Rule Name & ID</th>
                  <th className="pb-3 px-3">Expression / Condition</th>
                  <th className="pb-3 px-3">Dependencies</th>
                  <th className="pb-3 px-3">Type</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {policy.rules.map((rule) => {
                  let conditionDisplay = '';
                  if (rule.field && rule.operator) {
                    conditionDisplay = `${rule.field} ${rule.operator} ${rule.expectedValue}`;
                  } else if (rule.expression) {
                    conditionDisplay = rule.expression;
                  } else {
                    conditionDisplay = 'No condition specified';
                  }

                  return (
                    <tr key={rule.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-sans font-semibold text-slate-200">{rule.name}</div>
                        <div className="text-[11px] text-indigo-400 mt-0.5">{rule.id}</div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="bg-slate-900/90 text-indigo-300 px-2.5 py-1 rounded border border-slate-700/80 font-semibold">
                          {conditionDisplay}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-slate-400">
                        {rule.dependsOn && rule.dependsOn.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {rule.dependsOn.map((dep) => (
                              <span key={dep} className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[11px]">
                                {dep}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-slate-300 font-sans">
                        <span className="text-[11px] bg-slate-800/80 text-slate-300 px-2 py-0.5 rounded border border-slate-700/50 uppercase">
                          {rule.ruleType || 'SIMPLE'}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <Badge status={rule.enabled ? 'ACTIVE' : 'INACTIVE'} />
                      </td>

                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded transition-colors"
                          title="Delete Rule"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Quick Add Rule Modal */}
      <Modal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        title="Add Simple Rule"
        subtitle={`Add rule to policy '${policy.name}'`}
      >
        <form onSubmit={handleAddSimpleRule} className="space-y-4">
          {ruleError && <ErrorAlert error={ruleError} />}

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Rule Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Minimum Attendance"
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Field Name
              </label>
              <input
                type="text"
                placeholder="e.g. attendance"
                value={ruleForm.field}
                onChange={(e) => setRuleForm({ ...ruleForm, field: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="col-span-1">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Operator
              </label>
              <select
                value={ruleForm.operator}
                onChange={(e) => setRuleForm({ ...ruleForm, operator: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-indigo-300 focus:outline-none focus:border-indigo-500"
              >
                <option value=">=">&gt;= (Greater or equal)</option>
                <option value="<=">&lt;= (Less or equal)</option>
                <option value="==">== (Equals)</option>
                <option value="!=">!= (Not equal)</option>
                <option value=">">&gt; (Greater than)</option>
                <option value="<">&lt; (Less than)</option>
                <option value="IN">IN (In list)</option>
                <option value="NOT_IN">NOT IN (Not in list)</option>
              </select>
            </div>

            <div className="col-span-1">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                Expected Value
              </label>
              <input
                type="text"
                placeholder="e.g. 75"
                value={ruleForm.expectedValue}
                onChange={(e) => setRuleForm({ ...ruleForm, expectedValue: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setIsRuleModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submittingRule}>
              Add Rule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
