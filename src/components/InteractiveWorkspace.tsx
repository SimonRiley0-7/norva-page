import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BANNED_AI_SLOP,
  INITIAL_QUEUE_ITEMS,
  VOICE_SOURCES,
  type CampaignGoal,
  type Platform,
  type QueueItem,
} from '../data/norvaData';
import { BorderBeam } from './BorderBeam';

export type WorkspaceTab = 'onboarding' | 'campaign' | 'queue' | 'analytics' | 'safety';

interface InteractiveWorkspaceProps {
  productName: string;
  oneLiner: string;
  onUpdateProduct: (name: string, oneLiner: string) => void;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
}

export function InteractiveWorkspace({
  productName,
  oneLiner,
  onUpdateProduct,
  activeTab,
  onChangeTab,
}: InteractiveWorkspaceProps) {
  const [selectedSourceId, setSelectedSourceId] = useState<string>('reddit');
  const [goal, setGoal] = useState<CampaignGoal>('waitlist');
  const [platforms, setPlatforms] = useState<Platform[]>(['reddit', 'x']);
  const [durationDays, setDurationDays] = useState<number>(14);
  const [pacingMode, setPacingMode] = useState<'conservative' | 'standard'>('conservative');

  const [queueItems, setQueueItems] = useState<QueueItem[]>(INITIAL_QUEUE_ITEMS);
  const [selectedQueueId, setSelectedQueueId] = useState<string>(INITIAL_QUEUE_ITEMS[0].id);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [editDraftValue, setEditDraftValue] = useState('');
  const [emergencyPaused, setEmergencyPaused] = useState(false);

  const selectedSource = VOICE_SOURCES.find((s) => s.id === selectedSourceId) ?? VOICE_SOURCES[0];
  const selectedItem = queueItems.find((q) => q.id === selectedQueueId) ?? queueItems[0];

  const approvedCount = queueItems.filter((q) => q.status === 'approved').length;
  const pendingCount = queueItems.filter((q) => q.status === 'pending_review').length;

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((item) => item !== p) : prev) : [...prev, p],
    );
  };

  const handleApprove = (id: string) => {
    setQueueItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'approved',
              scheduledFor: 'Queued · +90m slot',
            }
          : item,
      ),
    );
    setIsEditingDraft(false);
  };

  const handleSkip = (id: string) => {
    setQueueItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'skipped' } : item)),
    );
    setIsEditingDraft(false);
  };

  const handleRegenerate = (id: string) => {
    setQueueItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const alt = item.allowsLinks
          ? `yeah ran into the exact same issue early on. what actually helped was matching my own comment length and answering the thread before dropping a link. if you want to check out ${productName}, here is our link: https://norva.app/r/${item.trackingRef}`
          : `totally fair—most CRMs feel bloated for solo founders. honestly tracking just three numbers (threads answered, bot-filtered clicks, and verified backend signups) with a 3/day pacing cap works way better.`;
        return { ...item, draftText: alt, status: 'pending_review' };
      }),
    );
    setIsEditingDraft(false);
  };

  const startEditing = () => {
    setEditDraftValue(selectedItem.draftText);
    setIsEditingDraft(true);
  };

  const saveEditAndApprove = () => {
    setQueueItems((prev) =>
      prev.map((item) =>
        item.id === selectedItem.id
          ? {
              ...item,
              draftText: editDraftValue.trim() || item.draftText,
              status: 'approved',
              scheduledFor: 'Edited · +90m slot',
            }
          : item,
      ),
    );
    setIsEditingDraft(false);
  };

  const containsSlop = BANNED_AI_SLOP.some((phrase) =>
    selectedItem.draftText.toLowerCase().includes(phrase),
  );

  const tabs: { id: WorkspaceTab; label: string; badge?: string }[] = [
    { id: 'onboarding', label: '1. Onboarding & Voice DNA' },
    { id: 'campaign', label: '2. New Campaign' },
    { id: 'queue', label: '3. Approval Queue', badge: pendingCount > 0 ? `${pendingCount}` : undefined },
    { id: 'analytics', label: '4. Live Analytics' },
    { id: 'safety', label: '5. Safety & Webhooks' },
  ];

  return (
    <section id="workspace" className="relative z-10 mx-auto max-w-[1280px] px-6 py-16 md:px-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-[12px] font-semibold tracking-wider text-[#7B5CF0] uppercase">
            Interactive Product Preview
          </span>
          <h2 className="mt-1 text-3xl font-medium tracking-tight text-[#17171C] sm:text-4xl">
            Every step of the{' '}
            <span className="font-serif text-[#7B5CF0] italic font-normal">NORVA Workspace</span>
          </h2>
        </div>
        <p className="max-w-md text-[14px] text-[#5A5A66]">
          Click through all 5 screens below—edit your product, configure pacing, approve a Q&amp;A
          reply, or test the Emergency Pause switch.
        </p>
      </div>

      {/* Liquid Glass Browser-Framed Product Visualizer */}
      <div className="liquid-glass-card relative overflow-hidden rounded-3xl">
        <BorderBeam duration={7} colorFrom="#7B5CF0" colorTo="#C4B0FA" />

        {/* Window Top Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white/60 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#E5E3DD]" />
            <span className="h-3 w-3 rounded-full bg-[#E5E3DD]" />
            <span className="h-3 w-3 rounded-full bg-[#E5E3DD]" />
            <span className="ml-2 rounded-full border border-black/[0.06] bg-white/80 px-3 py-0.5 font-mono text-[11.5px] text-[#5A5A66]">
              app.norva.ai/workspace
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                emergencyPaused
                  ? 'bg-rose-500/10 text-rose-700'
                  : 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  emergencyPaused ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
              {emergencyPaused ? 'Emergency Paused' : 'Pacing Scheduler Active (90m gap)'}
            </span>
          </div>
        </div>

        {/* 5-Screen Tab Bar */}
        <div className="flex gap-1 overflow-x-auto border-b border-black/[0.06] bg-white/40 px-5 pt-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[#7B5CF0] text-[#17171C]'
                    : 'border-transparent text-[#8E8E98] hover:text-[#17171C]'
                }`}
              >
                {tab.label}
                {tab.badge && (
                  <span className="rounded-full bg-[#7B5CF0]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#7B5CF0]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Area */}
        <div className="p-5 sm:p-8">
          {/* 1. ONBOARDING & VOICE DNA */}
          {activeTab === 'onboarding' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#17171C]">
                    Product Facts (Zero-Hallucination Grounding)
                  </h3>
                  <p className="mt-1 text-xs text-[#5A5A66]">
                    Replies only cite verified <code className="font-mono text-[#17171C]">products.key_facts</code>.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#17171C]">Product Name</label>
                    <input
                      type="text"
                      value={productName}
                      onChange={(e) => onUpdateProduct(e.target.value, oneLiner)}
                      className="w-full rounded-xl border border-black/[0.08] bg-white/80 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#17171C]">One-Liner</label>
                    <input
                      type="text"
                      value={oneLiner}
                      onChange={(e) => onUpdateProduct(productName, e.target.value)}
                      className="w-full rounded-xl border border-black/[0.08] bg-white/80 px-3.5 py-2.5 text-sm text-[#17171C] focus:border-[#7B5CF0] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#17171C]">
                      Verified Key Facts (3–6 bullets)
                    </label>
                    <div className="liquid-glass-stage space-y-1.5 rounded-2xl p-3.5 text-xs text-[#5A5A66]">
                      <div>• Runs on a $0/month serverless stack (Vercel + Supabase + Modal)</div>
                      <div>• Checks subreddit link rules &amp; account karma before drafting</div>
                      <div>• Tracks verified waitlist signups &amp; macOS/Windows downloads</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-5 lg:col-span-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#17171C]">
                    Voice DNA Engine (No Off-Topic Leakage)
                  </h3>
                  <p className="mt-1 text-xs text-[#5A5A66]">
                    Extracts an abstract style summary—never injects raw off-topic sentences into prompts.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {VOICE_SOURCES.map((src) => {
                    const active = src.id === selectedSourceId;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => setSelectedSourceId(src.id)}
                        className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                          active
                            ? 'border-[#7B5CF0] bg-[#7B5CF0]/[0.06] shadow-xs'
                            : 'border-black/[0.07] bg-white/70 hover:border-black/15'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#17171C]">{src.label}</span>
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-[#8E8E98]">{src.sampleCount} samples</p>
                      </button>
                    );
                  })}
                </div>

                {/* Live Style Fingerprint Card */}
                <div className="rounded-2xl border border-black/10 bg-[#17171C] p-4 text-slate-100">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C4B0FA]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Extracted Style Fingerprint ({selectedSource.label})
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">{selectedSource.method}</span>
                  </div>
                  <p className="mt-3 font-mono text-xs leading-relaxed text-emerald-300">
                    &quot;{selectedSource.summary}&quot;
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
                    <span className="rounded-md bg-white/10 px-2 py-0.5">case_style: lowercase</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5">max_sentences: 3</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5">exclamation_rate: 0.0</span>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onChangeTab('campaign')}
                    className="cursor-pointer rounded-full bg-[#17171C] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-black"
                  >
                    Next: Configure Campaign →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. NEW CAMPAIGN */}
          {activeTab === 'campaign' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <h3 className="text-lg font-semibold text-[#17171C]">Campaign Goal &amp; Channels</h3>
                  <p className="mt-1 text-xs text-[#5A5A66]">
                    Choose whether NORVA routes qualified mentions to your waitlist or desktop installer.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setGoal('waitlist')}
                    className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                      goal === 'waitlist'
                        ? 'border-[#7B5CF0] bg-[#7B5CF0]/[0.06]'
                        : 'border-black/[0.07] bg-white/70 hover:border-black/15'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#17171C]">Waitlist Signups</span>
                      <UserCheck className="h-4 w-4 text-[#7B5CF0]" />
                    </div>
                    <p className="mt-1 text-xs text-[#5A5A66]">
                      Tracks clicks &amp; verified <code className="font-mono">waitlist_signup</code> events.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGoal('downloads')}
                    className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                      goal === 'downloads'
                        ? 'border-[#7B5CF0] bg-[#7B5CF0]/[0.06]'
                        : 'border-black/[0.07] bg-white/70 hover:border-black/15'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#17171C]">App Downloads</span>
                      <Download className="h-4 w-4 text-[#7B5CF0]" />
                    </div>
                    <p className="mt-1 text-xs text-[#5A5A66]">
                      Tracks macOS (<code className="font-mono">.dmg</code>) vs. Windows (<code className="font-mono">.exe</code>).
                    </p>
                  </button>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#17171C]">Target Platforms</label>
                  <div className="flex flex-wrap gap-2.5">
                    {(['reddit', 'x', 'linkedin'] as Platform[]).map((p) => {
                      const active = platforms.includes(p);
                      const label = p === 'reddit' ? 'Reddit (OAuth)' : p === 'x' ? 'X / Twitter' : 'LinkedIn (Assisted)';
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => togglePlatform(p)}
                          className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#17171C] bg-[#17171C] text-white'
                              : 'border-black/[0.08] bg-white/70 text-[#5A5A66] hover:border-black/20'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[#17171C]">Campaign Duration</label>
                    <div className="flex gap-2">
                      {[3, 7, 14, 30].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDurationDays(d)}
                          className={`flex-1 cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                            durationDays === d
                              ? 'border-[#7B5CF0] bg-[#7B5CF0]/10 text-[#7B5CF0]'
                              : 'border-black/[0.08] bg-white/70 text-[#5A5A66]'
                          }`}
                        >
                          {d}d
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-[#17171C]">Anti-Ban Pacing</label>
                    <div className="flex gap-2">
                      {(['conservative', 'standard'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setPacingMode(mode)}
                          className={`flex-1 cursor-pointer rounded-xl border py-2 text-xs font-semibold capitalize ${
                            pacingMode === mode
                              ? 'border-[#7B5CF0] bg-[#7B5CF0]/10 text-[#7B5CF0]'
                              : 'border-black/[0.08] bg-white/70 text-[#5A5A66]'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="liquid-glass-stage flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
                <div>
                  <span className="text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                    Safety &amp; Volume Estimate
                  </span>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between border-b border-black/[0.06] pb-2">
                      <span className="text-[#5A5A66]">Daily Cap / Platform</span>
                      <span className="font-mono font-semibold text-[#17171C]">
                        {pacingMode === 'conservative' ? '3 replies/day' : '5 replies/day'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-black/[0.06] pb-2">
                      <span className="text-[#5A5A66]">Minimum Gap</span>
                      <span className="font-mono font-semibold text-[#17171C]">
                        {pacingMode === 'conservative' ? '90 minutes' : '60 minutes'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-black/[0.06] pb-2">
                      <span className="text-[#5A5A66]">Est. Total Replies ({durationDays}d)</span>
                      <span className="font-mono font-semibold text-[#17171C]">
                        ~{durationDays * platforms.length * (pacingMode === 'conservative' ? 3 : 5)} helpful Q&amp;As
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5A5A66]">Tracking Goal</span>
                      <span className="font-semibold text-[#7B5CF0]">
                        {goal === 'waitlist' ? 'Waitlist Signups' : 'Mac / Win Downloads'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onChangeTab('queue')}
                  className="mt-6 w-full cursor-pointer rounded-full bg-[#17171C] py-2.5 text-xs font-medium text-white transition-colors hover:bg-black"
                >
                  Open Approval Queue →
                </button>
              </div>
            </div>
          )}

          {/* 3. APPROVAL QUEUE */}
          {activeTab === 'queue' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
                <div className="flex flex-wrap gap-2">
                  {queueItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedQueueId(item.id);
                        setIsEditingDraft(false);
                      }}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        item.id === selectedItem.id
                          ? 'border-[#17171C] bg-[#17171C] text-white'
                          : 'border-black/[0.08] bg-white/70 text-[#5A5A66] hover:bg-white'
                      }`}
                    >
                      {item.community} ·{' '}
                      <span className="opacity-75">
                        {item.status === 'approved'
                          ? 'Approved'
                          : item.status === 'skipped'
                            ? 'Skipped'
                            : 'Needs Review'}
                      </span>
                    </button>
                  ))}
                </div>
                <span className="text-xs text-[#8E8E98]">
                  {approvedCount} scheduled · {pendingCount} pending review
                </span>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Left: Original Post + Rules */}
                <div className="liquid-glass-stage flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#17171C] shadow-2xs">
                        {selectedItem.community}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#8E8E98]">
                        {selectedItem.authorHandle}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                    <h4 className="mt-3 text-base font-semibold text-[#17171C]">
                      {selectedItem.postTitle}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A5A66]">
                      {selectedItem.postExcerpt}
                    </p>
                  </div>

                  <div
                    className={`mt-5 rounded-xl border p-3 text-xs ${
                      selectedItem.allowsLinks
                        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-900'
                        : 'border-amber-500/25 bg-amber-500/10 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {selectedItem.allowsLinks ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      Community Rule Check ({selectedItem.allowsLinks ? 'allows_links = true' : 'allows_links = false'})
                    </div>
                    <p className="mt-1 opacity-90">{selectedItem.ruleNotes}</p>
                  </div>
                </div>

                {/* Right: Drafted Human Reply */}
                <div className="flex flex-col justify-between rounded-2xl border border-black/[0.07] bg-white/80 p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                        Drafted Reply (Voice DNA)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          answers_question: true
                        </span>
                        <span className="rounded-full bg-[#7B5CF0]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7B5CF0]">
                          {containsSlop ? 'Slop detected' : '0 AI-slop'}
                        </span>
                      </div>
                    </div>

                    {isEditingDraft ? (
                      <textarea
                        rows={6}
                        value={editDraftValue}
                        onChange={(e) => setEditDraftValue(e.target.value)}
                        className="mt-3 w-full rounded-xl border border-[#7B5CF0] bg-white p-3 text-sm leading-relaxed text-[#17171C] focus:outline-none"
                      />
                    ) : (
                      <div className="mt-3 rounded-xl border border-black/[0.06] bg-[#FAF9F7] p-4 text-sm leading-relaxed text-[#17171C]">
                        {selectedItem.draftText}
                      </div>
                    )}

                    {selectedItem.scheduledFor && (
                      <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <Clock className="h-3.5 w-3.5" />
                        Status: {selectedItem.scheduledFor}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4">
                    {isEditingDraft ? (
                      <>
                        <button
                          type="button"
                          onClick={saveEditAndApprove}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white hover:bg-black"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save &amp; Approve (Updates Voice DNA)
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingDraft(false)}
                          className="cursor-pointer rounded-full border border-black/10 px-3.5 py-2 text-xs font-medium text-[#5A5A66] hover:bg-black/5"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApprove(selectedItem.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17171C] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-black"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve &amp; Schedule
                        </button>
                        <button
                          type="button"
                          onClick={startEditing}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#17171C] hover:bg-black/[0.03]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(selectedItem.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#17171C] hover:bg-black/[0.03]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSkip(selectedItem.id)}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[#8E8E98] hover:bg-black/5"
                        >
                          <X className="h-3.5 w-3.5" />
                          Skip
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. LIVE ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-[#17171C]">
                    Verified Conversion Funnel ({productName})
                  </h3>
                  <p className="text-xs text-[#5A5A66]">
                    Bot-filtered <code className="font-mono">/r/&lt;tracking_ref&gt;</code> clicks separated from server-verified <code className="font-mono">POST /api/conversions</code> events.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <BarChart3 className="h-3.5 w-3.5" />
                  100% Verified Events
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Posts Discovered', value: '184', sub: 'Filtered for relevance & rules' },
                  { label: 'Human Replies Posted', value: `${41 + approvedCount}`, sub: '90m+ gap · 0 spam flags' },
                  { label: 'Waitlist Signups', value: '63', sub: 'Verified via x-norva-secret', accent: true },
                  { label: 'App Downloads', value: '38', sub: '26 macOS (.dmg) · 12 Win (.exe)', accent: true },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-2xl border p-4 ${
                      stat.accent
                        ? 'border-[#7B5CF0]/25 bg-[#7B5CF0]/[0.05]'
                        : 'border-black/[0.07] bg-white/80'
                    }`}
                  >
                    <span className="text-xs font-medium text-[#5A5A66]">{stat.label}</span>
                    <div className="mt-1 text-3xl font-semibold text-[#17171C]">{stat.value}</div>
                    <span className="mt-1 block text-[11px] text-[#8E8E98]">{stat.sub}</span>
                  </div>
                ))}
              </div>

              <div className="liquid-glass-stage rounded-2xl p-4">
                <div className="mb-3 text-xs font-semibold text-[#17171C]">Attribution by Platform</div>
                <div className="space-y-2.5 text-xs">
                  {[
                    { name: 'Reddit (r/SaaS, r/productivity)', clicks: 198, signups: 41, downloads: 24, pct: 68 },
                    { name: 'X / Twitter (Build in Public)', clicks: 89, signups: 16, downloads: 11, pct: 24 },
                    { name: 'LinkedIn (Assisted Open)', clicks: 31, signups: 6, downloads: 3, pct: 8 },
                  ].map((row) => (
                    <div key={row.name} className="rounded-xl border border-black/[0.06] bg-white/85 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-medium text-[#17171C]">
                        <span>{row.name}</span>
                        <span className="font-mono text-[#5A5A66]">
                          {row.clicks} clicks → {row.signups} signups · {row.downloads} downloads
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06]">
                        <div className="h-full rounded-full bg-[#7B5CF0]" style={{ width: `${row.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. SAFETY & WEBHOOKS */}
          {activeTab === 'safety' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="liquid-glass-stage flex items-center justify-between rounded-2xl p-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#17171C]">
                      <Shield className="h-4 w-4 text-[#7B5CF0]" />
                      Emergency Pause Switch
                    </div>
                    <p className="mt-0.5 text-xs text-[#5A5A66]">
                      Instantly halts all scheduled <code className="font-mono">reply_queue</code> dispatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmergencyPaused((v) => !v)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                      emergencyPaused
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    {emergencyPaused ? (
                      <>
                        <PlayCircle className="h-4 w-4" />
                        Resume Campaigns
                      </>
                    ) : (
                      <>
                        <PauseCircle className="h-4 w-4" />
                        Emergency Pause
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white/75 p-4">
                  <div className="text-[11px] font-semibold tracking-wider text-[#8E8E98] uppercase">
                    Connected Account Readiness
                  </div>
                  {[
                    { handle: 'u/founder_dev (Reddit)', meta: 'Karma: 420 · 2/3 today', status: 'Ready' },
                    { handle: '@founder_builds (X)', meta: 'Followers: 1,140 · 1/3 today', status: 'Ready' },
                    { handle: 'u/new_alt (Reddit)', meta: 'Karma: 18 (<50 warmup)', status: 'No-link Q&A only' },
                  ].map((acc) => (
                    <div
                      key={acc.handle}
                      className="flex items-center justify-between rounded-xl border border-black/[0.05] bg-[#FAF9F7] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#17171C]">{acc.handle}</div>
                        <div className="text-[#8E8E98]">{acc.meta}</div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                          acc.status === 'Ready'
                            ? 'bg-emerald-500/10 text-emerald-700'
                            : 'bg-amber-500/10 text-amber-800'
                        }`}
                      >
                        {acc.status === 'Ready' ? (
                          <Activity className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {acc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-[#17171C] p-5 text-slate-100 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-medium text-[#C4B0FA]">
                    Server-to-Server Conversion Webhook
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">POST /api/conversions</span>
                </div>
                <pre className="mt-4 overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
{`curl -X POST https://app.norva.ai/api/conversions \\
  -H "Content-Type: application/json" \\
  -H "x-norva-secret: $NORVA_WEBHOOK_SECRET" \\
  -d '{
    "event_type": "waitlist_signup",
    "tracking_ref": "norva_rd_9a8f12",
    "os_platform": "mac"
  }'`}
                </pre>
                <p className="mt-4 text-xs text-slate-400">
                  Never embed <code className="text-slate-200">x-norva-secret</code> in client JS or{' '}
                  <code className="text-slate-200">.dmg/.exe</code> installers. Call from your backend or let{' '}
                  <code className="text-slate-200">/r/&lt;tracking_ref&gt;</code> log bot-filtered redirects.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
