'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  ShieldCheck,
  Flag,
  PhoneCall,
  UserCog,
  IndianRupee,
  ArrowRight,
  Activity,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { dashboardApi } from '@/lib/api';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';

export default function DashboardPage() {
  const { admin, isSuperAdmin, can } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .getSummary()
      .then((res) => setData(res?.data || res))
      .catch((err) => setError(err?.message || 'Could not load dashboard metrics.'))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const recentReports = data?.recentReports || [];
  const auditLogs = data?.auditLogs || [];

  const total = Math.max(1, stats.totalUsers || 1);
  const verifiedPct = Math.round(((stats.verifiedUsers || 0) / total) * 100);
  const activePct = Math.round(((stats.activeUsers || 0) / total) * 100);
  const unverifiedCount =
    stats.unverifiedUsers ?? Math.max(0, (stats.totalUsers || 0) - (stats.verifiedUsers || 0));
  const pendingPct = Math.round((unverifiedCount / total) * 100);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero (Viraag Mobile App Gradient) */}
      <div className="relative rounded-3xl overflow-hidden brand-gradient text-white p-6 lg:p-8 shadow-[0_10px_28px_rgba(233,64,87,0.22)]">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white">
              <Sparkles className="w-3 h-3" />
              {isSuperAdmin ? 'Super Admin Access' : 'Moderator Workspace'}
            </span>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight">
              Welcome back, {admin?.name}
            </h1>
            <p className="text-sm text-white/90">
              Monitor real-time user growth, photo verifications, safety reports, and Agora call activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {can('verifyUsers') ? (
              <Link
                href="/verifications"
                className="px-4 py-2.5 rounded-xl bg-white text-[#C52726] text-xs font-bold shadow-sm hover:bg-[#FFF5F6] transition"
              >
                Review Verifications
              </Link>
            ) : null}
            {can('viewReports') ? (
              <Link
                href="/reports"
                className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 text-white text-xs font-bold transition"
              >
                Open Reports ({stats.openReports ?? 0})
              </Link>
            ) : null}
            {isSuperAdmin ? (
              <Link
                href="/admins"
                className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 text-white text-xs font-bold transition"
              >
                Manage Staff
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-2xl">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total App Users"
          value={loading ? '—' : stats.totalUsers ?? 0}
          badge={`${activePct}% active`}
          subtitle={`${stats.verifiedUsers ?? 0} verified`}
          icon={Users}
          accent="rose"
        />
        <StatCard
          title="Unverified Users"
          value={loading ? '—' : unverifiedCount}
          badge={unverifiedCount > 0 ? 'Unverified' : 'All clear'}
          subtitle="Pending verification"
          icon={ShieldCheck}
          accent="sky"
        />
        <StatCard
          title="Open Reports / Blocks"
          value={loading ? '—' : stats.openReports ?? 0}
          badge={stats.openReports > 0 ? 'Review' : 'Clean'}
          subtitle="Trust & Safety"
          icon={Flag}
          accent="amber"
        />
        {isSuperAdmin ? (
          <StatCard
            title="Total Earnings"
            value={loading ? '—' : `₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            badge={`${stats.activeSubscribers ?? 0} active`}
            subtitle="Paid subscriptions"
            icon={IndianRupee}
            accent="emerald"
          />
        ) : (
          <StatCard
            title="Agora Calls"
            value={loading ? '—' : stats.totalCalls ?? 0}
            badge="Audio & Video"
            subtitle="Logged calls"
            icon={PhoneCall}
            accent="emerald"
          />
        )}
      </div>

      {/* Health Snapshot Bars */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-zinc-900">Community Health Snapshot</h2>
            <p className="text-xs text-zinc-500">Live ratios computed directly from MongoDB</p>
          </div>
          <span className="text-xs font-semibold text-zinc-500">
            {stats.totalCalls ?? 0} total calls logged
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              label: 'Active Accounts',
              pct: activePct,
              count: stats.activeUsers ?? 0,
              color: 'from-emerald-500 to-teal-400',
            },
            {
              label: 'Verified Profiles',
              pct: verifiedPct,
              count: stats.verifiedUsers ?? 0,
              color: 'from-sky-500 to-cyan-400',
            },
            {
              label: 'Unverified Users',
              pct: pendingPct,
              count: unverifiedCount,
              color: 'from-[#C52726] via-[#5A1317] to-[#68274B]',
            },
          ].map((metric) => (
            <div key={metric.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-700">{metric.label}</span>
                <span className="font-bold text-zinc-900 tabular-nums">
                  {metric.count} ({metric.pct}%)
                </span>
              </div>
              <div className="h-2.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${metric.color} transition-all duration-500`}
                  style={{ width: `${Math.min(100, metric.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Split: Reports Queue + Audit Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-zinc-900">Safety Queue</h2>
              <p className="text-xs text-zinc-500">Latest user blocks &amp; reports</p>
            </div>
            {can('viewReports') ? (
              <Link
                href="/reports"
                className="text-xs font-bold text-[#C52726] hover:underline flex items-center gap-1"
              >
                Open queue <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : null}
          </div>

          {recentReports.length === 0 ? (
            <div className="py-10 text-center">
              <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-zinc-700">Queue is clear</p>
              <p className="text-xs text-zinc-400">No recent reports or blocked users found.</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {recentReports.slice(0, 5).map((rep) => (
                <div
                  key={rep._id || rep.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-zinc-50/60 px-2 -mx-2 rounded-xl transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C52726] flex items-center justify-center shrink-0">
                      <Flag className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-zinc-900 truncate">
                        {rep.reportedUserName}
                        <span className="font-normal text-zinc-500"> · {rep.reason}</span>
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Reported by {rep.reportedBy}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge value={rep.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-[#C52726] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">Audit Timeline</h2>
              <p className="text-xs text-zinc-500">Latest staff actions</p>
            </div>
          </div>

          {auditLogs.length === 0 ? (
            <p className="text-sm text-zinc-400 py-8 text-center">No staff actions recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log._id || log.id} className="relative pl-5 border-l-2 border-rose-100">
                  <span className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-[#5A1317]" />
                  <p className="text-xs font-bold text-zinc-900">{log.actorName}</p>
                  <p className="text-xs text-zinc-600 mt-0.5 leading-snug">{log.action}</p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
