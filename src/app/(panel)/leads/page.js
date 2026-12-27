'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Inbox,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { leadsApi } from '@/lib/api';

const STATUS_STYLES = {
  new: 'bg-[#FFF4F0] text-[#C52726] border-[#FBCFC1]',
  contacted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archived: 'bg-zinc-100 text-zinc-600 border-zinc-200',
};

const TYPE_LABELS = {
  download_link: 'App Link',
  early_access: 'Early Access',
  safety_inquiry: 'Safety / Data',
};

function csvCell(value) {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export default function WebsiteLeadsPage() {
  const { can, isSuperAdmin } = useAuth();
  const canView = can('viewUsers');

  const [leads, setLeads] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    newCount: 0,
    contactedCount: 0,
    archivedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const fetchLeads = useCallback(async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await leadsApi.list({
        q: q.trim(),
        status: statusFilter,
        type: typeFilter,
        limit: 100,
      });
      setLeads(res?.data?.leads || []);
      setSummary(
        res?.data?.summary || {
          total: 0,
          newCount: 0,
          contactedCount: 0,
          archivedCount: 0,
        },
      );
    } catch (err) {
      setError(err?.message || 'Could not load website leads.');
    } finally {
      setLoading(false);
    }
  }, [canView, q, statusFilter, typeFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchLeads, 220);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    setError('');
    try {
      await leadsApi.update(id, { status: nextStatus });
      await fetchLeads();
    } catch (err) {
      setError(err?.message || 'Could not update lead status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Delete saved lead ${lead.referenceCode} (${lead.contact})?`)) {
      return;
    }
    setBusyId(lead._id);
    setError('');
    try {
      await leadsApi.remove(lead._id);
      await fetchLeads();
    } catch (err) {
      setError(err?.message || 'Could not delete lead.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Reference',
      'Name',
      'Contact',
      'Contact Type',
      'Inquiry Type',
      'Status',
      'Consent',
      'Submissions',
      'Message',
      'Last Submitted',
    ];
    const rows = leads.map((l) => [
      csvCell(l.referenceCode),
      csvCell(l.name),
      csvCell(l.contact),
      csvCell(l.contactType),
      csvCell(TYPE_LABELS[l.inquiryType] || l.inquiryType),
      csvCell(l.status),
      csvCell(l.consentGiven ? 'Yes' : 'No'),
      csvCell(l.submissionCount || 1),
      csvCell(l.message),
      csvCell(l.lastSubmittedAt ? new Date(l.lastSubmittedAt).toISOString() : ''),
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `viraag-website-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!canView) {
    return (
      <div className="bg-white border border-[#EFE1DC] rounded-2xl p-10 text-center max-w-lg mx-auto mt-16">
        <Inbox className="w-12 h-12 text-[#C52726] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-[#2B1418]">Privilege Required</h2>
        <p className="text-sm text-[#7A5C61] mt-2">
          You do not have permission to view website leads.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2B1418] tracking-tight">
            Website Leads &amp; Inquiries
          </h1>
          <p className="text-sm text-[#7A5C61] mt-1">
            Every signup, download-link request, and safety/privacy inquiry saved from viraag.com.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchLeads}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#EFE1DC] text-xs font-bold text-[#5A1317] hover:bg-[#FFF4F0] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            onClick={handleExportCsv}
            disabled={leads.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl brand-gradient text-white text-xs font-bold shadow-[0_6px_16px_rgba(90,19,23,0.2)] disabled:opacity-50 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Saved', value: summary.total, accent: 'text-[#5A1317]' },
          { label: 'New Requests', value: summary.newCount, accent: 'text-[#C52726]' },
          { label: 'Contacted', value: summary.contactedCount, accent: 'text-emerald-700' },
          { label: 'Archived', value: summary.archivedCount, accent: 'text-zinc-600' },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white border border-[#EFE1DC] rounded-2xl p-5 shadow-xs"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7A5C61]">
              {card.label}
            </p>
            <p className={`text-3xl font-black mt-2 ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#EFE1DC] rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#7A5C61] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, phone, or ref code..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FDF9F7] border border-[#EFE1DC] text-sm text-[#2B1418] focus:outline-none focus:border-[#C52726]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {['all', 'new', 'contacted', 'archived'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                statusFilter === st
                  ? 'brand-gradient text-white'
                  : 'bg-[#FDF9F7] text-[#7A5C61] border border-[#EFE1DC] hover:bg-[#FFF4F0]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-[#FDF9F7] border border-[#EFE1DC] text-xs font-bold text-[#2B1418] focus:outline-none focus:border-[#C52726]"
        >
          <option value="all">All Types</option>
          <option value="download_link">App Link</option>
          <option value="early_access">Early Access</option>
          <option value="safety_inquiry">Safety / Data</option>
        </select>
      </div>

      {error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      ) : null}

      {/* Table */}
      <div className="bg-white border border-[#EFE1DC] rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FDF9F7] border-b border-[#EFE1DC] text-[11px] font-bold uppercase tracking-wider text-[#7A5C61]">
              <tr>
                <th className="px-5 py-3.5">Ref &amp; Name</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Type &amp; Message</th>
                <th className="px-5 py-3.5">Consent</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Saved At</th>
                {isSuperAdmin ? <th className="px-5 py-3.5 text-right">Action</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F6ECE8]">
              {loading ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 7 : 6} className="px-5 py-12 text-center text-[#7A5C61]">
                    Loading saved website leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 7 : 6} className="px-5 py-12 text-center text-[#7A5C61]">
                    No website submissions yet. Submissions from viraag.com will appear here automatically.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-[#FFF9F7] align-top">
                    <td className="px-5 py-4">
                      <div className="font-bold text-[#2B1418]">
                        {lead.name || 'Website Visitor'}
                      </div>
                      <div className="text-[11px] font-mono text-[#68274B] mt-0.5">
                        {lead.referenceCode}
                        {lead.submissionCount > 1 ? ` · ×${lead.submissionCount}` : ''}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#2B1418]">
                        {lead.contactType === 'email' ? (
                          <Mail className="w-3.5 h-3.5 text-[#C52726]" />
                        ) : (
                          <Phone className="w-3.5 h-3.5 text-[#68274B]" />
                        )}
                        {lead.contact}
                      </span>
                    </td>

                    <td className="px-5 py-4 max-w-[280px]">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF4F0] text-[#5A1317] border border-[#FBCFC1]">
                        {TYPE_LABELS[lead.inquiryType] || lead.inquiryType}
                      </span>
                      {lead.message ? (
                        <p className="text-xs text-[#7A5C61] mt-1.5 whitespace-pre-line line-clamp-3">
                          {lead.message}
                        </p>
                      ) : null}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {lead.consentGiven ? 'Granted' : '—'}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={lead.status}
                        disabled={busyId === lead._id}
                        onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border outline-none cursor-pointer ${
                          STATUS_STYLES[lead.status] || STATUS_STYLES.new
                        }`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="archived">Archived</option>
                      </select>
                      {lead.handledBy ? (
                        <div className="text-[10px] text-[#7A5C61] mt-1 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> {lead.handledBy}
                        </div>
                      ) : null}
                    </td>

                    <td className="px-5 py-4 text-xs text-[#7A5C61] whitespace-nowrap">
                      {lead.lastSubmittedAt
                        ? new Date(lead.lastSubmittedAt).toLocaleString()
                        : '—'}
                    </td>

                    {isSuperAdmin ? (
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => handleDelete(lead)}
                          disabled={busyId === lead._id}
                          title="Delete lead"
                          className="p-2 rounded-xl text-[#7A5C61] hover:text-[#C52726] hover:bg-[#FFF4F0] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
