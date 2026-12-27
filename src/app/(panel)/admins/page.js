'use client';

import { useEffect, useState } from 'react';
import { UserPlus, ShieldAlert, Trash2, Power, SlidersHorizontal, X, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { adminsApi } from '@/lib/api';
import {
  ALL_TRUE_PERMISSIONS,
  DEFAULT_MODERATOR_PERMISSIONS,
  PERMISSION_LIST,
  countEnabledPermissions,
} from '@/lib/permissions';
import StatusBadge from '@/components/StatusBadge';

export default function AdminsPage() {
  const { isSuperAdmin } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'moderator',
    permissions: { ...DEFAULT_MODERATOR_PERMISSIONS },
  });

  const [editingMember, setEditingMember] = useState(null);
  const [editingPerms, setEditingPerms] = useState({ ...DEFAULT_MODERATOR_PERMISSIONS });
  const [savingPerms, setSavingPerms] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminsApi.list();
      setAdmins(res?.data?.admins || res?.admins || res?.data || []);
    } catch (err) {
      setError(err?.message || 'Could not load staff accounts.');
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      load();
    } else {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <ShieldAlert className="w-12 h-12 text-[#C52726] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Super Admin Access Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          Moderators cannot view or manage Super Admin and Moderator accounts.
        </p>
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminsApi.create({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        permissions:
          form.role === 'super_admin' ? { ...ALL_TRUE_PERMISSIONS } : form.permissions,
      });
      setSuccess(`Added ${form.role === 'super_admin' ? 'Super Admin' : 'Moderator'} ${form.name}.`);
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'moderator',
        permissions: { ...DEFAULT_MODERATOR_PERMISSIONS },
      });
      load();
    } catch (err) {
      setError(err?.message || 'Could not create team member.');
    }
  };

  const openPrivilegeModal = (member) => {
    setEditingMember(member);
    setEditingPerms({
      ...DEFAULT_MODERATOR_PERMISSIONS,
      ...(member.permissions || {}),
    });
  };

  const savePrivileges = async () => {
    if (!editingMember) return;
    setSavingPerms(true);
    setError('');
    setSuccess('');
    try {
      const id = editingMember._id || editingMember.id;
      await adminsApi.update(id, { permissions: editingPerms });
      setSuccess(`Updated privileges for ${editingMember.name}.`);
      setEditingMember(null);
      load();
    } catch (err) {
      setError(err?.message || 'Failed to update privileges.');
    } finally {
      setSavingPerms(false);
    }
  };

  const toggleRole = async (admin) => {
    const id = admin._id || admin.id;
    const nextRole = admin.role === 'super_admin' ? 'moderator' : 'super_admin';
    try {
      await adminsApi.update(id, { role: nextRole });
      load();
    } catch (err) {
      setError(err?.message || 'Failed to update role.');
    }
  };

  const toggleStatus = async (admin) => {
    const id = admin._id || admin.id;
    const nextStatus = admin.status === 'active' ? 'disabled' : 'active';
    try {
      await adminsApi.update(id, { status: nextStatus });
      load();
    } catch (err) {
      setError(err?.message || 'Failed to update status.');
    }
  };

  const removeAdmin = async (admin) => {
    const id = admin._id || admin.id;
    if (!window.confirm(`Remove ${admin.name} from the admin panel?`)) return;
    try {
      await adminsApi.remove(id);
      load();
    } catch (err) {
      setError(err?.message || 'Failed to remove admin.');
    }
  };

  const renderPermissionGrid = (perms, onChange) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {PERMISSION_LIST.map((perm) => {
        const checked = Boolean(perms[perm.key]);
        return (
          <label
            key={perm.key}
            className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
              checked
                ? 'bg-[#FFF4F0] border-[#FBCFC1]'
                : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100/70'
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => onChange({ ...perms, [perm.key]: e.target.checked })}
              className="mt-0.5 w-4 h-4 accent-[#5A1317] shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-900">{perm.label}</p>
              <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">{perm.description}</p>
            </div>
          </label>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">Admins &amp; Moderators</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Super Admin only: create staff accounts and grant or revoke exact privileges for each Moderator.
        </p>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-4 py-3 rounded-xl">
          {success}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        autoComplete="off"
        className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 font-bold text-sm text-zinc-900">
          <UserPlus className="w-4 h-4 text-[#C52726]" />
          <span>Add Staff Account</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            required
            name="staff_name"
            autoComplete="off"
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-[#E94057]"
          />
          <input
            required
            type="email"
            name="staff_email"
            autoComplete="new-email"
            placeholder="moderator@viraag.app"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-[#E94057]"
          />
          <input
            required
            type="password"
            name="staff_password"
            autoComplete="new-password"
            minLength={6}
            placeholder="Temp Password (6+)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-[#E94057]"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-zinc-200 text-sm bg-white focus:outline-none focus:border-[#E94057]"
          >
            <option value="moderator">Moderator</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl brand-gradient text-white text-sm font-bold hover:opacity-95 cursor-pointer"
          >
            Add Member
          </button>
        </div>

        {form.role === 'moderator' ? (
          <div className="pt-3 border-t border-zinc-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                Assign Moderator Privileges ({countEnabledPermissions(form.permissions)} / {PERMISSION_LIST.length})
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, permissions: { ...ALL_TRUE_PERMISSIONS } })}
                  className="text-xs font-semibold text-[#C52726] hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-zinc-300">|</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, permissions: { ...DEFAULT_MODERATOR_PERMISSIONS } })
                  }
                  className="text-xs font-semibold text-zinc-500 hover:underline cursor-pointer"
                >
                  Reset Defaults
                </button>
              </div>
            </div>
            {renderPermissionGrid(form.permissions, (next) =>
              setForm({ ...form, permissions: next })
            )}
          </div>
        ) : (
          <p className="text-xs text-zinc-500 pt-1">
            Super Admins automatically have all privileges including managing staff and settings.
          </p>
        )}
      </form>

      <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Name / Email</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Privileges</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Last Login</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-400">
                    Loading staff accounts...
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-400">
                    No staff accounts loaded.
                  </td>
                </tr>
              ) : (
                admins.map((admin) => {
                  const id = admin._id || admin.id;
                  const permCount = countEnabledPermissions(admin.permissions);
                  return (
                    <tr key={id} className="hover:bg-zinc-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-zinc-900">{admin.name}</p>
                        <p className="text-xs text-zinc-500">{admin.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge value={admin.role} />
                      </td>
                      <td className="px-5 py-4">
                        {admin.role === 'super_admin' ? (
                          <span className="text-xs font-semibold text-zinc-700">Full Access (All)</span>
                        ) : (
                          <button
                            onClick={() => openPrivilegeModal(admin)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>
                              {permCount} / {PERMISSION_LIST.length} privileges
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge value={admin.status || 'active'} />
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-500">
                        {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {admin.role === 'moderator' ? (
                            <button
                              title="Edit privileges"
                              onClick={() => openPrivilegeModal(admin)}
                              className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
                            >
                              Privileges
                            </button>
                          ) : null}
                          <button
                            onClick={() => toggleRole(admin)}
                            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold hover:bg-zinc-100 cursor-pointer"
                          >
                            Switch Role
                          </button>
                          <button
                            title={admin.status === 'active' ? 'Disable' : 'Activate'}
                            onClick={() => toggleStatus(admin)}
                            className="p-2 rounded-lg border border-zinc-200 hover:bg-amber-50 hover:text-amber-600 cursor-pointer"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            title="Remove"
                            onClick={() => removeAdmin(admin)}
                            className="p-2 rounded-lg border border-zinc-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Manage Privileges Modal */}
      {editingMember ? (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-zinc-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Manage Privileges — {editingMember.name}
                </h2>
                <p className="text-xs text-zinc-500">{editingMember.email}</p>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {countEnabledPermissions(editingPerms)} / {PERMISSION_LIST.length} enabled
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingPerms({ ...ALL_TRUE_PERMISSIONS })}
                    className="text-xs font-semibold text-[#C52726] hover:underline cursor-pointer"
                  >
                    Allow All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const none = {};
                      PERMISSION_LIST.forEach((p) => {
                        none[p.key] = false;
                      });
                      setEditingPerms(none);
                    }}
                    className="text-xs font-semibold text-zinc-500 hover:underline cursor-pointer"
                  >
                    Revoke All
                  </button>
                </div>
              </div>

              {renderPermissionGrid(editingPerms, setEditingPerms)}
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 bg-zinc-50 border-t border-zinc-100">
              <button
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={savePrivileges}
                disabled={savingPerms}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl brand-gradient text-white text-sm font-bold hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{savingPerms ? 'Saving...' : 'Save Privileges'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
