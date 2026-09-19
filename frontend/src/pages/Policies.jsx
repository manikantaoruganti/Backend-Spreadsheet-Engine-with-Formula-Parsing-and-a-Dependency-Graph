import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Plus, PlaySquare, Edit3, GitCompare, ArrowRight, Layers } from 'lucide-react';

import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorAlert from '../components/ui/ErrorAlert';
import { PoliciesAPI } from '../api';

export default function Policies() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [policies, setPolicies] = useState([]);
  const [error, setError] = useState(null);

  // New Policy Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState({ id: '', name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const data = await PoliciesAPI.list();
      setPolicies(data || []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const created = await PoliciesAPI.create({
        id: policyForm.id.trim() || undefined,
        name: policyForm.name.trim(),
        description: policyForm.description.trim(),
        rules: []
      });
      setIsModalOpen(false);
      setPolicyForm({ id: '', name: '', description: '' });
      navigate(`/policies/${created.id}`);
    } catch (err) {
      setCreateError(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Policies Directory</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage organization policies, deterministic rules, and versions.
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Create Policy
        </Button>
      </div>

      {error && <ErrorAlert error={error} />}

      {/* Policy List / Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : policies.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No policies created yet"
          description="Create your first policy to define deterministic rule conditions and candidate evaluation criteria."
          actionLabel="Create First Policy"
          onAction={() => setIsModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {policies.map((policy) => (
            <div
              key={policy.id}
              className="glass-panel glass-panel-hover rounded-xl p-5 flex flex-col justify-between border border-slate-800/80 hover:border-slate-700/80 group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge status={policy.status || 'ACTIVE'} />
                  <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                    v{policy.version}
                  </span>
                </div>

                <Link to={`/policies/${policy.id}`}>
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-indigo-300 transition-colors flex items-center justify-between">
                    <span>{policy.name}</span>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                  </h3>
                </Link>

                <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed min-h-[2.5rem]">
                  {policy.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  <span>{policy.rules?.length || 0} Rules</span>
                </div>

                <div className="flex items-center gap-1">
                  <Link to={`/evaluate?policyId=${policy.id}`}>
                    <Button variant="ghost" size="sm" icon={PlaySquare} title="Evaluate Case" />
                  </Link>
                  <Link to={`/policies/${policy.id}`}>
                    <Button variant="ghost" size="sm" icon={Edit3} title="Edit Rules" />
                  </Link>
                  <Link to={`/simulator?policyId=${policy.id}`}>
                    <Button variant="ghost" size="sm" icon={GitCompare} title="Simulate Changes" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Policy Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Policy"
        subtitle="Define a new policy container for deterministic evaluation rules"
      >
        <form onSubmit={handleCreatePolicy} className="space-y-4">
          {createError && <ErrorAlert error={createError} />}

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Policy Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Scholarship Eligibility Policy"
              value={policyForm.name}
              onChange={(e) => setPolicyForm({ ...policyForm, name: e.target.value })}
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Policy ID (Optional Slug)
            </label>
            <input
              type="text"
              placeholder="e.g. scholarship-eligibility-v1"
              value={policyForm.id}
              onChange={(e) => setPolicyForm({ ...policyForm, id: e.target.value })}
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Explain the purpose and business requirements of this policy..."
              value={policyForm.description}
              onChange={(e) => setPolicyForm({ ...policyForm, description: e.target.value })}
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={creating}>
              Create & Add Rules
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
