'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck, Users, PhoneCall, Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { admin, loading: authLoading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && admin) {
      router.replace('/dashboard');
    }
  }, [admin, authLoading, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace('/dashboard');
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FDF9F7]">
      {/* Left Brand Showcase (Viraag Mobile App Gradient) */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 overflow-hidden brand-gradient text-white">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/10" />
        <div className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-white/10" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white rounded-2xl px-5 py-3 shadow-lg shadow-black/10">
            <img
              src="/logo.png?v=2"
              alt="Viraag — The love key"
              className="h-12 w-auto object-contain"
            />
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white">
            Internal Operations Portal
          </span>
          <h2 className="text-4xl font-black text-white leading-[1.12] tracking-tight">
            Keep every match safe, verified, and real.
          </h2>
          <p className="text-sm text-white/90 leading-relaxed">
            Built for Viraag Super Admins and Moderators to manage profiles, review selfie verifications, act on reports, and control granular moderator privileges.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            {[
              { icon: ShieldCheck, text: 'Side-by-side photo verification moderation' },
              { icon: Users, text: 'Role-based privileges for every Moderator' },
              { icon: PhoneCall, text: 'Live Agora audio & video call oversight' },
            ].map((feat) => (
              <div
                key={feat.text}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/15 border border-white/20"
              >
                <feat.icon className="w-4 h-4 text-white shrink-0" />
                <span className="text-xs font-semibold text-white">{feat.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/75">
          © 2026 Viraag India Pvt Ltd. · Authorized staff only.
        </p>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex items-center justify-center bg-[#FDF9F7] px-6 py-12">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <img
              src="/logo.png?v=2"
              alt="Viraag — The love key"
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="bg-white rounded-3xl border border-[#EFE1DC] shadow-[0_12px_36px_rgba(233,64,87,0.08)] p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold text-[#2B1418] tracking-tight">Sign in</h2>
              <p className="text-sm text-[#7A5C61] mt-1">
                Enter your Super Admin or Moderator credentials
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div className="bg-[#FFF4F0] border border-[#FBCFC1] text-[#5A1317] text-xs font-medium px-4 py-3 rounded-xl">
                  {error}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#7A5C61] mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@viraag.app"
                  className="w-full px-4 py-3 rounded-xl border border-[#EFE1DC] bg-[#FDF9F7] text-sm text-[#2B1418] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E94057]/25 focus:border-[#C52726] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#7A5C61] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border border-[#EFE1DC] bg-[#FDF9F7] text-sm text-[#2B1418] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E94057]/25 focus:border-[#C52726] transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 mt-2 rounded-2xl brand-gradient text-white font-bold text-sm shadow-[0_8px_20px_rgba(233,64,87,0.28)] hover:opacity-95 transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>{loading ? 'Authenticating...' : 'Continue to Console'}</span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#EFE1DC] flex items-center justify-between text-[11px] text-[#7A5C61]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]" />
                Protected JWT Session
              </span>
              <span className="truncate max-w-[200px]" title={API_BASE_URL}>
                {API_BASE_URL.replace(/^https?:\/\//, '')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
