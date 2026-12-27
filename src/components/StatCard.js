export default function StatCard({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  accent = 'rose',
}) {
  const accentMap = {
    rose: {
      icon: 'bg-[#FFF4F0] text-[#C52726] ring-1 ring-[#FBCFC1]',
      bar: 'from-[#C52726] via-[#5A1317] to-[#68274B]',
      badge: 'bg-[#FFF4F0] text-[#5A1317]',
    },
    emerald: {
      icon: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
      bar: 'from-[#5A1317] to-[#68274B]',
      badge: 'bg-emerald-50 text-emerald-700',
    },
    amber: {
      icon: 'bg-[#FFF4F0] text-[#68274B] ring-1 ring-[#FBCFC1]',
      bar: 'from-[#C52726] to-[#FBCFC1]',
      badge: 'bg-[#FFF4F0] text-[#68274B]',
    },
    indigo: {
      icon: 'bg-[#F8EEF3] text-[#68274B] ring-1 ring-[#E4C6D6]',
      bar: 'from-[#68274B] to-[#5A1317]',
      badge: 'bg-[#F8EEF3] text-[#68274B]',
    },
    sky: {
      icon: 'bg-[#FFF4F0] text-[#5A1317] ring-1 ring-[#FBCFC1]',
      bar: 'from-[#5A1317] to-[#C52726]',
      badge: 'bg-[#FFF4F0] text-[#5A1317]',
    },
  };

  const palette = accentMap[accent] || accentMap.rose;

  return (
    <div className="group relative bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_28px_rgba(17,24,39,0.06)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden">
      <div className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${palette.bar} opacity-90`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{title}</p>
          <p className="mt-2.5 text-3xl font-extrabold text-zinc-900 tracking-tight tabular-nums">
            {value}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {badge ? (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${palette.badge}`}>
                {badge}
              </span>
            ) : null}
            {subtitle ? <span className="text-xs text-zinc-500 truncate">{subtitle}</span> : null}
          </div>
        </div>
        {Icon ? (
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${palette.icon}`}>
            <Icon className="w-5 h-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
