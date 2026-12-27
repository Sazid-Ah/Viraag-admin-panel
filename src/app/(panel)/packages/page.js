'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Crown,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Heart,
  Sparkles,
  Power,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { packagesApi } from '@/lib/api';

const THEME_STYLES = {
  rose: {
    card: 'bg-gradient-to-b from-[#FFF5F6] to-[#FFE8EC] border-[#EFCACF]',
    badge: 'bg-[#800020] text-white',
    title: 'text-[#800020]',
    button: 'bg-[#800020] text-white hover:bg-[#6A001A]',
    check: 'text-[#5A1317]',
  },
  neutral: {
    card: 'bg-gradient-to-b from-[#FAFAFA] to-[#EFEFEF] border-[#D8D8D8]',
    badge: 'bg-[#333333] text-white',
    title: 'text-[#333333]',
    button: 'bg-[#333333] text-white hover:bg-[#1F1F1F]',
    check: 'text-[#444444]',
  },
  purple: {
    card: 'bg-gradient-to-b from-[#F9EBFD] to-[#EED2F8] border-[#D6A6E6]',
    badge: 'bg-[#4A154B] text-white',
    title: 'text-[#4A154B]',
    button: 'bg-[#4A154B] text-white hover:bg-[#380E39]',
    check: 'text-[#6A1B9A]',
  },
};

const EMPTY_FORM = {
  name: '',
  planKey: '',
  durationLabel: '1 Month',
  durationDays: 30,
  price: 29.99,
  currency: '₹',
  badge: '',
  savePercentage: '',
  accentTheme: 'rose',
  isActive: true,
  sortOrder: 4,
  features: [
    { label: 'Send Unlimited Likes', included: true },
    { label: 'See Who Likes You', included: true },
  ],
};

