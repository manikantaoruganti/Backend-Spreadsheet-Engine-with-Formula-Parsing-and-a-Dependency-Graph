import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { SkeletonTable } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import { AuditAPI } from '../api';

export default function Decisions() {
  const [loading, setLoading] = useState(true);
  const [decisions, setDecisions] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDecisions = async () => {
      setLoading(true);
      try {
        const history = await AuditAPI.getHistory();
        const evalAudits = (history || []).filter((a) => a.action === 'POLICY_EVALUATED');
        setDecisions(evalAudits);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDecisions();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-indigo-400" /> Decision Audit History
        </h2>
        <p className="text-sm text-slate-400 mt-0.5">
          History of evaluated candidate cases, policy versions, and outcome explanations.
        </p>
      </div>

      {error && <ErrorAlert error={error} />}

      <Card title="Evaluated Decisions Directory">
        {loading ? (
          <SkeletonTable rows={5} cols={5} />
        ) : decisions.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No decisions evaluated yet"
            description="Run your first candidate evaluation in the Case Evaluator to start generating explainable decision audit records."
            actionLabel="Evaluate First Case"
            onAction={() => window.location.href = '#/evaluate'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase">
                  <th className="pb-3 px-3">Decision ID</th>
                  <th className="pb-3 px-3">Case Reference ID</th>
                  <th className="pb-3 px-3">Policy ID</th>
                  <th className="pb-3 px-3">Outcome</th>
                  <th className="pb-3 px-3">Evaluated At</th>
                  <th className="pb-3 px-3 text-right">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {decisions.slice().reverse().map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-3">
                      <Link to={`/decisions/${item.decisionId}`} className="text-indigo-400 font-bold hover:underline">
                        {item.decisionId || item.id}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 text-slate-200 font-bold">{item.caseId || 'STU-1001'}</td>
                    <td className="py-3.5 px-3 text-slate-400">{item.policyId}</td>
                    <td className="py-3.5 px-3">
                      <Badge status={item.metadata?.decision || 'ELIGIBLE'} />
                    </td>
                    <td className="py-3.5 px-3 text-slate-400 font-sans">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        to={`/decisions/${item.decisionId}/explanation`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                      >
                        Inspect Why <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
