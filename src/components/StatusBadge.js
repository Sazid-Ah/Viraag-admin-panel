export default function StatusBadge({ value }) {
  const key = String(value || '').toLowerCase();

  const styles = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ended: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    verified: 'bg-sky-50 text-sky-700 border-sky-200',
    premium: 'bg-amber-50 text-amber-700 border-amber-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    open: 'bg-rose-50 text-rose-700 border-rose-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    refunded: 'bg-slate-100 text-slate-700 border-slate-200',
    flagged: 'bg-orange-50 text-orange-700 border-orange-200',
    high: 'bg-rose-50 text-rose-700 border-rose-200',
    low: 'bg-slate-100 text-slate-600 border-slate-200',
    suspended: 'bg-red-50 text-red-700 border-red-200',
    disabled: 'bg-red-50 text-red-700 border-red-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
    missed: 'bg-orange-50 text-orange-700 border-orange-200',
    dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
    super_admin: 'bg-gradient-to-r from-[#C52726] via-[#5A1317] to-[#68274B] text-white border-transparent',
    moderator: 'bg-[#FFF4F0] text-[#68274B] border-[#FBCFC1]',
  };

  const labelMap = {
    super_admin: 'Super Admin',
    moderator: 'Moderator',
  };

  const cls = styles[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = labelMap[key] || String(value || 'Unknown').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}
    >
      {label}
    </span>
  );
}
