import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Plus, Trash2, ArrowLeft, Code, Sparkles, Check, PlaySquare } from 'lucide-react';

import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ErrorAlert from '../components/ui/ErrorAlert';
import { PoliciesAPI, RulesAPI } from '../api';

export default function PolicyBuilder() {
  const { policyId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [policy, setPolicy] = useState(null);
  const [error, setError] = useState(null);

  // Form states
  const [ruleName, setRuleName] = useState('');
  const [ruleId, setRuleId] = useState('');
  const [compositionType, setCompositionType] = useState('ALL'); // ALL (AND), ANY (OR), SIMPLE
  const [conditions, setConditions] = useState([
    { field: 'annualIncome', operator: '<=', value: '250000' },
    { field: 'cgpa', operator: '>=', value: '7.5' },
    { field: 'attendance', operator: '>=', value: '75' },
    { field: 'backlogs', operator: '==', value: '0' },
  ]);
  const [selectedDependencies, setSelectedDependencies] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchPol = async () => {
      setLoading(true);
      try {
        const data = await PoliciesAPI.get(policyId);
        setPolicy(data);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    if (policyId) fetchPol();
  }, [policyId]);

  const addCondition = () => {
    setConditions([...conditions, { field: '', operator: '>=', value: '' }]);
  };

  const removeCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index, field, val) => {
    const next = [...conditions];
    next[index][field] = val;
    setConditions(next);
  };

  // Generate live expression preview
  const generateLiveExpression = () => {
    if (conditions.length === 0) return '';
    const formatted = conditions
      .filter((c) => c.field && c.value !== '')
      .map((c) => {
        const parsedVal = isNaN(c.value) ? `"${c.value}"` : c.value;
        return `${c.field} ${c.operator} ${parsedVal}`;
      });

    if (formatted.length === 0) return '';

    const joinOp = compositionType === 'ANY' ? ' OR ' : ' AND ';
    if (formatted.length === 1) return formatted[0];
    return `( ${formatted.join(joinOp)} )`;
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!ruleName.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      if (compositionType === 'SIMPLE' && conditions.length === 1) {
        const c = conditions[0];
        let val = c.value;
        if (!isNaN(val) && val.trim() !== '') val = Number(val);

        await RulesAPI.create(policyId, {
          id: ruleId.trim() || undefined,
          name: ruleName.trim(),
          field: c.field.trim(),
          operator: c.operator,
          expectedValue: val,
          dependsOn: selectedDependencies
        });
      } else {
        const expr = generateLiveExpression();
        await RulesAPI.create(policyId, {
          id: ruleId.trim() || undefined,
          name: ruleName.trim(),
          expression: expr,
          ruleType: 'COMPOSITE',
          dependsOn: selectedDependencies
        });
      }

      navigate(`/policies/${policyId}`);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading policy context...</div>;

  return (
    <div className="space-y-6">
      <Link to={`/policies/${policyId}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Policy Details
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Visual Rule Builder</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Construct deterministic criteria for <span className="text-indigo-300 font-semibold">{policy?.name}</span>
          </p>
        </div>
      </div>

      {error && <ErrorAlert error={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form Builder */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Rule Definition & Logic">
            <form onSubmit={handleSaveRule} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Rule Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Scholarship Merit & Income Criteria"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Rule Slug ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. R_MERIT_1"
                    value={ruleId}
                    onChange={(e) => setRuleId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm font-mono text-indigo-300 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Composition Mode selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Evaluation Logic Mode
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setCompositionType('ALL')}
                    className={`p-3 rounded-lg border text-xs font-semibold transition-all text-center ${
                      compositionType === 'ALL'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 shadow-sm'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800/60'
                    }`}
                  >
                    ALL CONDITIONS (AND)
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompositionType('ANY')}
                    className={`p-3 rounded-lg border text-xs font-semibold transition-all text-center ${
                      compositionType === 'ANY'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 shadow-sm'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800/60'
                    }`}
                  >
                    ANY CONDITION (OR)
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompositionType('SIMPLE')}
                    className={`p-3 rounded-lg border text-xs font-semibold transition-all text-center ${
                      compositionType === 'SIMPLE'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 shadow-sm'
                        : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800/60'
                    }`}
                  >
                    SINGLE FIELD RULE
                  </button>
                </div>
              </div>

              {/* Conditions List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Conditions List
                  </label>
                  <Button type="button" variant="ghost" size="sm" icon={Plus} onClick={addCondition}>
                    Add Condition
                  </Button>
                </div>

                {conditions.map((cond, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-3 bg-slate-900/80 rounded-lg border border-slate-800">
                    <input
                      type="text"
                      placeholder="Field (e.g. cgpa)"
                      value={cond.field}
                      onChange={(e) => updateCondition(idx, 'field', e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700/80 rounded px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    />

                    <select
                      value={cond.operator}
                      onChange={(e) => updateCondition(idx, 'operator', e.target.value)}
                      className="w-28 bg-slate-950 border border-slate-700/80 rounded px-2 py-1.5 text-xs font-mono text-indigo-300"
                    >
                      <option value=">=">&gt;=</option>
                      <option value="<=">&lt;=</option>
                      <option value="==">==</option>
                      <option value="!=">!=</option>
                      <option value=">">&gt;</option>
                      <option value="<">&lt;</option>
                      <option value="IN">IN</option>
                      <option value="NOT_IN">NOT IN</option>
                    </select>

                    <input
                      type="text"
                      placeholder="Expected Value (e.g. 7.5)"
                      value={cond.value}
                      onChange={(e) => updateCondition(idx, 'value', e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700/80 rounded px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    />

                    {conditions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCondition(idx)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Rule Dependencies */}
              {policy?.rules && policy.rules.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Rule Dependencies (Evaluated First)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {policy.rules.map((existingRule) => {
                      const selected = selectedDependencies.includes(existingRule.id);
                      return (
                        <button
                          key={existingRule.id}
                          type="button"
                          onClick={() => {
                            if (selected) {
                              setSelectedDependencies(selectedDependencies.filter((id) => id !== existingRule.id));
                            } else {
                              setSelectedDependencies([...selectedDependencies, existingRule.id]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-all ${
                            selected
                              ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500/60'
                              : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                          <span>{existingRule.name} ({existingRule.id})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => navigate(`/policies/${policyId}`)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submitting}>
                  Save Rule to Policy
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right Col: Live Expression Preview */}
        <div className="space-y-6">
          <Card title="Live Expression Preview" subtitle="Deterministic rule string compiled by parser">
            <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-indigo-300 leading-relaxed min-h-[120px] flex items-center justify-center text-center">
              {generateLiveExpression() || <span className="text-slate-600">Enter field & expected value to preview expression...</span>}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-indigo-950/20 border border-indigo-900/40 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                <Sparkles className="w-4 h-4" /> Explainable Parsing
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                RuleFlow compiles conditions into deterministic Reverse Polish Notation (RPN) expressions evaluated against input case JSON.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
