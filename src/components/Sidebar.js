'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Flag,
  PhoneCall,
  Inbox,
  Crown,
  IndianRupee,
  UserCog,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import StatusBadge from './StatusBadge';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { href: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Trust & Safety',
    items: [
      { href: '/users', label: 'App Users', icon: Users, permission: 'viewUsers' },
      { href: '/verifications', label: 'Verifications', icon: ShieldCheck, permission: 'verifyUsers' },
      { href: '/reports', label: 'Reports & Blocks', icon: Flag, permission: 'viewReports' },
    ],
  },
  {
    title: 'Monetization',
    items: [
      { href: '/earnings', label: 'Total Earnings', icon: IndianRupee, permission: 'viewEarnings' },
      { href: '/packages', label: 'Packages & Plans', icon: Crown, permission: 'viewPackages' },
    ],
  },
  {
    title: 'Communications',
    items: [
      { href: '/calls', label: 'Call Logs', icon: PhoneCall, permission: 'viewCalls' },
      { href: '/leads', label: 'Website Leads', icon: Inbox, permission: 'viewUsers' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { href: '/admins', label: 'Admins & Mods', icon: UserCog, superAdminOnly: true },
      { href: '/settings', label: 'Settings', icon: Settings, permission: 'viewSettings' },
    ],
  },
];

function getInitials(name) {
  return String(name || 'VA')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export default function Sidebar({ admin, open = false, collapsed = false, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, isSuperAdmin, can } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const renderContent = (isCollapsed = false) => (
    <aside
      className={`${
        isCollapsed ? 'w-[78px]' : 'w-[260px]'
      } shrink-0 bg-white text-[#2B1418] flex flex-col h-full border-r border-[#EFE1DC] transition-[width] duration-200 ease-in-out`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-[#EFE1DC] ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <Link
          href="/dashboard"
          title="Viraag Console"
          className="flex items-center min-w-0 outline-none focus:outline-none focus-visible:outline-none"
          onClick={onClose}
        >
          {isCollapsed ? (
            <img
              src="/icon.png"
              alt="Viraag"
              className="w-10 h-10 rounded-xl object-contain select-none"
            />
          ) : (
            <img
              src="/logo.png?v=2"
              alt="Viraag — The love key"
              className="h-10 w-auto max-w-[190px] object-contain select-none"
            />
          )}
        </Link>

        {!isCollapsed && onClose ? (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[#7A5C61] hover:text-[#5A1317] hover:bg-[#FFF4F0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Grouped Navigation */}
      <nav className={`flex-1 py-4 space-y-5 overflow-y-auto ${isCollapsed ? 'px-2.5' : 'px-3'}`}>
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => {
            if (item.superAdminOnly) return isSuperAdmin;
            if (item.permission) return can(item.permission);
            return true;
          });
          if (items.length === 0) return null;

          return (
            <div key={group.title}>
              {!isCollapsed ? (
                <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#68274B]/75">
                  {group.title}
                </p>
              ) : (
                <div className="mx-3 mb-2 border-t border-[#EFE1DC]" />
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const isActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCollapsed ? item.label : undefined}
                      onClick={onClose}
                      className={`group relative flex items-center rounded-2xl text-[13.5px] font-semibold transition-all outline-none focus:outline-none ${
                        isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3.5 py-2.5'
                      } ${
                        isActive
                          ? 'brand-gradient text-white shadow-[0_6px_16px_rgba(90,19,23,0.22)]'
                          : 'text-[#7A5C61] hover:text-[#5A1317] hover:bg-[#FFF4F0]'
                      }`}
                    >
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-white' : 'text-[#C52726]/80 group-hover:text-[#5A1317]'
                        }`}
                      />
                      {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className={`border-t border-[#EFE1DC] space-y-2.5 ${isCollapsed ? 'p-2.5' : 'p-3.5'}`}>
        {isCollapsed ? (
          <div
            title={`${admin?.name} (${admin?.role === 'super_admin' ? 'Super Admin' : 'Moderator'})`}
            className="w-10 h-10 mx-auto rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center justify-center"
          >
            {getInitials(admin?.name)}
          </div>
        ) : (
          <div className="brand-peach-surface border border-[#FBCFC1] rounded-2xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl brand-gradient text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              {getInitials(admin?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#2B1418] truncate">{admin?.name}</p>
              <p className="text-[11px] text-[#7A5C61] truncate mb-1.5">{admin?.email}</p>
              <StatusBadge value={admin?.role} />
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          title={isCollapsed ? 'Sign Out' : undefined}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#5A1317] hover:bg-[#FFF4F0] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed ? <span>Sign Out</span> : null}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex h-screen sticky top-0">{renderContent(collapsed)}</div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
          <div className="relative z-10 h-full">{renderContent(false)}</div>
        </div>
      ) : null}
    </>
  );
}
