'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  IndianRupee,
  TrendingUp,
  Users,
  Receipt,
  Plus,
  X,
  RotateCcw,
  CheckCircle2,
  Eye,
  Ban,
  Clock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { earningsApi, packagesApi } from '@/lib/api';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';

const RANGES = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'month', label: 'This Month' },
];

export default function EarningsPage() {
  const { isSuperAdmin, can } = useAuth();
  const canView = can('viewEarnings');

  const [range, setRange] = useState('all');
  const [data, setData] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [modalStatus, setModalStatus] = useState('paid');
  const [cancelPopup, setCancelPopup] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    userName: '',
    userMobile: '',
    packageName: 'Viraag Basic',
    amount: '80.99',
    durationDays: 90,
    paymentMethod: 'Google Play',
    transactionRef: '',
    status: 'paid',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await earningsApi.getSummary(range);
      setData(res?.data || res);
    } catch (err) {
      setError(err?.message || 'Could not load earnings data.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    load();
    packagesApi
      .list()
      .then((res) => setPackages(res?.data?.packages || res?.packages || []))
      .catch(() => {});
  }, [canView, load]);

  if (!canView) {
    return (
      <div className="bg-white border border-[#FBCFC1] rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <IndianRupee className="w-12 h-12 text-[#5A1317] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-[#212121]">Privilege Required</h2>
        <p className="text-sm text-[#757575] mt-2">
          You do not have the <strong>View Earnings &amp; Revenue</strong> privilege. Ask a Super Admin to grant it.
        </p>
      </div>
    );
  }

  const summary = data?.summary || {};
  const byPackage = data?.byPackage || [];
  const dailySeries = data?.dailySeries || [];
  const transactions = data?.transactions || [];
  const currency = summary.currency || '₹';

  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.total || 0));
  const maxPlanTotal = Math.max(1, ...byPackage.map((p) => p.total || 0));

  const formatMoney = (val) =>
    `${currency}${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const handleSelectPackage = (pkgName) => {
    const found = packages.find((p) => p.name === pkgName);
    if (found) {
      setForm((prev) => ({
        ...prev,
        packageName: found.name,
        amount: String(found.price),
        durationDays: found.durationDays || 30,
      }));
    } else {
      setForm((prev) => ({ ...prev, packageName: pkgName }));
    }
  };

  const handleRecord = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await earningsApi.recordTransaction({
        ...form,
        amount: Number(form.amount),
        durationDays: Number(form.durationDays) || 30,
      });
      setSuccess(`Recorded payment ${currency}${form.amount} from ${form.userName}.`);
      setModalOpen(false);
      setForm({
        userName: '',
        userMobile: '',
        packageName: packages[0]?.name || 'Viraag Basic',
        amount: String(packages[0]?.price ?? 80.99),
        durationDays: packages[0]?.durationDays || 90,
        paymentMethod: 'Google Play',
        transactionRef: '',
        status: 'paid',
        notes: '',
      });
      load();
    } catch (err) {
      setError(err?.message || 'Could not record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      await earningsApi.updateStatus(id, nextStatus);
      setSuccess(`Transaction marked as ${nextStatus}.`);
      load();
    } catch (err) {
      setError(err?.message || 'Failed to update transaction.');
    }
  };

  const handleRequestCancelPending = (tx) => {
    const WAIT_MS = 1 * 60 * 60 * 1000; // 1 hour required before cancelling pending tx
    const baseStr = tx.purchasedAt || tx.created_at;
    const baseMs = baseStr ? new Date(baseStr).getTime() : Date.now();
    const elapsedMs = Math.max(0, Date.now() - baseMs);

    if (elapsedMs < WAIT_MS) {
      const remainingMin = Math.max(1, Math.ceil((WAIT_MS - elapsedMs) / 60000));
      const hrs = Math.floor(remainingMin / 60);
      const mins = remainingMin % 60;
      const elapsedMin = Math.floor(elapsedMs / 60000);
      const eHrs = Math.floor(elapsedMin / 60);
      const eMins = elapsedMin % 60;

      setCancelPopup({
        mode: 'blocked',
        tx,
        waitStr: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
        elapsedStr: eHrs > 0 ? `${eHrs}h ${eMins}m` : `${eMins}m`,
        unlockAt: new Date(baseMs + WAIT_MS).toLocaleString(),
      });
      return;
    }

    setCancelPopup({
      mode: 'confirm',
      tx,
    });
  };

  const confirmCancelPending = async () => {
    if (!cancelPopup?.tx) return;
    const id = cancelPopup.tx._id || cancelPopup.tx.id;
    setCancelPopup(null);
    setSelectedTx(null);
    await handleStatusChange(id, 'cancelled');
  };

  return (
    <div className="space-y-6">
      {/* Range Filters & Record Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                range === r.key
                  ? 'brand-gradient text-white border-transparent shadow-[0_6px_15px_rgba(233,64,87,0.2)]'
                  : 'bg-white text-[#757575] border-[#E8E6EA] hover:bg-[#FFF4F0] hover:text-[#5A1317]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {isSuperAdmin ? (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl brand-gradient text-white text-xs font-bold shadow-[0_6px_15px_rgba(233,64,87,0.22)] hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="bg-[#FFF4F0] border border-[#FBCFC1] text-[#5A1317] text-sm px-4 py-3 rounded-2xl">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-2xl">
          {success}
        </div>
      ) : null}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Earnings"
          value={loading ? '—' : formatMoney(summary.totalRevenue)}
          badge={`${summary.totalPaidCount ?? 0} paid`}
          subtitle={range === 'all' ? 'All-time' : RANGES.find((r) => r.key === range)?.label}
          icon={IndianRupee}
          accent="rose"
        />
        <StatCard
          title="This Month"
          value={loading ? '—' : formatMoney(summary.monthlyRevenue)}
          badge={`Today ${formatMoney(summary.todayRevenue)}`}
          subtitle="Gross subscription"
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Active Subscribers"
          value={loading ? '—' : summary.activeSubscribers ?? 0}
          badge="Unexpired"
          subtitle="Paid plans"
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Avg Order Value"
          value={loading ? '—' : formatMoney(summary.avgOrderValue)}
          badge={`${summary.refundedCount ?? 0} refunded`}
          subtitle={formatMoney(summary.refundedAmount)}
          icon={Receipt}
          accent="amber"
        />
      </div>

      {/* Charts Row: 14-Day Revenue Trend + Breakdown by Package */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E8E6EA] rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-[#212121]">Last 14 Days Revenue</h2>
              <p className="text-xs text-[#757575]">Daily paid subscription income</p>
            </div>
            <span className="text-xs font-bold text-[#5A1317] bg-[#FFF4F0] border border-[#FBCFC1] px-2.5 py-1 rounded-full">
              All-time: {formatMoney(summary.allTimeRevenue)}
            </span>
          </div>

          <div className="h-52 flex items-end gap-2 pt-4">
            {dailySeries.map((day) => {
              const heightPct = day.total > 0 ? Math.max(8, (day.total / maxDaily) * 100) : 3;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                  <div className="relative w-full flex justify-center h-full items-end">
                    <div
                      title={`${day.label}: ${formatMoney(day.total)} (${day.count} tx)`}
                      className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                        day.total > 0
                          ? 'brand-gradient shadow-[0_4px_12px_rgba(233,64,87,0.2)]'
                          : 'bg-[#E8E6EA]/70'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#757575] whitespace-nowrap -rotate-45 origin-top-left translate-y-2 hidden sm:block">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E8E6EA] rounded-2xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#212121]">Revenue by Plan</h2>
          <p className="text-xs text-[#757575] mb-5">Basic, Standard &amp; Premium breakdown</p>

          {byPackage.length === 0 ? (
            <p className="text-sm text-[#757575] text-center py-10">
              No paid transactions yet. Record one or connect your RevenueCat / Play Store webhook.
            </p>
          ) : (
            <div className="space-y-4">
              {byPackage.map((item) => {
                const pct = Math.round((item.total / maxPlanTotal) * 100);
                return (
                  <div key={item.packageName} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#212121]">{item.packageName}</span>
                      <span className="font-bold text-[#5A1317] tabular-nums">
                        {formatMoney(item.total)} ({item.count})
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#FFF4F0] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full brand-gradient"
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-[#E8E6EA] rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#E8E6EA] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#212121]">Subscription Transactions</h2>
            <p className="text-xs text-[#757575]">
              {transactions.length} record{transactions.length === 1 ? '' : 's'} shown
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAFAFA] border-b border-[#E8E6EA] text-[11px] font-bold uppercase tracking-wider text-[#757575]">
              <tr>
                <th className="px-5 py-3.5">Subscriber</th>
                <th className="px-5 py-3.5">Plan</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Method / Ref</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Purchased</th>
                <th className="px-5 py-3.5">Expires On</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E6EA]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-[#757575]">
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-[#757575]">
                    No subscription payments recorded yet.
                    {isSuperAdmin ? ' Click "+ Record Payment" above to add one.' : ''}
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const id = tx._id || tx.id;
                  return (
                    <tr key={id} className="hover:bg-[#FFF4F0]/40">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#212121]">{tx.userName}</p>
                        <p className="text-xs text-[#757575]">{tx.userMobile || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#212121]">
                        {tx.packageName}
                      </td>
                      <td className="px-5 py-3.5 font-extrabold text-[#212121] tabular-nums">
                        {tx.currency || '₹'}
                        {Number(tx.amount).toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-semibold text-[#212121]">{tx.paymentMethod}</p>
                        <p className="text-[11px] text-[#757575]">{tx.transactionRef || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge value={tx.status} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#757575]">
                        {tx.purchasedAt ? new Date(tx.purchasedAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {tx.expiresAt ? (
                          <div>
                            <p className="font-semibold text-[#212121]">
                              {new Date(tx.expiresAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </p>
                            <p className="text-[11px] text-[#7A5C61]">
                              {new Date(tx.expiresAt) > new Date()
                                ? `${Math.ceil((new Date(tx.expiresAt) - new Date()) / 86400000)}d left`
                                : 'Expired'}
                            </p>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            title="View Transaction Details"
                            onClick={() => {
                              setSelectedTx(tx);
                              setModalStatus(tx.status || 'paid');
                            }}
                            className="p-2 rounded-lg border border-[#EFE1DC] bg-[#FFF4F0] text-[#5A1317] hover:bg-[#FBCFC1]/60 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isSuperAdmin && tx.status === 'pending' ? (
                            <>
                              <button
                                title="Mark Paid"
                                onClick={() => handleStatusChange(id, 'paid')}
                                className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                title="Cancel Pending Transaction (after 1 hour)"
                                onClick={() => handleRequestCancelPending(tx)}
                                className="p-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            </>
                          ) : isSuperAdmin && tx.status !== 'paid' && tx.status !== 'cancelled' ? (
                            <button
                              title="Mark Paid"
                              onClick={() => handleStatusChange(id, 'paid')}
                              className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          ) : null}
                          {isSuperAdmin && tx.status === 'paid' ? (
                            <button
                              title="Mark Refunded"
                              onClick={() => handleStatusChange(id, 'refunded')}
                              className="p-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal (Super Admin only) */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-[#E8E6EA]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E6EA]">
              <h2 className="text-lg font-extrabold text-[#212121]">Record Subscription Payment</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#FFF4F0] text-[#757575] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecord} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Subscriber Name
                  </label>
                  <input
                    required
                    value={form.userName}
                    onChange={(e) => setForm({ ...form, userName: e.target.value })}
                    placeholder="e.g. Anant Kashyap"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Mobile Number
                  </label>
                  <input
                    value={form.userMobile}
                    onChange={(e) => setForm({ ...form, userMobile: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Package Plan
                  </label>
                  <select
                    value={form.packageName}
                    onChange={(e) => handleSelectPackage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm bg-white"
                  >
                    {(packages.length
                      ? packages
                      : [
                          { name: 'Viraag Basic', price: 80.99 },
                          { name: 'Viraag Standard', price: 30.99 },
                          { name: 'Viraag Premiums', price: 8.99 },
                        ]
                    ).map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} (₹{p.price})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Amount (₹)
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Payment Method
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm bg-white"
                  >
                    <option value="Google Play">Google Play</option>
                    <option value="App Store">App Store</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm bg-white"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="refunded">Refunded</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                  Transaction Reference / Order ID
                </label>
                <input
                  value={form.transactionRef}
                  onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
                  placeholder="GPA.1234-5678-9012-34567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E6EA]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E8E6EA] text-xs font-bold text-[#757575] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl brand-gradient text-white text-xs font-bold shadow-[0_6px_15px_rgba(233,64,87,0.22)] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* View Transaction Details Modal */}
      {selectedTx ? (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-[#EFE1DC]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE1DC] bg-[#FDF9F7]">
              <div>
                <h2 className="text-lg font-extrabold text-[#2B1418]">Payment Details</h2>
                <p className="text-xs text-[#7A5C61]">Subscription transaction receipt</p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-2 rounded-xl hover:bg-[#FFF4F0] text-[#7A5C61] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between bg-[#FFF4F0] border border-[#FBCFC1] rounded-2xl p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A5C61]">
                    Amount Paid
                  </p>
                  <p className="text-2xl font-black text-[#5A1317] mt-0.5 tabular-nums">
                    {selectedTx.currency || '₹'}
                    {Number(selectedTx.amount || 0).toFixed(2)}
                  </p>
                </div>
                <StatusBadge value={selectedTx.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3">
                  <p className="text-[#7A5C61] font-semibold">Subscriber</p>
                  <p className="text-sm font-bold text-[#2B1418] mt-0.5">
                    {selectedTx.userName || '—'}
                  </p>
                  <p className="text-[#7A5C61] mt-0.5">{selectedTx.userMobile || '—'}</p>
                </div>

                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3">
                  <p className="text-[#7A5C61] font-semibold">Plan</p>
                  <p className="text-sm font-bold text-[#2B1418] mt-0.5">
                    {selectedTx.packageName || '—'}
                  </p>
                  <p className="text-[#7A5C61] mt-0.5">
                    {selectedTx.durationLabel || `${selectedTx.durationDays || 30} days`}
                  </p>
                </div>

                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3 col-span-2">
                  <p className="text-[#7A5C61] font-semibold">Payment Method &amp; Reference</p>
                  <p className="text-sm font-bold text-[#2B1418] mt-0.5">
                    {selectedTx.paymentMethod || '—'}
                  </p>
                  <p className="font-mono text-[11px] text-[#68274B] mt-0.5 break-all">
                    {selectedTx.transactionRef || '—'}
                  </p>
                </div>

                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3">
                  <p className="text-[#7A5C61] font-semibold">Purchased At</p>
                  <p className="font-semibold text-[#2B1418] mt-0.5">
                    {selectedTx.purchasedAt
                      ? new Date(selectedTx.purchasedAt).toLocaleString()
                      : '—'}
                  </p>
                </div>

                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3">
                  <p className="text-[#7A5C61] font-semibold">Expires On</p>
                  <p className="font-bold text-[#5A1317] mt-0.5">
                    {selectedTx.expiresAt
                      ? new Date(selectedTx.expiresAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </p>
                  {selectedTx.expiresAt ? (
                    <p className="text-[11px] text-[#7A5C61] mt-0.5">
                      {new Date(selectedTx.expiresAt) > new Date()
                        ? `${Math.ceil((new Date(selectedTx.expiresAt) - new Date()) / 86400000)} days remaining`
                        : 'Expired'}
                    </p>
                  ) : null}
                </div>

                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3 col-span-2">
                  <p className="text-[#7A5C61] font-semibold">Recorded By</p>
                  <p className="font-semibold text-[#2B1418] mt-0.5">
                    {selectedTx.recorded_by || 'System'}
                  </p>
                </div>
              </div>

              {selectedTx.notes ? (
                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3 text-xs">
                  <p className="text-[#7A5C61] font-semibold">Notes</p>
                  <p className="text-[#2B1418] mt-0.5">{selectedTx.notes}</p>
                </div>
              ) : null}

              {isSuperAdmin ? (
                <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3 text-xs space-y-1.5">
                  <label className="text-[#7A5C61] font-semibold block">
                    Change Transaction Status
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-[#EFE1DC] bg-white text-xs font-semibold text-[#2B1418] focus:outline-none focus:border-[#C52726]"
                    >
                      <option value="paid">Paid</option>
                      <option value="pending">Pending</option>
                      <option value="refunded">Refunded</option>
                      <option value="failed">Failed</option>
                      {selectedTx.status === 'pending' || selectedTx.status === 'cancelled' ? (
                        <option value="cancelled">Cancelled</option>
                      ) : null}
                    </select>
                    <button
                      type="button"
                      disabled={modalStatus === selectedTx.status}
                      onClick={async () => {
                        if (modalStatus === 'cancelled' && selectedTx.status === 'pending') {
                          handleRequestCancelPending(selectedTx);
                          return;
                        }
                        const id = selectedTx._id || selectedTx.id;
                        await handleStatusChange(id, modalStatus);
                        setSelectedTx(null);
                      }}
                      className="px-4 py-2 rounded-xl brand-gradient text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE1DC]">
                {isSuperAdmin && selectedTx.status === 'paid' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const id = selectedTx._id || selectedTx.id;
                      await handleStatusChange(id, 'refunded');
                      setSelectedTx(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                  >
                    Mark Refunded
                  </button>
                ) : null}
                {isSuperAdmin && selectedTx.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRequestCancelPending(selectedTx)}
                      className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                    >
                      Cancel Pending
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const id = selectedTx._id || selectedTx.id;
                        await handleStatusChange(id, 'paid');
                        setSelectedTx(null);
                      }}
                      className="px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  </>
                ) : isSuperAdmin && selectedTx.status !== 'paid' && selectedTx.status !== 'cancelled' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const id = selectedTx._id || selectedTx.id;
                      await handleStatusChange(id, 'paid');
                      setSelectedTx(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                  >
                    Mark Paid
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* 1-Hour Pending Cancellation Guard / Confirmation Popup */}
      {cancelPopup ? (
        <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-[#FBCFC1]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE1DC] bg-[#FFF4F0]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl brand-gradient text-white flex items-center justify-center">
                  {cancelPopup.mode === 'blocked' ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <Ban className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#2B1418]">
                    {cancelPopup.mode === 'blocked'
                      ? '1-Hour Pending Window Active'
                      : 'Cancel Pending Transaction'}
                  </h2>
                  <p className="text-[11px] text-[#7A5C61]">
                    {cancelPopup.tx?.transactionRef || cancelPopup.tx?.packageName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCancelPopup(null)}
                className="p-2 rounded-xl hover:bg-white/70 text-[#7A5C61] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cancelPopup.mode === 'blocked' ? (
              <div className="p-6 space-y-4">
                <p className="text-sm text-[#2B1418] leading-relaxed">
                  This payment is still within the <strong>1-hour pending window</strong>, so it cannot be cancelled yet (Razorpay webhooks or user checkout may still complete).
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3">
                    <p className="text-[#7A5C61] font-semibold">Time Elapsed</p>
                    <p className="text-sm font-bold text-[#2B1418] mt-0.5">
                      {cancelPopup.elapsedStr}
                    </p>
                  </div>
                  <div className="bg-[#FFF4F0] border border-[#FBCFC1] rounded-xl p-3">
                    <p className="text-[#7A5C61] font-semibold">Wait Remaining</p>
                    <p className="text-sm font-extrabold text-[#C52726] mt-0.5">
                      {cancelPopup.waitStr} left
                    </p>
                  </div>
                  <div className="bg-[#FDF9F7] border border-[#EFE1DC] rounded-xl p-3 col-span-2">
                    <p className="text-[#7A5C61] font-semibold">Can Cancel After</p>
                    <p className="text-xs font-bold text-[#5A1317] mt-0.5">
                      {cancelPopup.unlockAt}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-[#EFE1DC]">
                  <button
                    type="button"
                    onClick={() => setCancelPopup(null)}
                    className="px-5 py-2.5 rounded-xl brand-gradient text-white text-xs font-bold cursor-pointer"
                  >
                    Got It
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <p className="text-sm text-[#2B1418] leading-relaxed">
                  More than 1 hour has passed since{' '}
                  <strong>{cancelPopup.tx?.userName}</strong> initiated{' '}
                  <strong>{cancelPopup.tx?.packageName}</strong> (
                  {cancelPopup.tx?.currency || '₹'}
                  {Number(cancelPopup.tx?.amount || 0).toFixed(2)}). Are you sure you want to mark it as{' '}
                  <strong>Cancelled</strong>?
                </p>
                <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE1DC]">
                  <button
                    type="button"
                    onClick={() => setCancelPopup(null)}
                    className="px-4 py-2.5 rounded-xl border border-[#EFE1DC] text-xs font-bold text-[#7A5C61] cursor-pointer"
                  >
                    Keep Pending
                  </button>
                  <button
                    type="button"
                    onClick={confirmCancelPending}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
