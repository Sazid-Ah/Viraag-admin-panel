'use client';

import { useEffect, useState } from 'react';
import { Save, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { settingsApi } from '@/lib/api';

const DEFAULT_SETTINGS = {
  appName: 'Viraag',
  supportEmail: 'support@viraag.app',
  autoFlagReportThreshold: 3,
  allowModeratorSuspensions: true,
  requireVerificationForCalls: false,
  maintenanceMode: false,
};

export default function SettingsPage() {
  const { isSuperAdmin, can } = useAuth();
  const canViewSettings = can('viewSettings');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!canViewSettings) return;
    settingsApi
      .get()
      .then((res) => {
        const remote = res?.data?.settings || res?.settings || res?.data;
        if (remote) setSettings({ ...DEFAULT_SETTINGS, ...remote });
      })
      .catch((err) => setError(err?.message || 'Could not load settings from backend.'));
  }, [canViewSettings]);

  if (!canViewSettings) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <ShieldAlert className="w-12 h-12 text-[#5A1317] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Privilege Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          You do not have permission to view platform settings.
        </p>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    try {
      await settingsApi.update(settings);
      setSavedMsg('Settings saved successfully.');
    } catch (err) {
      setError(err?.message || 'Could not save settings.');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">Platform Settings</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Super Admin only: manage safety thresholds and moderator permissions.
        </p>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      ) : null}

      {savedMsg ? (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-xl">
          {savedMsg}
        </div>
      ) : null}

      <form
        onSubmit={handleSave}
        className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-zinc-600 mb-1.5">
            App Name
          </label>
          <input
            value={settings.appName}
            onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-zinc-600 mb-1.5">
              Support Email
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-zinc-600 mb-1.5">
              Auto-flag Report Threshold
            </label>
            <input
              type="number"
              min={1}
              value={settings.autoFlagReportThreshold}
              onChange={(e) =>
                setSettings({ ...settings, autoFlagReportThreshold: Number(e.target.value) || 1 })
              }
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-100">
          {[
            {
              key: 'allowModeratorSuspensions',
              label: 'Allow Moderators to suspend users',
              desc: 'When off, only Super Admins can suspend reported accounts.',
            },
            {
              key: 'requireVerificationForCalls',
              label: 'Require verification before calling',
              desc: 'Restrict audio/video calls to verified profiles only.',
            },
            {
              key: 'maintenanceMode',
              label: 'Maintenance mode',
              desc: 'Temporarily pause new matches and calls during updates.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-4 p-3 rounded-xl bg-zinc-50 border border-zinc-100 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-zinc-900">{item.label}</p>
                <p className="text-xs text-zinc-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                className="w-5 h-5 accent-[#5A1317]"
              />
            </label>
          ))}
        </div>

        {isSuperAdmin ? (
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl brand-gradient text-white text-sm font-bold hover:opacity-95 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        ) : (
          <p className="text-xs font-semibold text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5">
            Read-only view: only Super Admins can save changes to platform settings.
          </p>
        )}
      </form>
    </div>
  );
}
