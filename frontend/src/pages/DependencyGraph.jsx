import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { GitGraph, ArrowRight, ShieldCheck, AlertOctagon, CheckCircle2, RefreshCw } from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorAlert from '../components/ui/ErrorAlert';
import { Skeleton } from '../components/ui/Skeleton';
import { PoliciesAPI } from '../api';

export default function DependencyGraph() {
  const [searchParams] = useSearchParams();
  const [policies, setPolicies] = useState([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState(searchParams.get('policyId') || '');
  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInitial = async () => {
      setLoading(true);
      try {
        const polList = await PoliciesAPI.list();
        setPolicies(polList || []);
        const target = searchParams.get('policyId') || (polList && polList.length > 0 ? polList[0].id : '');
        setSelectedPolicyId(target);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, [searchParams]);

  useEffect(() => {
    if (!selectedPolicyId) return;
    const fetchGraph = async () => {
      setLoading(true);
      try {
        const g = await PoliciesAPI.getGraph(selectedPolicyId);
        setGraphData(g);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchGraph();
  }, [selectedPolicyId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <GitGraph className="w-5 h-5 text-indigo-400" /> Policy Rule Dependency Graph
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            DAG visualization of rule execution order & dependency resolution.
          </p>
        </div>

        {/* Policy Selector */}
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

      {graphData?.hasCycle && (
        <ErrorAlert
          error={{
            error: 'CIRCULAR_RULE_DEPENDENCY',
            message: 'Policy contains a circular rule dependency cycle!',
            cycle: graphData.cycle
          }}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Graph Canvas / Visual Nodes (2 cols) */}
        <Card title="Graph Nodes & Dependencies" className="lg:col-span-2">
          {loading ? (
            <Skeleton className="h-96 rounded-xl" />
          ) : !graphData || graphData.nodes?.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">No rules or dependency graph nodes present.</div>
          ) : (
            <div className="p-6 bg-slate-950/80 rounded-xl border border-slate-800 min-h-[380px] flex flex-col justify-between">
              {/* Node visual grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {graphData.nodes.map((node) => (
                  <div
                    key={node.id}
                    className={`p-4 rounded-xl border transition-all ${
                      graphData.hasCycle && graphData.cycle?.includes(node.id)
                        ? 'bg-amber-950/20 border-amber-500/50 shadow-lg shadow-amber-950/30'
                        : 'bg-slate-900/90 border-slate-800 hover:border-indigo-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono font-bold text-indigo-300">{node.id}</span>
                      <Badge status={node.enabled ? 'ACTIVE' : 'INACTIVE'} />
                    </div>

                    <h4 className="text-sm font-semibold text-slate-100 line-clamp-1">{node.name}</h4>
                    <p className="text-xs font-mono text-slate-400 mt-1">
                      {node.field ? `${node.field} ${node.operator}` : 'Composite Rule'}
                    </p>
                  </div>
                ))}
              </div>

              {/* Edge list */}
              {graphData.edges?.length > 0 && (
                <div className="mt-8 pt-4 border-t border-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                    Dependency Edges (Precedes Target Evaluation)
                  </span>
                  <div className="flex flex-wrap gap-2 text-xs font-mono">
                    {graphData.edges.map((e, idx) => (
                      <span key={idx} className="bg-slate-900 border border-slate-700/80 px-2.5 py-1 rounded text-slate-300 flex items-center gap-1.5">
                        <span className="text-indigo-400 font-bold">{e.source}</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span className="text-emerald-400 font-bold">{e.target}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Right Col: Topological Order */}
        <Card title="Topological Evaluation Order" subtitle="Calculated linear execution sequence">
          {loading ? (
            <Skeleton className="h-64 rounded-xl" />
          ) : (
            <div className="space-y-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Execution Steps (0 Unresolved Dependencies First)
              </span>

              <div className="space-y-2">
                {graphData?.topologicalOrder?.map((ruleId, idx) => (
                  <div key={ruleId} className="flex items-center gap-3 p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs">
                    <span className="w-6 h-6 rounded bg-indigo-600/20 text-indigo-400 font-bold flex items-center justify-center border border-indigo-500/30">
                      {idx + 1}
                    </span>
                    <span className="text-slate-100 font-semibold">{ruleId}</span>
                    <span className="text-slate-500 text-[11px] ml-auto">Step {idx + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
