import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Coins,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BorderBeam } from '../components/BorderBeam';

interface AdminSummary {
  total_recharged_paise: number;
  consumed_credits_paise: number;
  actual_api_cost_paise: number;
  api_contribution_paise: number;
  margin_pct: number;
  total_purchased_remaining_paise: number;
  total_promo_remaining_paise: number;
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
}

interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string;
  purchased_balance_paise: number;
  total_recharged_paise: number;
  budget_cap_paise: number | null;
  charged_paise: number;
  instagram_calls: number;
  instagram_leads_saved: number;
  instagram_dms_sent: number;
}

interface LedgerRow {
  id: string;
  action_id: string;
  user_email: string;
  platform: string;
  action_type: string;
  quantity: number;
  api_cost_paise: number;
  customer_charge_paise: number;
  credit_source: string;
  pricing_version: number;
  execution_status: string;
  created_at: string;
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

export function AdminInstagramPage({
  onNavigateAdmin,
  onNavigateHome,
}: {
  onNavigateAdmin: () => void;
  onNavigateHome: () => void;
}) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [days, setDays] = useState<'7' | '30' | 'all'>('30');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (selectedDays = days) => {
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
        setSummary(data.summary || null);
        setUsers(Array.isArray(data.users) ? data.users : []);
        const allLedger: LedgerRow[] = Array.isArray(data.ledger) ? data.ledger : [];
        setLedger(
          allLedger.filter(
            (r) => r.platform === 'instagram' || r.action_type === 'instagram_search',
          ),
        );
        setAuthenticated(true);
      } finally {
        setCheckingAuth(false);
        setRefreshing(false);
      }
    },
    [days],
  );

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
    } finally {
      setLoggingIn(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.email.toLowerCase().includes(q) || u.full_name.toLowerCase().includes(q),
    );
  }, [users, query]);

  const exportCsv = () => {
    const headers = ['Time', 'User', 'Action', 'Qty', 'Customer Charge (INR)', 'API Cost (INR)', 'Status'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = ledger.map((l) =>
      [
        l.created_at,
        l.user_email,
        l.action_type,
        l.quantity,
        (l.customer_charge_paise / 100).toFixed(2),
        (l.api_cost_paise / 100).toFixed(2),
        l.execution_status,
      ]
        .map(escape)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `norva-instagram-tracking-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          className="liquid-glass-card relative w-full overflow-hidden rounded-[28px] p-7 text-center sm:p-9"
        >
          <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#7B5CF0]/20 bg-[#7B5CF0]/10 text-[#7B5CF0]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-medium tracking-tight text-[#17171C]">
            <span className="font-serif font-normal text-[#7B5CF0] italic">Instagram Pilot Admin</span>
          </h1>
          <form onSubmit={handleLogin} className="mt-6 space-y-3 text-left">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="h-11 w-full rounded-xl border border-black/[0.08] bg-white/85 pr-11 pl-4 text-sm outline-none focus:border-[#7B5CF0]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#8E8E98]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <button
              type="submit"
              disabled={loggingIn || !password}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] text-sm font-medium text-white"
            >
              <span>Unlock Instagram Tracking</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-5 cursor-pointer text-xs text-[#8E8E98] hover:text-[#17171C]"
          >
            ← Back to meetnorva.com
          </button>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto max-w-[1260px] px-5 pt-24 pb-20 sm:px-6 md:pt-28">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="liquid-glass-pill mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Instagram ₹100 Pilot · Dedicated Admin Page</span>
          </div>
          <h1 className="text-[30px] leading-tight font-medium tracking-tight text-[#17171C] sm:text-[38px]">
            Instagram{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Pilot Tracking</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C] hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Founder Console</span>
          </button>

          <div className="inline-flex rounded-full border border-black/[0.08] bg-white/85 p-1">
            {(['7', '30', 'all'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium ${
                  days === d ? 'bg-[#17171C] text-white' : 'text-[#5A5A66]'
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/85 px-4 py-2 text-xs font-medium text-[#17171C]"
          >
            <Download className="h-3.5 w-3.5 text-[#7B5CF0]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Dedicated Instagram Pilot KPI Cards */}
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="liquid-glass-card rounded-2xl p-5 ring-1 ring-[#7B5CF0]/25">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Pilot Package (₹100 = 250 leads)</span>
            <Coins className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
            {summary?.ig_searches_count ?? 0} <span className="text-sm font-normal">/ 250 leads</span>
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            ₹0.40/lead · Consumed: {formatInr((summary?.ig_searches_count ?? 0) * 40)} · Paid in:{' '}
            {formatInr(summary?.total_recharged_paise ?? 0)}
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Discovery Efficiency</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
            {summary?.discovery_efficiency ?? 0} <span className="text-sm font-normal">leads/search</span>
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            {summary?.ig_total_leads ?? 0} qualified leads ÷ {summary?.ig_searches_count ?? 0} searches
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Cost Per Qualified Lead</span>
            <Activity className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
            {formatInr(summary?.cost_per_lead_customer_paise ?? 0)}
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            Internal API: {formatInr(summary?.cost_per_lead_internal_paise ?? 0)} / lead · Margin:{' '}
            {summary?.margin_pct ?? 0}%
          </div>
        </div>

        <div className="liquid-glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5A5A66]">Free Quotas Remaining</span>
            <ShieldCheck className="h-4 w-4 text-[#7B5CF0]" />
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight text-[#17171C]">
            {Math.max(0, 1000 - (summary?.places_calls_count ?? 0))}{' '}
            <span className="text-sm font-normal">/ 1,000 left</span>
          </div>
          <div className="mt-1 text-[11px] text-[#5A5A66]">
            Places Enterprise (20k cached/mo) ·{' '}
            {summary?.live_serper_balance !== null && summary?.live_serper_balance !== undefined
              ? `Serper live: ${summary.live_serper_balance.toLocaleString()} left`
              : `Missing: ${summary?.ig_missing_handles ?? 0}`}
          </div>
        </div>
      </div>

      {/* Purchased vs Promotional Credits & Contribution Strip */}
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <div className="liquid-glass-card rounded-2xl p-4 text-xs">
          <div className="text-[#5A5A66]">Purchased vs. Promotional Credits</div>
          <div className="mt-1 font-semibold text-[#17171C]">
            Purchased left: {formatInr(summary?.total_purchased_remaining_paise ?? 0)} · Promo left:{' '}
            {formatInr(summary?.total_promo_remaining_paise ?? 0)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#8E8E98]">Promotions are not earned revenue</div>
        </div>
        <div className="liquid-glass-card rounded-2xl p-4 text-xs">
          <div className="text-[#5A5A66]">API Expense & Contribution</div>
          <div className="mt-1 font-semibold text-[#17171C]">
            API Expense: {formatInr(summary?.actual_api_cost_paise ?? 0)} · Contribution:{' '}
            <span className="text-emerald-700">{formatInr(summary?.api_contribution_paise ?? 0)}</span>
          </div>
          <div className="mt-0.5 text-[11px] text-[#8E8E98]">
            Rejected duplicates/irrelevant: {summary?.ig_rejected_count ?? 0}
          </div>
        </div>
        <div className="liquid-glass-card rounded-2xl p-4 text-xs">
          <div className="text-[#5A5A66]">Provider Calls Used</div>
          <div className="mt-1 font-semibold text-[#17171C]">
            Places Enterprise: {summary?.places_calls_count ?? 0} / 1,000 used
          </div>
          <div className="mt-0.5 text-[11px] text-[#8E8E98]">Resets monthly · 20 businesses cached per call</div>
        </div>
      </div>

      {/* Per-User Instagram Funnel */}
      <div className="liquid-glass-card relative mb-6 overflow-hidden rounded-[28px] p-5 sm:p-7">
        <BorderBeam duration={8} colorFrom="#7B5CF0" colorTo="#C4B0FA" />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#17171C]">Customer Funnel Breakdown</h2>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E98]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search user..."
              className="h-9 w-full rounded-full border border-black/[0.08] bg-white/85 pr-4 pl-9 text-xs outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                <th className="py-3 pr-4 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Wallet Left</th>
                <th className="px-4 py-3 font-medium">Budget Cap</th>
                <th className="px-4 py-3 font-medium">IG Leads Saved</th>
                <th className="px-4 py-3 font-medium">Confirmed Sent</th>
                <th className="px-4 py-3 font-medium">Provider Calls</th>
                <th className="py-3 pl-4 font-medium">Charged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-sm">
              {filteredUsers.map((u) => (
                <tr key={u.user_id} className="hover:bg-white/40">
                  <td className="py-3.5 pr-4">
                    <div className="font-medium text-[#17171C]">{u.full_name}</div>
                    <div className="text-xs text-[#5A5A66]">{u.email}</div>
                  </td>
                  <td className="px-4 py-3.5 text-[#17171C]">
                    {formatInr(u.purchased_balance_paise ?? 0)}{' '}
                    <span className="text-xs text-[#5A5A66]">
                      ({Math.floor((u.purchased_balance_paise ?? 0) / 40)} leads)
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-[#5A5A66]">
                    {u.budget_cap_paise !== null && u.budget_cap_paise !== undefined
                      ? formatInr(u.budget_cap_paise)
                      : 'No cap'}
                  </td>
                  <td className="px-4 py-3.5 text-[#17171C]">{u.instagram_leads_saved}</td>
                  <td className="px-4 py-3.5 text-[#5A5A66]">{u.instagram_dms_sent}</td>
                  <td className="px-4 py-3.5 text-[#5A5A66]">{u.instagram_calls}</td>
                  <td className="py-3.5 pl-4 font-medium text-[#17171C]">{formatInr(u.charged_paise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Instagram-only Search & Provider Request Log */}
      <div className="liquid-glass-card overflow-hidden rounded-[28px] p-5 sm:p-7">
        <h2 className="mb-4 text-base font-semibold text-[#17171C]">
          Instagram Search & Provider Request Log ({ledger.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-black/[0.06] font-mono text-[11px] tracking-wider text-[#8E8E98] uppercase">
                <th className="py-3 pr-3 font-medium">Time</th>
                <th className="px-3 py-3 font-medium">User</th>
                <th className="px-3 py-3 font-medium">Action</th>
                <th className="px-3 py-3 font-medium">Qty</th>
                <th className="px-3 py-3 font-medium">Customer Charge</th>
                <th className="px-3 py-3 font-medium">Provider Cost</th>
                <th className="py-3 pl-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-xs">
              {ledger.map((l) => (
                <tr key={l.id} className="hover:bg-white/40">
                  <td className="py-3 pr-3 whitespace-nowrap text-[#5A5A66]">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-3 text-[#17171C]">{l.user_email}</td>
                  <td className="px-3 py-3 font-mono text-[#5A5A66]">{l.action_type}</td>
                  <td className="px-3 py-3 text-[#17171C]">{l.quantity}</td>
                  <td className="px-3 py-3 font-medium text-[#17171C]">
                    {formatInr(l.customer_charge_paise)}
                  </td>
                  <td className="px-3 py-3 text-[#5A5A66]">{formatInr(l.api_cost_paise)}</td>
                  <td className="py-3 pl-3">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      {l.execution_status}
                    </span>
                  </td>
                </tr>
              ))}
              {ledger.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#5A5A66]">
                    No Instagram tracking events yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
