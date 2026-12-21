import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Coins,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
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

interface AdminSummary {
  total_recharged_paise: number;
  consumed_credits_paise: number;
  actual_api_cost_paise: number;
  api_contribution_paise: number;
  margin_pct: number;
  total_purchased_remaining_paise: number;
  total_promo_remaining_paise: number;
  trial_expenses_paise: number;
  failed_actions_count: number;
  total_actions: number;
  total_credits_used: number;
  places_calls_count: number;
  live_serper_balance: number | null;
  live_serper_used: number | null;
  ig_searches_count: number;
  ig_total_leads: number;
  ig_missing_handles: number;
  ig_rejected_count: number;
  discovery_efficiency: number;
  cost_per_lead_customer_paise: number;
  cost_per_lead_internal_paise: number;
  unique_website_visits?: number;
  visit_sources?: Array<{ source: string; count: number }>;
}

interface PlatformBreakdownRow {
  platform: string;
  charged_paise: number;
  api_cost_paise: number;
  contribution_paise: number;
  margin_pct: number;
  actions_count: number;
  quantity_total: number;
}

interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string;
  purchased_balance_paise: number;
  promo_balance_paise: number;
  promo_expires_at: string | null;
  total_recharged_paise: number;
  charged_paise: number;
  api_cost_paise: number;
  contribution_paise: number;
  actions_count: number;
  instagram_calls: number;
  instagram_leads_saved: number;
  instagram_dms_sent: number;
  linkedin_calls: number;
  ai_calls: number;
  last_active_at: string | null;
}

interface LedgerRow {
  id: string;
  action_id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  platform: string;
  action_type: string;
  quantity: number;
  api_cost_paise: number;
  customer_charge_paise: number;
  credit_source: string;
  pricing_version: number;
  execution_status: string;
  provider_request_id: string | null;
  created_at: string;
}

interface PricingRateRow {
  action_type: string;
  platform: string;
  label: string;
  customer_price_paise: number;
  api_cost_paise: number;
  pricing_version: number;
  updated_at: string;
}

interface WebsiteVisitRow {
  visitor_hash: string;
  referrer_source: string;
  path: string;
  created_at: string;
}

type AdminTab = 'overview' | 'users' | 'ledger' | 'pricing' | 'waitlist' | 'contacts' | 'visits';

