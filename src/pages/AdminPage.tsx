import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';

interface WaitlistRow {
  id: string;
  email: string;
  product_url: string | null;
  goal: string | null;
  source: string | null;
  created_at: string;
}

interface ContactRow {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

export function AdminPage({ onNavigateHome }: { onNavigateHome: () => void }) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Data state
  const [waitlist, setWaitlist] = useState<WaitlistRow[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [activeTab, setActiveTab] = useState<'waitlist' | 'contacts'>('waitlist');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin', { credentials: 'same-origin' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setWaitlist(Array.isArray(data.waitlist) ? data.waitlist : []);
      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      setAuthenticated(true);
    } finally {
      setCheckingAuth(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || loggingIn) return;
    setLoggingIn(true);
    setAuthError('');

    try {
      const res = await fetch('/api/admin?action=login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      await loadData();
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin?action=logout', {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => {});
    setAuthenticated(false);
    setWaitlist([]);
    setContacts([]);
  };

  const handleDelete = async (table: 'waitlist' | 'contact_messages', id: string) => {
    if (!window.confirm('Permanently delete this record from Supabase?')) return;
    setDeletingId(id);
    try {
      const res = await fetch('/api/admin', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table, id }),
      });
      if (res.ok) {
        if (table === 'waitlist') {
          setWaitlist((prev) => prev.filter((r) => r.id !== id));
        } else {
          setContacts((prev) => prev.filter((r) => r.id !== id));
        }
      }
    } finally {
      setDeletingId(null);
    }
  };

  const exportWaitlistCsv = () => {
    const header = ['email', 'product_url', 'goal', 'source', 'created_at'];
    const escape = (v: string | null) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = waitlist.map((r) =>
      [r.email, r.product_url, r.goal, r.source, r.created_at].map(escape).join(','),
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `norva-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredWaitlist = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return waitlist;
    return waitlist.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.product_url || '').toLowerCase().includes(q) ||
        (r.goal || '').toLowerCase().includes(q),
    );
  }, [waitlist, query]);

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  const withUrlCount = waitlist.filter((r) => Boolean(r.product_url)).length;
  const withGoalCount = waitlist.filter((r) => Boolean(r.goal)).length;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  if (checkingAuth) {
    return (
      <section className="relative z-10 flex min-h-[75vh] items-center justify-center px-5 pt-24">
        <div className="liquid-glass-pill inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-[#5A5A66]">
          <Loader2 className="h-4 w-4 animate-spin text-[#7B5CF0]" />
          <span>Verifying session...</span>
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="relative z-10 flex min-h-[82vh] items-center justify-center px-5 pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="liquid-glass-card relative w-full max-w-[440px] overflow-hidden rounded-[32px] p-7 text-center sm:p-9"
        >
          <BorderBeam duration={6} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-black/[0.06] bg-white p-2.5 shadow-xs">
            <img src="/logo.png" alt="Norva" className="h-full w-full object-contain" />
          </div>

          <div className="liquid-glass-pill mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-[#7B5CF0]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Private Founder Console</span>
          </div>

          <h1 className="text-[28px] leading-tight font-medium tracking-tight text-[#17171C]">
            Sign in to{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Norva Admin</span>
          </h1>
          <p className="mt-2 text-[13.5px] text-[#5A5A66]">
            Protected by HttpOnly signed sessions &amp; brute-force lockout.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-3.5 text-left">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#5A5A66]">
                Admin Password
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-white/90 px-3.5 py-2.5 focus-within:border-[#7B5CF0]">
                <Lock className="h-4 w-4 shrink-0 text-[#8E8E98]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder="Enter ADMIN_PASSWORD"
                  className="w-full bg-transparent text-sm text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="cursor-pointer text-[#8E8E98] hover:text-[#17171C]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] px-5 py-3 text-sm font-medium text-white transition-all hover:bg-black disabled:opacity-60"
            >
              {loggingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Unlock Console</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-5 cursor-pointer text-xs font-medium text-[#8E8E98] hover:text-[#17171C]"
          >
            ← Back to meetnorva.com
          </button>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto max-w-[1200px] px-5 pt-24 pb-20 sm:px-6 md:pt-28">
      {/* Top Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="liquid-glass-pill mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Authenticated Session · HttpOnly</span>
          </div>
          <h1 className="text-[30px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[38px]">
            Norva{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Founder Console</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] transition-colors hover:bg-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportWaitlistCsv}
            disabled={waitlist.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] transition-colors hover:bg-white disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#7B5CF0]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-black"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Waitlist Signups', value: waitlist.length, icon: Users, accent: true },
          { label: 'With Product URL', value: withUrlCount, icon: Globe },
          { label: 'With Specified Goal', value: withGoalCount, icon: ShieldCheck },
          { label: 'Contact Messages', value: contacts.length, icon: MessageSquare },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`liquid-glass-card rounded-2xl p-5 ${
                stat.accent ? 'ring-1 ring-[#7B5CF0]/25' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5A5A66]">{stat.label}</span>
                <Icon className="h-4 w-4 text-[#7B5CF0]" />
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Panel */}
      <div className="liquid-glass-card relative overflow-hidden rounded-[28px] p-5 sm:p-7">
        <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        {/* Toolbar: Tabs + Search */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-black/[0.06] pb-5 sm:flex-row sm:items-center">
          <div className="inline-flex self-start rounded-full border border-black/[0.07] bg-[#FAF9F7] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('waitlist')}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === 'waitlist'
                  ? 'bg-white text-[#17171C] shadow-xs'
                  : 'text-[#5A5A66] hover:text-[#17171C]'
              }`}
            >
              Beta Waitlist ({waitlist.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contacts')}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:text-[13px] ${
                activeTab === 'contacts'
                  ? 'bg-white text-[#17171C] shadow-xs'
                  : 'text-[#5A5A66] hover:text-[#17171C]'
              }`}
            >
              Contact Messages ({contacts.length})
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/85 px-3.5 py-2 sm:w-72">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#8E8E98]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by email, URL, or goal..."
              className="w-full bg-transparent text-xs text-[#17171C] placeholder:text-[#8E8E98] focus:outline-none"
            />
          </div>
        </div>

        {/* WAITLIST TAB */}
        {activeTab === 'waitlist' && (
          <div className="space-y-3">
            {filteredWaitlist.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#8E8E98]">
                No waitlist signups match your filter yet.
              </p>
            ) : (
              filteredWaitlist.map((row) => (
                <div
                  key={row.id}
                  className="liquid-glass-stage flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${row.email}`}
                        className="truncate text-sm font-semibold text-[#17171C] hover:text-[#7B5CF0]"
                      >
                        {row.email}
                      </a>
                      {row.goal && (
                        <span className="rounded-full bg-[#7B5CF0]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#7B5CF0]">
                          {row.goal}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A5A66]">
                      {row.product_url ? (
                        <a
                          href={row.product_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#17171C] hover:text-[#7B5CF0]"
                        >
                          <Globe className="h-3 w-3" />
                          <span className="max-w-[240px] truncate">{row.product_url}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[#8E8E98]">No product URL</span>
                      )}
                      <span className="font-mono text-[11px] text-[#8E8E98]">
                        {formatDate(row.created_at)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === row.id}
                    onClick={() => handleDelete('waitlist', row.id)}
                    className="inline-flex cursor-pointer items-center gap-1 self-start rounded-full border border-black/[0.07] bg-white/80 px-3 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 sm:self-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* CONTACTS TAB */}
        {activeTab === 'contacts' && (
          <div className="space-y-3">
            {filteredContacts.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#8E8E98]">
                No contact messages yet.
              </p>
            ) : (
              filteredContacts.map((c) => (
                <div key={c.id} className="liquid-glass-stage rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#17171C]">{c.name}</span>
                        <a
                          href={`mailto:${c.email}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#7B5CF0] hover:underline"
                        >
                          <Mail className="h-3 w-3" />
                          {c.email}
                        </a>
                      </div>
                      <span className="font-mono text-[11px] text-[#8E8E98]">
                        {formatDate(c.created_at)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={() => handleDelete('contact_messages', c.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/[0.07] bg-white/80 px-3 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <p className="mt-3 rounded-xl bg-white/75 p-3.5 text-[13.5px] leading-relaxed text-[#17171C]">
                    {c.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}