export default function PackagesPage() {
  const { can } = useAuth();
  const canView = can('viewPackages');
  const canManage = can('managePackages');

  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newFeatureLabel, setNewFeatureLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await packagesApi.list();
      setPackages(res?.data?.packages || res?.packages || []);
    } catch (err) {
      setError(err?.message || 'Could not load subscription packages.');
      setPackages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canView) {
      load();
    } else {
      setLoading(false);
    }
  }, [canView]);

  const allFeatureLabels = useMemo(() => {
    const set = new Set();
    packages.forEach((p) => {
      (p.features || []).forEach((f) => {
        if (f?.label) set.add(f.label);
      });
    });
    return Array.from(set);
  }, [packages]);

  if (!canView) {
    return (
      <div className="bg-white border border-[#FBCFC1] rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <Crown className="w-12 h-12 text-[#5A1317] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-[#212121]">Privilege Required</h2>
        <p className="text-sm text-[#757575] mt-2">
          You do not have the <strong>View Packages &amp; Plans</strong> privilege.
        </p>
      </div>
    );
  }

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sortOrder: packages.length + 1,
      features: allFeatureLabels.length
        ? allFeatureLabels.map((label) => ({ label, included: true }))
        : EMPTY_FORM.features.map((f) => ({ ...f })),
    });
    setNewFeatureLabel('');
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingId(pkg._id || pkg.id);
    setForm({
      name: pkg.name || '',
      planKey: pkg.planKey || '',
      durationLabel: pkg.durationLabel || '',
      durationDays: pkg.durationDays || 30,
      price: pkg.price ?? 0,
      currency: pkg.currency || '₹',
      badge: pkg.badge || '',
      savePercentage: pkg.savePercentage || '',
      accentTheme: pkg.accentTheme || 'rose',
      isActive: Boolean(pkg.isActive),
      sortOrder: pkg.sortOrder ?? 0,
      features: Array.isArray(pkg.features)
        ? pkg.features.map((f) => ({ label: f.label, included: Boolean(f.included) }))
        : [],
    });
    setNewFeatureLabel('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        durationDays: Number(form.durationDays) || 30,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (editingId) {
        await packagesApi.update(editingId, payload);
        setSuccess(`Updated package "${form.name}".`);
      } else {
        await packagesApi.create(payload);
        setSuccess(`Created package "${form.name}".`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err?.message || 'Could not save package.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (pkg) => {
    setError('');
    setSuccess('');
    try {
      await packagesApi.update(pkg._id || pkg.id, { isActive: !pkg.isActive });
      setSuccess(`${pkg.name} ${!pkg.isActive ? 'activated' : 'disabled'}.`);
      load();
    } catch (err) {
      setError(err?.message || 'Could not update package status.');
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(`Delete package "${pkg.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await packagesApi.remove(pkg._id || pkg.id);
      setSuccess(`Deleted package "${pkg.name}".`);
      load();
    } catch (err) {
      setError(err?.message || 'Could not delete package.');
    }
  };

  const addFeatureToForm = () => {
    const label = newFeatureLabel.trim();
    if (!label) return;
    setForm((prev) => ({
      ...prev,
      features: [...prev.features, { label, included: true }],
    }));
    setNewFeatureLabel('');
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#757575]">
            Configure the exact subscription tiers shown on the Viraag mobile app&apos;s{' '}
            <strong className="text-[#212121]">Profile Settings → Upgrade</strong> screen.
          </p>
        </div>
        {canManage ? (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl brand-gradient text-white text-xs font-bold shadow-[0_6px_15px_rgba(233,64,87,0.22)] hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Package</span>
          </button>
        ) : (
          <span className="text-xs font-semibold text-[#757575] bg-white border border-[#E8E6EA] px-3 py-1.5 rounded-full">
            Read-only view
          </span>
        )}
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

      {/* Plan Cards Grid (Styled like Viraag mobile app!) */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E8E6EA] p-12 text-center text-[#757575]">
          Loading subscription packages...
        </div>
      ) : packages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E6EA] p-12 text-center">
          <Crown className="w-10 h-10 text-[#5A1317] mx-auto mb-2" />
          <p className="font-bold text-[#212121]">No packages configured</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packages.map((pkg) => {
            const theme = THEME_STYLES[pkg.accentTheme] || THEME_STYLES.rose;
            const includedCount = (pkg.features || []).filter((f) => f.included).length;
            return (
              <div
                key={pkg._id || pkg.id}
                className={`relative rounded-3xl border p-6 shadow-[0_4px_16px_rgba(0,0,0,0.04)] flex flex-col justify-between transition ${theme.card} ${
                  !pkg.isActive ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-full bg-white shadow-xs flex items-center justify-center">
                        <Heart className={`w-5 h-5 fill-current ${theme.title}`} />
                      </div>
                      <div>
                        <h3 className={`text-lg font-extrabold leading-tight ${theme.title}`}>
                          {pkg.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#757575]">
                          {pkg.durationLabel} · {pkg.durationDays} days
                        </p>
                      </div>
                    </div>

                    {pkg.badge ? (
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${theme.badge}`}>
                        {pkg.badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-black text-[#212121] tabular-nums">
                      {pkg.currency || '₹'}
                      {Number(pkg.price).toFixed(2)}
                    </span>
                    {pkg.savePercentage ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#800020] text-white text-[10px] font-bold">
                        {pkg.savePercentage}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#757575] mb-5">
                    {includedCount} of {(pkg.features || []).length} features enabled ·{' '}
                    <span className={pkg.isActive ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                      {pkg.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </p>

                  <div className="bg-white/80 rounded-2xl p-4 border border-white/80 space-y-2 mb-5">
                    {(pkg.features || []).slice(0, 6).map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs">
                        {feat.included ? (
                          <Check className={`w-3.5 h-3.5 shrink-0 ${theme.check}`} />
                        ) : (
                          <X className="w-3.5 h-3.5 shrink-0 text-zinc-300" />
                        )}
                        <span
                          className={
                            feat.included
                              ? 'text-[#212121] font-medium'
                              : 'text-zinc-400 line-through'
                          }
                        >
                          {feat.label}
                        </span>
                      </div>
                    ))}
                    {(pkg.features || []).length > 6 ? (
                      <p className="text-[11px] font-semibold text-[#757575] pt-1">
                        +{pkg.features.length - 6} more features in matrix below
                      </p>
                    ) : null}
                  </div>
                </div>

                {canManage ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(pkg)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${theme.button}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Plan</span>
                    </button>
                    <button
                      title={pkg.isActive ? 'Disable package' : 'Activate package'}
                      onClick={() => toggleActive(pkg)}
                      className="p-2.5 rounded-xl bg-white/90 border border-[#E8E6EA] text-[#212121] hover:bg-white cursor-pointer"
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      title="Delete package"
                      onClick={() => handleDelete(pkg)}
                      className="p-2.5 rounded-xl bg-white/90 border border-[#E8E6EA] text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Feature Comparison Matrix (Matches Mobile App!) */}
      {packages.length > 0 && allFeatureLabels.length > 0 ? (
        <div className="bg-white border border-[#E8E6EA] rounded-3xl overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-[#E8E6EA] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5A1317]" />
            <h2 className="text-base font-extrabold text-[#212121]">
              Upgrade Comparison Matrix (Mobile App Preview)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FFF4F0] text-[#800020] text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5 text-left">What You Get</th>
                  {packages.map((p) => (
                    <th key={p._id || p.id} className="px-5 py-3.5 text-center">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6EA]">
                {allFeatureLabels.map((label) => (
                  <tr key={label} className="hover:bg-[#FAFAFA]">
                    <td className="px-6 py-3 font-medium text-[#212121]">{label}</td>
                    {packages.map((p) => {
                      const found = (p.features || []).find((f) => f.label === label);
                      const included = Boolean(found?.included);
                      return (
                        <td key={p._id || p.id} className="px-5 py-3 text-center">
                          {included ? (
                            <Check className="w-4 h-4 text-[#5A1317] mx-auto" />
                          ) : (
                            <span className="text-zinc-300 font-bold">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Create / Edit Package Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-[#E8E6EA]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E6EA]">
              <h2 className="text-lg font-extrabold text-[#212121]">
                {editingId ? 'Edit Subscription Package' : 'Create Subscription Package'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#FFF4F0] text-[#757575] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Package Name
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Viraag Gold"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Duration Label
                  </label>
                  <input
                    required
                    value={form.durationLabel}
                    onChange={(e) => setForm({ ...form, durationLabel: e.target.value })}
                    placeholder="3 Months / 1 Month / 1 Week"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Price ({form.currency})
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Duration (Days)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.durationDays}
                    onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Badge Text
                  </label>
                  <input
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Best Value / Popular"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Savings Tag
                  </label>
                  <input
                    value={form.savePercentage}
                    onChange={(e) => setForm({ ...form, savePercentage: e.target.value })}
                    placeholder="Save 10%"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Card Color Theme
                  </label>
                  <select
                    value={form.accentTheme}
                    onChange={(e) => setForm({ ...form, accentTheme: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm bg-white"
                  >
                    <option value="rose">Rose Blush (Basic)</option>
                    <option value="neutral">Soft Gray (Standard)</option>
                    <option value="purple">Lavender (Premium)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#757575] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6EA] text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAFAFA] border border-[#E8E6EA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#5A1317]"
                />
                <span className="text-sm font-semibold text-[#212121]">
                  Package active &amp; visible to users
                </span>
              </label>

              {/* Feature editor */}
              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#757575]">
                  Included Features
                </p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {form.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAFAFA] border border-[#E8E6EA]"
                    >
                      <label className="flex items-center gap-2 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={feat.included}
                          onChange={(e) => {
                            const next = [...form.features];
                            next[idx] = { ...next[idx], included: e.target.checked };
                            setForm({ ...form, features: next });
                          }}
                          className="w-4 h-4 accent-[#5A1317]"
                        />
                        <span className="text-xs font-medium text-[#212121]">{feat.label}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            features: form.features.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-zinc-400 hover:text-red-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    value={newFeatureLabel}
                    onChange={(e) => setNewFeatureLabel(e.target.value)}
                    placeholder="Add new feature..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeatureToForm();
                      }
                    }}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#E8E6EA] text-xs"
                  />
                  <button
                    type="button"
                    onClick={addFeatureToForm}
                    className="px-3.5 py-2 rounded-xl bg-[#FFF4F0] text-[#5A1317] border border-[#FBCFC1] text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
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
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
