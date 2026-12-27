'use client';

import { useEffect, useState } from 'react';
import { Flag, CheckCircle2, Ban, XCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { reportsApi } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

export default function ReportsPage() {
  const { can } = useAuth();
  const canViewReports = can('viewReports');
  const canResolveReports = can('resolveReports');
  const canBlockUsers = can('blockUsers');
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportsApi.list();
      setReports(res?.data?.reports || res?.reports || res?.data || []);
    } catch (err) {
      setError(err?.message || 'Could not load reports.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canViewReports) {
      load();
    } else {
      setLoading(false);
    }
  }, [canViewReports]);

  if (!canViewReports) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <Flag className="w-12 h-12 text-[#E94057] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Privilege Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          You do not have the <strong>View Reports &amp; Safety</strong> privilege.
        </p>
      </div>
    );
  }

  const takeAction = async (id, action) => {
    setError('');
    try {
      await reportsApi.act(id, action);
      load();
    } catch (err) {
      setError(err?.message || 'Action failed.');
    }
  };

  const filtered =
    filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['all', 'open', 'resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize border transition cursor-pointer ${
                filter === st
                  ? 'brand-gradient text-white border-transparent shadow-sm'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-zinc-500">
          {filtered.length} record{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-2xl">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center text-zinc-400">
          Loading safety queue...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-zinc-800">No reports in this queue</p>
          <p className="text-xs text-zinc-500 mt-1">Everything looks clean right now.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((rep) => {
            const id = rep._id || rep.id;
            return (
              <div
                key={id}
                className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs hover:shadow-sm transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-rose-50 text-[#E94057] ring-1 ring-rose-100 flex items-center justify-center shrink-0">
                      <Flag className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-zinc-900">{rep.reportedUserName || 'User'}</p>
                        {rep.severity ? <StatusBadge value={rep.severity} /> : null}
                        <StatusBadge value={rep.status} />
                      </div>
                      <p className="text-sm font-medium text-zinc-700 mt-1">{rep.reason}</p>
                      {rep.details ? (
                        <p className="text-xs text-zinc-500 mt-1">{rep.details}</p>
                      ) : null}
                      <p className="text-xs text-zinc-400 mt-2">
                        Reported by <span className="font-semibold text-zinc-600">{rep.reportedBy || '—'}</span>
                        {rep.createdAt ? ` · ${new Date(rep.createdAt).toLocaleString()}` : ''}
                        {rep.reviewedBy ? ` · Reviewed by ${rep.reviewedBy}` : ''}
                      </p>
                    </div>
                  </div>

                  {rep.status === 'open' ? (
                    <div className="flex flex-wrap gap-2">
                      {canResolveReports ? (
                        <>
                          <button
                            onClick={() => takeAction(id, 'dismiss')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 text-zinc-600 text-xs font-bold hover:bg-zinc-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Dismiss
                          </button>
                          <button
                            onClick={() => takeAction(id, 'resolve')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Warn &amp; Resolve
                          </button>
                        </>
                      ) : null}
                      {canBlockUsers ? (
                        <button
                          onClick={() => takeAction(id, 'suspend_user')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" /> Block User
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
