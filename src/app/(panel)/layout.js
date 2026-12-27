'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export default function PanelLayout({ children }) {
  const { admin, loading } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem('viraag_sidebar_collapsed') === '1') {
        setCollapsed(true);
      }
    } catch {}
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('viraag_sidebar_collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!loading && !admin) {
      router.replace('/login');
    }
  }, [admin, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF9F7]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#C52726] border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-[#7A5C61]">Loading Viraag Console...</p>
        </div>
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="flex min-h-screen bg-[#FDF9F7]">
      <Sidebar
        admin={admin}
        open={mobileOpen}
        collapsed={collapsed}
        onClose={() => setMobileOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          admin={admin}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 overflow-x-hidden">
          <div className="max-w-[1400px] mx-auto px-4 py-6 lg:px-8 lg:py-7">{children}</div>
        </main>
      </div>
    </div>
  );
}
