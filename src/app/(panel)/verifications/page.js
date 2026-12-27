'use client';

import { useEffect, useState } from 'react';
import { Check, X, ShieldCheck, Camera } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { verificationsApi } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

export default function VerificationsPage() {
  const { can } = useAuth();
  const canVerify = can('verifyUsers');
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await verificationsApi.list();
      setItems(res?.data?.verifications || res?.verifications || res?.data || []);
    } catch (err) {
      setError(err?.message || 'Could not load verification requests.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canVerify) {
      load();
    } else {
      setLoading(false);
    }
  }, [canVerify]);

  if (!canVerify) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <ShieldCheck className="w-12 h-12 text-[#E94057] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Privilege Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          You do not have the <strong>Verify Users</strong> privilege.
        </p>
      </div>
    );
  }

  const review = async (id, status) => {
    setError('');
    try {
      await verificationsApi.review(id, status);
      load();
    } catch (err) {
      setError(err?.message || 'Could not update verification.');
    }
  };

  const filtered =
    filter === 'all' ? items : items.filter((item) => item.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((st) => (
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
          {filtered.length} request{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-2xl">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center text-zinc-400">
          Loading verification queue...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
          <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-zinc-800">All caught up!</p>
          <p className="text-xs text-zinc-500 mt-1">No verification requests match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const id = item._id || item.id;
            return (
              <div
                key={id}
                className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs"
              >
                <div className="p-4 border-b border-zinc-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-zinc-900">
                      {item.userName || item.user?.name || 'User'}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {item.city || item.user?.city || '—'}
                      {item.submittedAt
                        ? ` · ${new Date(item.submittedAt).toLocaleString()}`
                        : ''}
                    </p>
                  </div>
                  <StatusBadge value={item.status} />
                </div>

                {/* Side-by-side comparison */}
                <div className="grid grid-cols-2 gap-3 p-4 bg-zinc-50/60">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Profile Photo
                    </p>
                    <div className="aspect-[4/5] rounded-xl overflow-hidden bg-zinc-200 border border-zinc-200 flex items-center justify-center">
                      {item.profileImage ? (
                        <img
                          src={item.profileImage}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-6 h-6 text-zinc-400" />
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Verification Selfie
                    </p>
                    <div className="aspect-[4/5] rounded-xl overflow-hidden bg-zinc-200 border border-zinc-200 flex items-center justify-center">
                      {item.verificationImage ? (
                        <img
                          src={item.verificationImage}
                          alt="Selfie"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-6 h-6 text-zinc-400" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3.5 border-t border-zinc-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-zinc-500 truncate">
                    {item.reviewedBy ? `Reviewed by ${item.reviewedBy}` : item.note || 'Awaiting review'}
                  </span>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => review(id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      onClick={() => review(id, 'approved')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