function formatPlatformName(p: string): string {
  if (p === 'ai') return 'AI (Gemma 3 12B)';
  if (p === 'linkedin') return 'LinkedIn';
  if (p === 'x') return 'X';
  if (p === 'instagram') return 'Instagram';
  if (p === 'reddit') return 'Reddit';
  if (p === 'wallet') return 'Wallet';
  return p;
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null>>) {
  const escape = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminPage({
  onNavigateHome,
  onNavigateInstagramAdmin,
}: {
  onNavigateHome: () => void;
  onNavigateInstagramAdmin?: () => void;
}) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Data state
  const [days, setDays] = useState<'7' | '30' | 'all'>('30');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [platforms, setPlatforms] = useState<PlatformBreakdownRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [pricing, setPricing] = useState<PricingRateRow[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistRow[]>([]);
  const [visits, setVisits] = useState<WebsiteVisitRow[]>([]);
  const [contacts, setContacts] = useState<ContactRow[]>([]);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Wallet adjustment state
  const [adjustUser, setAdjustUser] = useState<AdminUserRow | null>(null);
  const [adjustBucket, setAdjustBucket] = useState<'purchased' | 'promo'>('purchased');
  const [adjustRupees, setAdjustRupees] = useState('100');
  const [adjusting, setAdjusting] = useState(false);

  // Rate editor state
  const [rateEdits, setRateEdits] = useState<
    Record<string, { customerRupees: string; apiCostRupees: string }>
  >({});
  const [savingRate, setSavingRate] = useState<string | null>(null);

  const loadData = useCallback(async (selectedDays = days) => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin?days=${selectedDays}`, { credentials: 'same-origin' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      localStorage.setItem('norva_is_founder', '1');
      const data = await res.json();
      setWaitlist(Array.isArray(data.waitlist) ? data.waitlist : []);
      setVisits(Array.isArray(data.website_visits) ? data.website_visits : []);
      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      setSummary(data.summary || null);
      setPlatforms(Array.isArray(data.platform_breakdown) ? data.platform_breakdown : []);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setLedger(Array.isArray(data.ledger) ? data.ledger : []);
      const pricingRows: PricingRateRow[] = Array.isArray(data.pricing) ? data.pricing : [];
      setPricing(pricingRows);
      const nextEdits: Record<string, { customerRupees: string; apiCostRupees: string }> = {};
      for (const r of pricingRows) {
        nextEdits[r.action_type] = {
          customerRupees: (r.customer_price_paise / 100).toFixed(2),
          apiCostRupees: (r.api_cost_paise / 100).toFixed(2),
        };
      }
      setRateEdits(nextEdits);
      setAuthenticated(true);
    } finally {
      setCheckingAuth(false);
      setRefreshing(false);
    }
  }, [days]);

  useEffect(() => {
    void loadData(days);
  }, [loadData, days]);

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
      await loadData(days);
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
    setSummary(null);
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

  const handleSaveRate = async (actionType: string) => {
    const edit = rateEdits[actionType];
    if (!edit) return;
    setSavingRate(actionType);
    setStatusNotice(null);
    try {
      const customer_price_paise = Math.max(0, Math.round(Number(edit.customerRupees || 0) * 100));
      const api_cost_paise = Math.max(0, Math.round(Number(edit.apiCostRupees || 0) * 100));
      const res = await fetch('/api/admin?action=update_rate', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action_type: actionType, customer_price_paise, api_cost_paise }),
      });
      if (res.ok) {
        setStatusNotice(`Updated pricing for ${actionType} (new version applies to future actions).`);
        await loadData(days);
      }
    } finally {
      setSavingRate(null);
    }
  };

  const handleAdjustWallet = async () => {
    if (!adjustUser) return;
    const amountPaise = Math.round(Number(adjustRupees || 0) * 100);
    if (!amountPaise) return;
    setAdjusting(true);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/admin?action=adjust_wallet', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: adjustUser.user_id,
          bucket: adjustBucket,
          amount_paise: amountPaise,
          note: `Admin ${adjustBucket} adjustment`,
        }),
      });
      if (res.ok) {
        setStatusNotice(
          `Updated ${adjustUser.email} (${adjustBucket}: ${amountPaise > 0 ? '+' : ''}${formatInr(amountPaise)}).`,
        );
        setAdjustUser(null);
        await loadData(days);
      }
    } finally {
      setAdjusting(false);
    }
  };

  const handleExportCurrentTab = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    if (activeTab === 'users') {
      downloadCsv(
        `norva-admin-users-${dateTag}.csv`,
        [
          'User',
          'Email',
          'Purchased Balance (INR)',
          'Promo Balance (INR)',
          'IG Calls',
          'IG Leads Saved',
          'IG DMs Sent',
          'LinkedIn Calls',
          'AI Calls',
          'Customer Charged (INR)',
          'Actual API Cost (INR)',
          'Contribution (INR)',
        ],
        filteredUsers.map((u) => [
          u.full_name,
          u.email,
          (u.purchased_balance_paise / 100).toFixed(2),
          (u.promo_balance_paise / 100).toFixed(2),
          u.instagram_calls,
          u.instagram_leads_saved,
          u.instagram_dms_sent,
          u.linkedin_calls,
          u.ai_calls,
          (u.charged_paise / 100).toFixed(2),
          (u.api_cost_paise / 100).toFixed(2),
          (u.contribution_paise / 100).toFixed(2),
        ]),
      );
      return;
    }
    if (activeTab === 'ledger') {
      downloadCsv(
        `norva-admin-ledger-${dateTag}.csv`,
        [
          'Timestamp',
          'Action ID',
          'User Email',
          'Platform',
          'Action Type',
          'Quantity',
          'Customer Charge (INR)',
          'API Cost (INR)',
          'Credit Source',
          'Pricing Version',
          'Status',
        ],
        filteredLedger.map((l) => [
          l.created_at,
          l.action_id,
          l.user_email,
          l.platform,
          l.action_type,
          l.quantity,
          (l.customer_charge_paise / 100).toFixed(2),
          (l.api_cost_paise / 100).toFixed(2),
          l.credit_source,
          l.pricing_version,
          l.execution_status,
        ]),
      );
      return;
    }
    if (activeTab === 'overview') {
      downloadCsv(
        `norva-admin-platforms-${dateTag}.csv`,
        ['Platform', 'Actions', 'Quantity', 'Charged (INR)', 'API Cost (INR)', 'Contribution (INR)', 'Margin %'],
        platforms.map((p) => [
          p.platform,
          p.actions_count,
          p.quantity_total,
          (p.charged_paise / 100).toFixed(2),
          (p.api_cost_paise / 100).toFixed(2),
          (p.contribution_paise / 100).toFixed(2),
          p.margin_pct,
        ]),
      );
      return;
    }
    downloadCsv(
      `norva-waitlist-${dateTag}.csv`,
      ['email', 'product_url', 'goal', 'source', 'created_at'],
      waitlist.map((r) => [r.email, r.product_url, r.goal, r.source, r.created_at]),
    );
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q) ||
        u.user_id.toLowerCase().includes(q),
    );
  }, [users, query]);

  const filteredLedger = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ledger.filter((row) => {
      if (platformFilter !== 'all' && row.platform !== platformFilter) return false;
      if (!q) return true;
      return (
        row.user_email.toLowerCase().includes(q) ||
        row.action_type.toLowerCase().includes(q) ||
        row.action_id.toLowerCase().includes(q) ||
        row.platform.toLowerCase().includes(q)
      );
    });
  }, [ledger, query, platformFilter]);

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
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#7B5CF0]" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <section className="relative z-10 mx-auto flex min-h-[78vh] max-w-[460px] flex-col items-center justify-center px-5 pt-28 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="liquid-glass-card relative w-full overflow-hidden rounded-[28px] p-7 text-center sm:p-9"
        >
          <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/10 text-[#7B5CF0]">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="text-2xl font-medium tracking-tight text-[#17171C]">
            <span className="font-serif font-normal text-[#7B5CF0] italic">Norva Admin</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5A5A66]">
            Sign in with your founder admin password to view usage, margins, and wallets.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-3 text-left">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[11px] font-medium tracking-wider text-[#8E8E98] uppercase">
                Admin Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="h-11 w-full rounded-xl border border-black/[0.08] bg-white/85 pr-11 pl-4 text-sm text-[#17171C] placeholder-[#9898A3] transition-all outline-none focus:border-[#7B5CF0] focus:ring-2 focus:ring-[#7B5CF0]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#8E8E98] hover:text-[#17171C]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !password}
              className="mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] text-sm font-medium text-white transition-all hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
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
    <section className="relative z-10 mx-auto max-w-[1260px] px-5 pt-24 pb-20 sm:px-6 md:pt-28">
      {/* Top Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="liquid-glass-pill mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin Financial & Usage Console · Internal Only</span>
          </div>
          <h1 className="text-[30px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[38px]">
            Norva{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Founder Console</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onNavigateInstagramAdmin && (
            <button
              type="button"
              onClick={onNavigateInstagramAdmin}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#7B5CF0]/30 bg-[#7B5CF0]/10 px-4 py-2 text-xs font-medium text-[#6B4CE6] transition-colors hover:bg-[#7B5CF0]/15"
            >
              <span>Instagram Tracking</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <div className="inline-flex rounded-full border border-black/[0.08] bg-white/85 p-1">
            {(['7', '30', 'all'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  days === d ? 'bg-[#17171C] text-white' : 'text-[#5A5A66] hover:text-[#17171C]'
                }`}
              >
                {d === 'all' ? 'All time' : `${d}d`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadData(days)}
            disabled={refreshing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] transition-colors hover:bg-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCurrentTab}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] transition-colors hover:bg-white"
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

      {/* Financial KPI Cards (X, LinkedIn, Reddit, AI — Instagram is on /admin/instagram) */}
      {(() => {
        const corePlatforms = platforms.filter((p) => p.platform !== 'instagram');
        const coreCharged = corePlatforms.reduce((s, p) => s + p.charged_paise, 0);
        const coreApiCost = corePlatforms.reduce((s, p) => s + p.api_cost_paise, 0);
        const coreActions = corePlatforms.reduce((s, p) => s + p.actions_count, 0);
        const coreQty = corePlatforms.reduce((s, p) => s + p.quantity_total, 0);
        const coreContrib = coreCharged - coreApiCost;
        const coreMargin = coreCharged > 0 ? Number(((coreContrib / coreCharged) * 100).toFixed(2)) : 0;
        return (
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="liquid-glass-card rounded-2xl p-5 ring-1 ring-[#7B5CF0]/25">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Gross Revenue (Consumed)</span>
            <Coins className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">
              {formatInr(coreCharged)}
            </span>
            <span className="text-xs font-medium text-[#7B5CF0]">
              ({coreQty} actions qty)
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            {coreActions} actions (X / LinkedIn / Reddit / AI)
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Provider API Expense</span>
            <Activity className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
            {formatInr(coreApiCost)}
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            X, LinkedIn, Reddit &amp; AI API cost
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Net API Contribution</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-emerald-700">
            {formatInr(coreContrib)}
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            Margin: {coreMargin}% (excludes Instagram)
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Unique Website Clicks</span>
            <Activity className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#17171C]">
              {summary?.unique_website_visits ?? 0}
            </span>
            <span className="text-xs font-medium text-[#5A5A66]">
              ({waitlist.length} waitlist)
            </span>
          </div>
          <div className="mt-1 truncate text-[11px] text-[#5A5A66]">
            {summary?.visit_sources && summary.visit_sources.length > 0
              ? summary.visit_sources.map((s) => `${s.source}: ${s.count}`).join(' · ')
              : 'Deduplicated per visitor & path'}
          </div>
        </div>
      </div>
        );
      })()}

      {statusNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {statusNotice}
        </div>
      )}

      {/* Main Panel */}
      <div className="liquid-glass-card relative overflow-hidden rounded-[28px] p-5 sm:p-7">
        <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        {/* Toolbar: Tabs + Search */}
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-black/[0.06] pb-5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1 self-start rounded-2xl border border-black/[0.07] bg-[#FAF9F7] p-1">
            {(
              [
                { id: 'overview', label: 'Platform Financials' },
                { id: 'users', label: `Users & Wallets (${users.length})` },
                { id: 'ledger', label: `Action Ledger (${ledger.length})` },
                { id: 'pricing', label: 'Pricing Rates' },
                { id: 'waitlist', label: `Waitlist (${waitlist.length})` },
                { id: 'contacts', label: `Messages (${contacts.length})` },
                { id: 'visits', label: `Visits (${visits.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all ${
                  activeTab === t.id
                    ? 'bg-white text-[#17171C] shadow-xs'
                    : 'text-[#5A5A66] hover:text-[#17171C]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'ledger' && (
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="h-9 rounded-full border border-black/[0.08] bg-white/85 px-3 text-xs text-[#17171C] outline-none"
              >
                <option value="all">All platforms</option>
                <option value="instagram">Instagram</option>
                <option value="linkedin">LinkedIn</option>
                <option value="x">X</option>
                <option value="reddit">Reddit</option>
                <option value="ai">AI</option>
                <option value="wallet">Wallet</option>
              </select>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E98]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search user, action, email..."
                className="h-9 w-full rounded-full border border-black/[0.08] bg-white/85 pr-4 pl-9 text-xs text-[#17171C] placeholder-[#9898A3] outline-none focus:border-[#7B5CF0]"
              />
            </div>
          </div>
        </div>

        {/* 1. Platform Financials */}
        {activeTab === 'overview' && (
          <div className="overflow-x-auto">
            {platforms.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#5A5A66]">
                No tracked platform actions yet. Run an Instagram or LinkedIn search to populate live financial metrics.
              </div>
            ) : (
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                    <th className="py-3 pr-4 font-medium">Platform</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                    <th className="px-4 py-3 font-medium">Quantity</th>
                    <th className="px-4 py-3 font-medium">Customer Charged</th>
                    <th className="px-4 py-3 font-medium">Actual API Cost</th>
                    <th className="px-4 py-3 font-medium">Contribution</th>
                    <th className="py-3 pl-4 font-medium">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] text-sm">
                  {(['x', 'linkedin', 'reddit', 'ai'] as const).map((platId) => {
                    const p = platforms.find((row) => row.platform === platId) || {
                      platform: platId,
                      actions_count: 0,
                      quantity_total: 0,
                      charged_paise: 0,
                      api_cost_paise: 0,
                      contribution_paise: 0,
                      margin_pct: 0,
                    };
                    return (
                      <tr key={p.platform} className="hover:bg-white/40">
                        <td className="py-3.5 pr-4 font-semibold text-[#17171C]">
                          {formatPlatformName(p.platform)}
                        </td>
                        <td className="px-4 py-3.5 text-[#5A5A66]">{p.actions_count}</td>
                        <td className="px-4 py-3.5 text-[#5A5A66]">{p.quantity_total}</td>
                        <td className="px-4 py-3.5 font-medium text-[#17171C]">{formatInr(p.charged_paise)}</td>
                        <td className="px-4 py-3.5 text-[#5A5A66]">{formatInr(p.api_cost_paise)}</td>
                        <td className="px-4 py-3.5 font-medium text-emerald-700">
                          {formatInr(p.contribution_paise)}
                        </td>
                        <td className="py-3.5 pl-4 font-mono text-xs text-[#17171C]">{p.margin_pct}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* 2. Users & Wallets */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {adjustUser && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7B5CF0]/25 bg-[#7B5CF0]/[0.05] p-4">
                <div className="text-xs">
                  <strong className="text-[#17171C]">Adjust Wallet for {adjustUser.email}</strong>
                  <div className="text-[#5A5A66]">
                    Current: Purchased {formatInr(adjustUser.purchased_balance_paise)} · Promo{' '}
                    {formatInr(adjustUser.promo_balance_paise)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={adjustBucket}
                    onChange={(e) => setAdjustBucket(e.target.value as 'purchased' | 'promo')}
                    className="h-9 rounded-lg border border-black/[0.1] bg-white px-2.5 text-xs"
                  >
                    <option value="purchased">Purchased Credits</option>
                    <option value="promo">Promo Trial Credits</option>
                  </select>
                  <input
                    type="number"
                    value={adjustRupees}
                    onChange={(e) => setAdjustRupees(e.target.value)}
                    placeholder="Amount in ₹"
                    className="h-9 w-28 rounded-lg border border-black/[0.1] bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={adjusting}
                    onClick={() => void handleAdjustWallet()}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-[#17171C] px-3.5 text-xs font-medium text-white"
                  >
                    {adjusting ? 'Saving...' : 'Apply'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustUser(null)}
                    className="h-9 cursor-pointer px-2 text-xs text-[#5A5A66]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                    <th className="py-3 pr-4 font-medium">User</th>
                    <th className="px-3 py-3 font-medium">Purchased</th>
                    <th className="px-3 py-3 font-medium">Promo</th>
                    <th className="px-3 py-3 font-medium">IG Calls / Leads / Sent</th>
                    <th className="px-3 py-3 font-medium">Charged</th>
                    <th className="px-3 py-3 font-medium">API Cost</th>
                    <th className="px-3 py-3 font-medium">Contribution</th>
                    <th className="py-3 pl-3 text-right font-medium">Wallet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] text-sm">
                  {filteredUsers.map((u) => (
                    <tr key={u.user_id} className="hover:bg-white/40">
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-[#17171C]">{u.full_name}</div>
                        <div className="text-xs text-[#5A5A66]">{u.email}</div>
                      </td>
                      <td className="px-3 py-3.5 font-medium text-[#17171C]">
                        {formatInr(u.purchased_balance_paise)}
                      </td>
                      <td className="px-3 py-3.5 text-[#5A5A66]">{formatInr(u.promo_balance_paise)}</td>
                      <td className="px-3 py-3.5 text-xs text-[#5A5A66]">
                        {u.instagram_calls} calls · {u.instagram_leads_saved} leads · {u.instagram_dms_sent} sent
                      </td>
                      <td className="px-3 py-3.5 font-medium text-[#17171C]">
                        {formatInr(u.charged_paise)}{' '}
                        <span className="text-xs font-normal text-[#5A5A66]">
                          ({u.actions_count} cr)
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-[#5A5A66]">{formatInr(u.api_cost_paise)}</td>
                      <td className="px-3 py-3.5 font-medium text-emerald-700">
                        {formatInr(u.contribution_paise)}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => setAdjustUser(u)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/[0.08] bg-white px-3 py-1 text-xs font-medium text-[#17171C] hover:border-[#7B5CF0]"
                        >
                          <Plus className="h-3 w-3 text-[#7B5CF0]" />
                          <span>Adjust</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-sm text-[#5A5A66]">
                        No users found yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. Action Ledger */}
        {activeTab === 'ledger' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead>
                <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                  <th className="py-3 pr-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Platform</th>
                  <th className="px-3 py-3 font-medium">Action</th>
                  <th className="px-3 py-3 font-medium">Qty</th>
                  <th className="px-3 py-3 font-medium">Charged</th>
                  <th className="px-3 py-3 font-medium">API Cost</th>
                  <th className="px-3 py-3 font-medium">Source / Ver</th>
                  <th className="py-3 pl-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-xs">
                {filteredLedger.map((l) => (
                  <tr key={l.id} className="hover:bg-white/40">
                    <td className="py-3 pr-3 whitespace-nowrap text-[#5A5A66]">
                      {new Date(l.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-[#17171C]">{l.user_email}</td>
                    <td className="px-3 py-3 font-medium capitalize text-[#17171C]">{l.platform}</td>
                    <td className="px-3 py-3 font-mono text-[#5A5A66]">{l.action_type}</td>
                    <td className="px-3 py-3 text-[#17171C]">{l.quantity}</td>
                    <td className="px-3 py-3 font-medium text-[#17171C]">
                      {formatInr(l.customer_charge_paise)}
                    </td>
                    <td className="px-3 py-3 text-[#5A5A66]">{formatInr(l.api_cost_paise)}</td>
                    <td className="px-3 py-3 text-[#5A5A66]">
                      {l.credit_source} · v{l.pricing_version}
                    </td>
                    <td className="py-3 pl-3">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${
                          l.execution_status === 'succeeded'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {l.execution_status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredLedger.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-sm text-[#5A5A66]">
                      No ledger entries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. Configurable Pricing Rates */}
        {activeTab === 'pricing' && (
          <div className="overflow-x-auto">
            <div className="mb-3 flex items-center gap-2 text-xs text-[#5A5A66]">
              <Settings2 className="h-3.5 w-3.5 text-[#7B5CF0]" />
              <span>
                Update customer selling rates or internal API costs without redeploying. Every save increments{' '}
                <code>pricing_version</code> for future actions only.
              </span>
            </div>
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                  <th className="py-3 pr-4 font-medium">Action Type</th>
                  <th className="px-3 py-3 font-medium">Platform</th>
                  <th className="px-3 py-3 font-medium">Customer Price (₹)</th>
                  <th className="px-3 py-3 font-medium">Internal API Cost (₹)</th>
                  <th className="px-3 py-3 font-medium">Version</th>
                  <th className="py-3 pl-3 text-right font-medium">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-sm">
                {pricing.map((r) => {
                  const edit = rateEdits[r.action_type] || {
                    customerRupees: (r.customer_price_paise / 100).toFixed(2),
                    apiCostRupees: (r.api_cost_paise / 100).toFixed(2),
                  };
                  return (
                    <tr key={r.action_type} className="hover:bg-white/40">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-[#17171C]">{r.label}</div>
                        <div className="font-mono text-[11px] text-[#8E8E98]">{r.action_type}</div>
                      </td>
                      <td className="px-3 py-3 capitalize text-[#5A5A66]">{r.platform}</td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          step="0.01"
                          value={edit.customerRupees}
                          onChange={(e) =>
                            setRateEdits((prev) => ({
                              ...prev,
                              [r.action_type]: { ...edit, customerRupees: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded-lg border border-black/[0.1] bg-white px-2 text-xs"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          step="0.01"
                          value={edit.apiCostRupees}
                          onChange={(e) =>
                            setRateEdits((prev) => ({
                              ...prev,
                              [r.action_type]: { ...edit, apiCostRupees: e.target.value },
                            }))
                          }
                          className="h-8 w-24 rounded-lg border border-black/[0.1] bg-white px-2 text-xs"
                        />
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-[#5A5A66]">v{r.pricing_version}</td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          disabled={savingRate === r.action_type}
                          onClick={() => void handleSaveRate(r.action_type)}
                          className="cursor-pointer rounded-full bg-[#17171C] px-3.5 py-1 text-xs font-medium text-white hover:bg-black disabled:opacity-50"
                        >
                          {savingRate === r.action_type ? 'Saving...' : 'Update'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. Waitlist */}
        {activeTab === 'waitlist' && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                  <th className="py-3 pr-4 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Product / URL</th>
                  <th className="px-4 py-3 font-medium">Primary Goal</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="py-3 pl-4 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] text-sm">
                {filteredWaitlist.map((row) => (
                  <tr key={row.id} className="group transition-colors hover:bg-white/50">
                    <td className="py-3.5 pr-4 font-medium text-[#17171C]">
                      <a
                        href={`mailto:${row.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#7B5CF0]"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#8E8E98]" />
                        <span>{row.email}</span>
                      </a>
                    </td>
                    <td className="px-4 py-3.5 text-[#5A5A66]">
                      {row.product_url ? (
                        <a
                          href={
                            row.product_url.startsWith('http')
                              ? row.product_url
                              : `https://${row.product_url}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#7B5CF0] hover:underline"
                        >
                          <span className="max-w-[220px] truncate">{row.product_url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[#A8A8B2]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {row.goal ? (
                        <span className="inline-block rounded-full border border-[#7B5CF0]/20 bg-[#7B5CF0]/[0.07] px-2.5 py-0.5 text-xs font-medium text-[#6B4CE6]">
                          {row.goal}
                        </span>
                      ) : (
                        <span className="text-[#A8A8B2]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#8E8E98]">
                      {new Date(row.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() => void handleDelete('waitlist', row.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#8E8E98] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. Contact Messages */}
        {activeTab === 'contacts' && (
          <div className="space-y-3">
            {filteredContacts.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#8E8E98]">No contact messages yet.</div>
            ) : (
              filteredContacts.map((row) => (
                <div
                  key={row.id}
                  className="rounded-2xl border border-black/[0.06] bg-white/75 p-4 transition-colors hover:bg-white sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#17171C]">{row.name}</span>
                        <a
                          href={`mailto:${row.email}`}
                          className="text-xs font-medium text-[#7B5CF0] hover:underline"
                        >
                          {row.email}
                        </a>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#42424E]">{row.message}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#8E8E98]">
                        {new Date(row.created_at).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() => void handleDelete('contact_messages', row.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#8E8E98] hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        aria-label="Delete message"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 7. Website Visits */}
        {activeTab === 'visits' && (
          <div className="space-y-4">
            <p className="text-xs text-[#5A5A66]">
              Unique visits deduplicated by visitor hash + path. Mobile in-app browsers (e.g. LinkedIn app, WhatsApp) often strip referrers and show as <code className="font-mono">direct</code> unless the link includes <code className="font-mono">?utm_source=linkedin</code>.
            </p>
            {visits.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#8E8E98]">No website visits recorded in this window.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-black/[0.06] text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                      <th className="py-2.5 pr-4">Time</th>
                      <th className="py-2.5 pr-4">Source</th>
                      <th className="py-2.5 pr-4">Page</th>
                      <th className="py-2.5 pr-4">Visitor ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.04]">
                    {visits
                      .filter((v) => {
                        const q = query.trim().toLowerCase();
                        if (!q) return true;
                        return `${v.referrer_source} ${v.path} ${v.visitor_hash}`.toLowerCase().includes(q);
                      })
                      .map((v, idx) => (
                        <tr key={`${v.visitor_hash}-${v.path}-${idx}`} className="hover:bg-black/[0.015]">
                          <td className="py-3 pr-4 text-[#5A5A66]">
                            {new Date(v.created_at).toLocaleString()}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="inline-flex rounded-full bg-[#7B5CF0]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#7B5CF0]">
                              {v.referrer_source}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#17171C]">{v.path}</td>
                          <td className="py-3 pr-4 font-mono text-[#8E8E98]">{v.visitor_hash.slice(0, 8)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
