'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Trash2,
  Flag,
  MapPin,
  Phone,
  Mail,
  X,
  Eye,
  Pencil,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usersApi } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

function getInitials(name) {
  return String(name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export default function UsersPage() {
  const { isSuperAdmin, can } = useAuth();
  const canViewUsers = can('viewUsers');
  const canVerify = can('verifyUsers');
  const canFlag = can('flagUsers');
  const canBlock = can('blockUsers');
  const canDelete = can('deleteUsers');

  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.list({ q: query, status: statusFilter });
      const list = res?.data?.users || res?.users || res?.data || [];
      setUsers(list);
      setSelectedUser((prev) => {
        if (!prev) return null;
        const pid = prev._id || prev.id;
        return list.find((u) => (u._id || u.id) === pid) || null;
      });
    } catch (err) {
      setMessage(err?.message || 'Could not fetch users from backend.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    if (canViewUsers) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [canViewUsers, loadData]);

  if (!canViewUsers) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <Ban className="w-12 h-12 text-[#E94057] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-zinc-900">Privilege Required</h2>
        <p className="text-sm text-zinc-500 mt-2">
          You do not have the <strong>View App Users</strong> privilege. Ask a Super Admin to grant it.
        </p>
      </div>
    );
  }

  const updateUser = async (id, patch, successText) => {
    setMessage('');
    try {
      await usersApi.update(id, patch);
      setMessage(successText);
      loadData();
    } catch (err) {
      setMessage(err?.message || 'Could not update user.');
    }
  };

  const deleteUser = async (user) => {
    const id = user._id || user.id;
    if (!window.confirm(`Permanently delete ${user.name}? This cannot be undone.`)) return;
    setMessage('');
    try {
      await usersApi.remove(id);
      setMessage(`Deleted ${user.name}.`);
      setSelectedUser(null);
      loadData();
    } catch (err) {
      setMessage(err?.message || 'Could not delete user.');
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setEditForm({
      name: user.name === 'Unnamed User' ? '' : user.name || '',
      age: user.age && user.age !== '—' ? String(user.age) : '',
      gender: ['Male', 'Female', 'Other'].includes(user.gender) ? user.gender : 'Male',
      mobile: user.mobile || '',
      email: user.email || '',
      location:
        user.location && user.location !== '—'
          ? user.location
          : user.city && user.city !== '—'
            ? user.city
            : '',
      lookingFor: user.lookingFor || '',
      sexual_orientation: user.sexual_orientation || '',
      status: user.status || 'active',
      isVerified: Boolean(user.isVerified ?? user.is_verified),
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setMessage('');
    try {
      const id = editingUser._id || editingUser.id;
      const payload = {
        name: editForm.name,
        email: editForm.email,
        mobile: editForm.mobile,
        age: editForm.age ? Number(editForm.age) : undefined,
        gender: editForm.gender,
        location: editForm.location,
        lookingFor: editForm.lookingFor,
        sexual_orientation: editForm.sexual_orientation,
        status: editForm.status,
        isVerified: Boolean(editForm.isVerified),
      };
      await usersApi.update(id, payload);
      setMessage(`Updated user data for ${editForm.name || editingUser.name}.`);
      setEditingUser(null);
      loadData();
    } catch (err) {
      setMessage(err?.message || 'Could not update user data.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      {message ? (
        <div className="bg-zinc-950 text-white text-xs font-semibold px-4 py-3 rounded-2xl flex justify-between items-center shadow-lg">
          <span>{message}</span>
          <button
            onClick={() => setMessage('')}
            className="text-zinc-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Filter Toolbar */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between shadow-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, city, mobile, or user ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E94057]/20 focus:border-[#E94057] transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'active', 'flagged', 'suspended'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize border transition cursor-pointer ${
                statusFilter === st
                  ? 'brand-gradient text-white border-transparent shadow-sm shadow-rose-500/20'
                  : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
              }`}
            >
              {st === 'suspended' ? 'Blocked' : st}
            </button>
          ))}
          <span className="ml-1 text-xs font-semibold text-zinc-400 tabular-nums">
            {users.length} users
          </span>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-3.5">Profile</th>
                <th className="px-5 py-3.5">Contact &amp; Location</th>
                <th className="px-5 py-3.5">Verification</th>
                <th className="px-5 py-3.5">Reports</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-400 text-sm">
                    Loading user directory...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-zinc-400 text-sm">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const id = user._id || user.id;
                  const verified = Boolean(user.isVerified ?? user.is_verified);
                  return (
                    <tr
                      key={id}
                      className="hover:bg-rose-50/30 transition-colors cursor-pointer"
                      onClick={() => setSelectedUser(user)}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {user.profile_url_1 ? (
                            <img
                              src={user.profile_url_1}
                              alt={user.name}
                              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-zinc-100 bg-zinc-100 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-2xl brand-gradient text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                              {getInitials(user.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-900 flex items-center gap-1.5">
                              <span className="truncate">{user.name}</span>
                              {user.age && user.age !== '—' ? (
                                <span className="font-medium text-zinc-400">{user.age}</span>
                              ) : null}
                            </p>
                            <p className="text-xs text-zinc-400 truncate">
                              {user.gender} · {id.slice(-8)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <p className="text-xs font-semibold text-zinc-800 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                          {user.city || user.location || '—'}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-zinc-400" />
                          {user.mobile || '—'}
                        </p>
                      </td>

                      <td className="px-5 py-3.5">
                        {verified ? (
                          <StatusBadge value="verified" />
                        ) : (
                          <span className="text-xs text-zinc-400 font-medium capitalize">
                            {user.verification_status || 'unverified'}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                            (user.reportsCount || 0) > 0
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-zinc-100 text-zinc-500'
                          }`}
                        >
                          {user.reportsCount ?? 0}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <StatusBadge value={user.status || 'active'} />
                      </td>

                      <td
                        className="px-5 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Inspect profile"
                            onClick={() => setSelectedUser(user)}
                            className="p-2 rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isSuperAdmin ? (
                            <button
                              title="Edit user data"
                              onClick={() => openEditModal(user)}
                              className="p-2 rounded-xl border border-[#FBCFC1] bg-[#FFF4F0] text-[#5A1317] hover:bg-[#FDE4DC] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          ) : null}
                          {canVerify ? (
                            <button
                              title={verified ? 'Remove verification' : 'Verify user'}
                              onClick={() =>
                                updateUser(
                                  id,
                                  { is_verified: !verified, isVerified: !verified },
                                  `${user.name} ${!verified ? 'verified' : 'unverified'}.`
                                )
                              }
                              className="p-2 rounded-xl border border-zinc-200 text-zinc-600 hover:bg-sky-50 hover:text-sky-600 hover:border-sky-200 cursor-pointer"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          ) : null}
                          {canBlock ? (
                            user.status === 'suspended' ? (
                              <button
                                title="Unblock user"
                                onClick={() =>
                                  updateUser(id, { status: 'active' }, `${user.name} unblocked.`)
                                }
                                className="p-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                title="Block / Suspend user"
                                onClick={() =>
                                  updateUser(id, { status: 'suspended' }, `${user.name} blocked.`)
                                }
                                className="p-2 rounded-xl border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )
                          ) : null}
                          {canDelete ? (
                            <button
                              title="Delete permanently"
                              onClick={() => deleteUser(user)}
                              className="p-2 rounded-xl border border-zinc-200 text-zinc-500 hover:bg-red-600 hover:text-white hover:border-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Slide-over Profile Inspector Drawer */}
      {selectedUser ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setSelectedUser(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-hidden">
            <div className="relative h-64 bg-zinc-900 shrink-0">
              {selectedUser.profile_url_1 ? (
                <img
                  src={selectedUser.profile_url_1}
                  alt={selectedUser.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full brand-gradient flex items-center justify-center text-white text-5xl font-black">
                  {getInitials(selectedUser.name)}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <button
                onClick={() => setSelectedUser(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/50 text-white hover:bg-black/75 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="flex items-center gap-2">
                  <h3 className="text-2xl font-black">
                    {selectedUser.name}
                    {selectedUser.age && selectedUser.age !== '—' ? `, ${selectedUser.age}` : ''}
                  </h3>
                  {Boolean(selectedUser.isVerified ?? selectedUser.is_verified) ? (
                    <ShieldCheck className="w-5 h-5 text-sky-400" />
                  ) : null}
                </div>
                <p className="text-xs text-white/80 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedUser.city || selectedUser.location || 'Location not set'}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex items-center gap-2">
                <StatusBadge value={selectedUser.status || 'active'} />
                {Boolean(selectedUser.isVerified ?? selectedUser.is_verified) ? (
                  <StatusBadge value="verified" />
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-3.5">
                  <p className="text-[11px] font-bold uppercase text-zinc-400">Reports / Blocks</p>
                  <p className="text-xl font-black text-zinc-900 mt-1">
                    {selectedUser.reportsCount ?? 0}
                  </p>
                </div>
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-3.5">
                  <p className="text-[11px] font-bold uppercase text-zinc-400">Gender</p>
                  <p className="text-base font-bold text-zinc-900 mt-1.5">
                    {selectedUser.gender || '—'}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-zinc-700">
                  <Phone className="w-4 h-4 text-zinc-400" />
                  <span>{selectedUser.mobile || 'No phone'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-zinc-700">
                  <Mail className="w-4 h-4 text-zinc-400" />
                  <span>{selectedUser.email || 'No email'}</span>
                </div>
                <p className="text-xs text-zinc-400 pt-1">
                  Joined:{' '}
                  {selectedUser.created_at
                    ? new Date(selectedUser.created_at).toLocaleString()
                    : '—'}
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-zinc-100 bg-zinc-50 space-y-2.5">
              {isSuperAdmin ? (
                <button
                  onClick={() => openEditModal(selectedUser)}
                  className="w-full py-2.5 rounded-xl brand-gradient text-white text-xs font-bold hover:opacity-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Pencil className="w-4 h-4" /> Edit User Data
                </button>
              ) : null}
              <div className="grid grid-cols-2 gap-2.5">
                {canVerify ? (
                  <button
                    onClick={() => {
                      const id = selectedUser._id || selectedUser.id;
                      const next = !Boolean(selectedUser.isVerified ?? selectedUser.is_verified);
                      updateUser(
                        id,
                        { is_verified: next, isVerified: next },
                        `${selectedUser.name} ${next ? 'verified' : 'unverified'}.`
                      );
                    }}
                    className="py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {Boolean(selectedUser.isVerified ?? selectedUser.is_verified)
                      ? 'Unverify'
                      : 'Verify Profile'}
                  </button>
                ) : null}

                {canFlag ? (
                  <button
                    onClick={() =>
                      updateUser(
                        selectedUser._id || selectedUser.id,
                        { status: 'flagged' },
                        `${selectedUser.name} flagged.`
                      )
                    }
                    className="py-2.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Flag className="w-4 h-4" />
                    Flag Profile
                  </button>
                ) : null}
              </div>

              {canBlock ? (
                <button
                  onClick={() => {
                    const id = selectedUser._id || selectedUser.id;
                    const unblock = selectedUser.status === 'suspended';
                    updateUser(
                      id,
                      { status: unblock ? 'active' : 'suspended' },
                      `${selectedUser.name} ${unblock ? 'unblocked' : 'blocked'}.`
                    );
                  }}
                  className={`w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                    selectedUser.status === 'suspended'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {selectedUser.status === 'suspended' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Unblock / Reactivate User
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4" /> Block / Suspend User
                    </>
                  )}
                </button>
              ) : null}

              {canDelete ? (
                <button
                  onClick={() => deleteUser(selectedUser)}
                  className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" /> Delete Account Permanently
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Edit User Data Modal (Super Admin only) */}
      {editingUser ? (
        <div className="fixed inset-0 z-[60] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden border border-[#EFE1DC]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE1DC]">
              <div>
                <h2 className="text-lg font-extrabold text-[#2B1418]">Edit User Data</h2>
                <p className="text-xs text-[#7A5C61]">
                  ID: {editingUser._id || editingUser.id}
                </p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="p-2 rounded-xl hover:bg-[#FFF4F0] text-[#7A5C61] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Full Name
                  </label>
                  <input
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Age (18+)
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={120}
                    value={editForm.age}
                    onChange={(e) => setEditForm({ ...editForm, age: e.target.value })}
                    placeholder="25"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Gender
                  </label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm bg-white focus:outline-none focus:border-[#C52726]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Mobile Number
                  </label>
                  <input
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    placeholder="user@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Account Status
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm bg-white focus:outline-none focus:border-[#C52726]"
                  >
                    <option value="active">Active</option>
                    <option value="flagged">Flagged</option>
                    <option value="suspended">Blocked / Suspended</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Location / City
                  </label>
                  <input
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    placeholder="City, State"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Looking For
                  </label>
                  <input
                    value={editForm.lookingFor}
                    onChange={(e) => setEditForm({ ...editForm, lookingFor: e.target.value })}
                    placeholder="Relationship, Friendship..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#7A5C61] mb-1">
                    Sexual Orientation
                  </label>
                  <input
                    value={editForm.sexual_orientation}
                    onChange={(e) =>
                      setEditForm({ ...editForm, sexual_orientation: e.target.value })
                    }
                    placeholder="Straight, etc."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EFE1DC] text-sm focus:outline-none focus:border-[#C52726]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFF4F0] border border-[#FBCFC1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editForm.isVerified)}
                  onChange={(e) => setEditForm({ ...editForm, isVerified: e.target.checked })}
                  className="w-4 h-4 accent-[#5A1317]"
                />
                <span className="text-sm font-semibold text-[#2B1418]">
                  Mark profile as Verified
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE1DC]">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#EFE1DC] text-xs font-bold text-[#7A5C61] hover:bg-[#FDF9F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl brand-gradient text-white text-xs font-bold shadow-[0_6px_15px_rgba(90,19,23,0.22)] hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
