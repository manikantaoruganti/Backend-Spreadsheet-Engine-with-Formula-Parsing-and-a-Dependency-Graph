import React, { useState, useEffect } from 'react';
import { History, ShieldCheck, Filter, Clock, FileCheck2 } from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { SkeletonTable } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import { AuditAPI, PoliciesAPI } from '../api';

export default function Audit() {
  const [loading, setLoading] = useState(true);
  const [audits, setAudits] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPol = async () => {
      try {
        const pols = await PoliciesAPI.list();
        setPolicies(pols || []);
      } catch (err) {}
    };
    fetchPol();
  }, []);

  const fetchAuditData = async () => {
    setLoading(true);
    try {
      const data = await AuditAPI.getHistory(selectedPolicyId || undefined);
      setAudits(data || []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditData();
  }, [selectedPolicyId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-400" /> System Audit Trail
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Immutable historical record of policy creation, rule modifications, case evaluations, and simulations.
          </p>
        </div>

        {/* Filter dropdown */}
        <div className="w-72">
          <select
            value={selectedPolicyId}
            onChange={(e) => setSelectedPolicyId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-medium"
          >
            <option value="">All Policies (Global Audit)</option>
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorAlert error={error} />}

      <Card title="Audit History Log">
        {loading ? (
          <SkeletonTable rows={6} cols={6} />
        ) : audits.length === 0 ? (
          <EmptyState
            icon={History}
            title="No audit events logged"
            description="System actions like policy creations and evaluations will automatically generate audit logs."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase">
                  <th className="pb-3 px-3">Timestamp</th>
                  <th className="pb-3 px-3">Action</th>
                  <th className="pb-3 px-3">Policy ID</th>
                  <th className="pb-3 px-3">Case ID</th>
                  <th className="pb-3 px-3">Decision</th>
                  <th className="pb-3 px-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {audits.slice().reverse().map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 text-slate-400 font-sans">
                      {new Date(rec.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-bold text-indigo-300">
                      <span className="bg-indigo-950/80 border border-indigo-800/60 px-2 py-0.5 rounded text-[11px]">
                        {rec.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300">{rec.policyId || '-'}</td>
                    <td className="py-3 px-3 text-slate-300">{rec.caseId || '-'}</td>
                    <td className="py-3 px-3">
                      {rec.metadata?.decision ? (
                        <Badge status={rec.metadata.decision} />
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-[11px] max-w-xs truncate">
                      {rec.metadata ? JSON.stringify(rec.metadata) : '-'}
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
