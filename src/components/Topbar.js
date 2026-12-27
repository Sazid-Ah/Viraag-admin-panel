'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Menu, Bell, ShieldCheck, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import StatusBadge from './StatusBadge';

const PAGE_META = {
  '/dashboard': { title: 'Command Center', subtitle: 'Platform health & trust metrics' },
  '/users': { title: 'User Directory', subtitle: 'Manage dating app profiles & status' },
  '/verifications': { title: 'Photo Verification', subtitle: 'Side-by-side selfie moderation queue' },
  '/reports': { title: 'Trust & Safety Reports', subtitle: 'Investigate flags, blocks & policy violations' },
  '/calls': { title: 'Agora Call Logs', subtitle: 'Real-time audio & video call records' },
  '/earnings': { title: 'Total Earnings & Revenue', subtitle: 'Subscription sales, daily trend & transactions' },
  '/packages': { title: 'Packages & Subscriptions', subtitle: 'Manage Basic, Standard & Premium pricing and features' },
  '/admins': { title: 'Admins & Moderators', subtitle: 'Team accounts & granular privileges' },
  '/settings': { title: 'Platform Settings', subtitle: 'Safety rules & global configuration' },
};

function getInitials(name) {
  return String(name || 'VA')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export default function Topbar({ admin, collapsed = false, onToggleCollapse, onOpenMenu }) {
  const pathname = usePathname();
  const matchedKey = Object.keys(PAGE_META).find(
    (k) => pathname === k || pathname.startsWith(`${k}/`)
  );
  const meta = PAGE_META[matchedKey] || { title: 'Viraag Console', subtitle: 'Admin workspace' };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#EFE1DC] px-4 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMenu}
          className="lg:hidden p-2 rounded-xl border border-[#EFE1DC] text-[#5A1317] hover:bg-[#FFF4F0] cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex w-9 h-9 rounded-xl border border-[#EFE1DC] bg-[#FDF9F7] text-[#5A1317] hover:bg-[#FFF4F0] hover:border-[#FBCFC1] items-center justify-center transition cursor-pointer shrink-0"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[#2B1418] tracking-tight truncate">
              {meta.title}
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF4F0] text-[#C52726] border border-[#FBCFC1] text-[10px] font-bold uppercase tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C52726] animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs text-[#7A5C61] truncate hidden sm:block">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          href="/verifications"
          title="Verification queue"
          className="hidden sm:inline-flex w-9 h-9 rounded-xl border border-[#EFE1DC] bg-[#FDF9F7] hover:bg-[#FFF4F0] hover:border-[#FBCFC1] text-[#5A1317] items-center justify-center transition"
        >
          <ShieldCheck className="w-4 h-4" />
        </Link>
        <Link
          href="/reports"
          title="Safety reports"
          className="inline-flex w-9 h-9 rounded-xl border border-[#EFE1DC] bg-[#FDF9F7] hover:bg-[#FFF4F0] hover:border-[#FBCFC1] text-[#5A1317] items-center justify-center transition relative"
        >
          <Bell className="w-4 h-4" />
        </Link>

        <div className="h-6 w-px bg-[#EFE1DC] hidden sm:block mx-1" />

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center justify-center shadow-[0_4px_12px_rgba(90,19,23,0.22)]">
            {getInitials(admin?.name)}
          </div>
          <div className="hidden md:block leading-tight">
            <p className="text-xs font-bold text-[#2B1418]">{admin?.name}</p>
            <div className="mt-0.5">
              <StatusBadge value={admin?.role} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
