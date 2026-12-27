'use client';

import { useEffect, useState } from 'react';
import { Phone, Video } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { callsApi } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

function formatDuration(sec) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export default function CallsPage() {
  const { can } = useAuth();
  const canViewCalls = can('viewCalls');
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canViewCalls) {
      setLoading(false);
      return;
    }
    callsApi
      .list({ page: 1, limit: 50 })
      .then((res) => setCalls(res?.data?.calls || res?.calls || []))
      .catch((err) => setError(err?.message || 'Could not load call history.'))
      .finally(() => setLoading(false));
  }, [canViewCalls]);

  if (!canViewCalls) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <Phone className="w-12 h-12 text-[#E94057] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Privilege Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          You do not have the <strong>View Call Logs</strong> privilege.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">Agora Call Logs</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Audio &amp; video call activity fetched from <code className="font-mono text-xs">GET /api/admin/calls</code>.
        </p>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      ) : null}

      <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Caller</th>
                <th className="px-5 py-3.5">Receiver</th>
                <th className="px-5 py-3.5">Duration</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-400">
                    Loading call logs...
                  </td>
                </tr>
              ) : calls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-400">
                    No call records found.
                  </td>
                </tr>
              ) : (
                calls.map((call) => {
                  const id = call._id || call.id;
                  const callerName =
                    call.callerName ||
                    (typeof call.callerId === 'object' ? call.callerId?.name : call.callerId) ||
                    '—';
                  const receiverName =
                    call.receiverName ||
                    (typeof call.receiverId === 'object' ? call.receiverId?.name : call.receiverId) ||
                    '—';
                  const ts = call.created_at || call.createdAt;
                  return (
                    <tr key={id} className="hover:bg-zinc-50/70">
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 font-medium capitalize text-zinc-700">
                          {call.callType === 'video' ? (
                            <Video className="w-4 h-4 text-[#E94057]" />
                          ) : (
                            <Phone className="w-4 h-4 text-emerald-600" />
                          )}
                          {call.callType}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-zinc-900">{callerName}</td>
                      <td className="px-5 py-4 text-zinc-700">{receiverName}</td>
                      <td className="px-5 py-4 text-zinc-600">{formatDuration(call.duration)}</td>
                      <td className="px-5 py-4">
                        <StatusBadge value={call.status} />
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-500">
                        {ts ? new Date(ts).toLocaleString() : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
