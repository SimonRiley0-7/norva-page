import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Instagram, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { createRazorpayOrder, verifyRazorpayPayment } from '../lib/instagramLeads';
import '../components/ui/liquid-glass-sign-in-utils/liquid-glass-sign-in.css';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

const PACK_STEPS = [10, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const PRESET_AMOUNTS = [10, 300, 500, 900];

function getLeadsForPack(amountInr: number): number {
  if (amountInr === 10) return 25;
  return 250 + ((amountInr - 100) / 100) * 100;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PRICING_GLASS_CSS = `
.nv-pricing-panel {
  max-width: 1040px !important;
  padding: 0 !important;
  overflow: hidden;
}
.nv-glass-sweep {
  position: absolute;
  top: -12%;
  bottom: -12%;
  left: 0;
  width: 65%;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    100deg,
    transparent 20%,
    rgba(255, 255, 255, 0.16) 42%,
    rgba(255, 255, 255, 0.48) 50%,
    rgba(255, 255, 255, 0.16) 58%,
    transparent 80%
  );
  animation: nv-sweep 0.9s cubic-bezier(0.65, 0, 0.35, 1) both;
}
@keyframes nv-sweep {
  from { transform: translateX(-160%); }
  to { transform: translateX(210%); }
}
.nv-dark-glass {
  background:
    radial-gradient(80% 45% at 15% 0%, rgba(123, 92, 240, 0.24), transparent 65%),
    linear-gradient(155deg, rgba(28, 28, 35, 0.80), rgba(16, 16, 21, 0.88));
  -webkit-backdrop-filter: blur(14px) saturate(165%);
  backdrop-filter: blur(14px) saturate(165%);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.18);
}
`;

export function PricingPage({
  onNavigate,
}: {
  onNavigate: (path: string) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const [stepIndex, setStepIndex] = useState(0); // Default ₹10 = 25 leads (testing pack)
  const [sweepKey, setSweepKey] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const amount = PACK_STEPS[stepIndex] ?? 10;
  const leadsCount = getLeadsForPack(amount);
  const perLeadCost = (amount / leadsCount).toFixed(2);
  const progressPct = (stepIndex / (PACK_STEPS.length - 1)) * 100;

  const updateStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(PACK_STEPS.length - 1, nextIdx));
    if (clamped !== stepIndex) {
      setStepIndex(clamped);
      setSweepKey((k) => k + 1);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  };

  const handleCheckout = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!supabase) {
      setErrorMsg('Authentication is not configured.');
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (!session?.user) {
      sessionStorage.setItem('norva_post_login_redirect', '/pricing');
      onNavigate('/login');
      return;
    }

    setProcessing(true);
    try {
      const [loaded, order] = await Promise.all([
        loadRazorpayScript(),
        createRazorpayOrder(amount),
      ]);

      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout. Please check your connection and try again.');
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount_paise,
        currency: order.currency,
        name: 'Norva',
        description: `Instagram Pilot — ${order.leads.toLocaleString('en-IN')} verified leads`,
        order_id: order.order_id,
        prefill: {
          email: session.user.email || '',
          name:
            (session.user.user_metadata?.full_name as string) ||
            (session.user.user_metadata?.name as string) ||
            '',
        },
        theme: { color: '#7B5CF0' },
        modal: {
          ondismiss: () => {
            setProcessing(false);
          },
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await verifyRazorpayPayment({
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            const balInr = (verified.wallet.wallet_balance_paise / 100).toFixed(2);
            setSuccessMsg(
              `Payment verified! Credited ₹${amount} (${order.leads.toLocaleString('en-IN')} leads). Wallet balance: ₹${balInr}. Redirecting to Instagram Leads...`,
            );
            setTimeout(() => {
              onNavigate('/app#leads');
            }, 600);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Payment verification failed.');
          } finally {
            setProcessing(false);
          }
        },
      });

      rzp.on('payment.failed', () => {
        setErrorMsg('Payment was cancelled or failed. No amount was deducted.');
        setProcessing(false);
      });

      rzp.open();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not start Razorpay checkout.');
      setProcessing(false);
    }
  };

  return (
    <section className="lgs relative z-10 !block !min-h-screen px-5 pt-32 pb-24 sm:px-6 md:pt-40">
      <style>{PRICING_GLASS_CSS}</style>

      {/* Exact Login-page Liquid Glass background: floating aurora blobs + subtle 32px grid */}
      <div className="lgs__aurora" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="lgs__lines" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-[1040px]">
        {/* Centered Editorial Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto mb-12 max-w-[600px] text-center"
        >
          <div className="liquid-glass-pill mb-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium text-[#6B4CE6]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Pay-As-You-Go · Credits Never Expire</span>
          </div>
          <h1 className="text-[38px] leading-[1.1] font-medium tracking-tight text-[#17171C] sm:text-[50px]">
            Simple{' '}
            <span className="font-serif font-normal text-[#7B5CF0] italic">Pricing</span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5A5A66] sm:text-[16px]">
            Slide to pick your Instagram lead pack. No monthly subscription — only pay for verified
            business leads delivered.
          </p>
        </motion.div>

        {/* Liquid Glass 2-Column Split (Steady, no tilt/glare — matching Login page .lgs__panel) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="lgs__panel nv-pricing-panel mx-auto grid lg:grid-cols-[1.15fr_0.85fr]"
        >
          {sweepKey > 0 && !reduce && <div key={sweepKey} className="nv-glass-sweep" aria-hidden="true" />}

          {/* Left: Frosted Interactive Pack Configurator */}
          <div className="relative z-2 flex flex-col justify-between p-7 sm:p-10">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/75 bg-white/50 text-[#7B5CF0] shadow-xs backdrop-blur-md">
                    <Instagram className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-[#17171C]">
                      Instagram Pilot
                    </h2>
                    <p className="text-xs text-[#5A5A66]">Verified local businesses & AI intro DMs</p>
                  </div>
                </div>

                <span className="rounded-full border border-[#7B5CF0]/25 bg-white/55 px-3 py-1 text-xs font-semibold tabular-nums text-[#6B4CE6] backdrop-blur-md">
                  ₹{perLeadCost} / lead
                </span>
              </div>

              {/* Big Price + Leads Display */}
              <div className="mt-8 flex flex-wrap items-baseline justify-between gap-4 border-b border-black/[0.06] pb-7">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.08em] text-[#8E8E98] uppercase">
                    One-time pack
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-[48px] leading-none font-semibold tracking-tight tabular-nums text-[#17171C]">
                      ₹{amount}
                    </span>
                    <span className="text-sm font-medium text-[#72727F]">INR</span>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-semibold tracking-[0.08em] text-[#8E8E98] uppercase">
                    Leads included
                  </div>
                  <div className="mt-1.5 text-[28px] leading-none font-semibold tracking-tight tabular-nums text-[#7B5CF0]">
                    {leadsCount.toLocaleString('en-IN')}{' '}
                    <span className="text-base font-medium text-[#5A5A66]">leads</span>
                  </div>
                </div>
              </div>

              {/* Quick Preset Pills */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5A5A66]">Choose pack size</span>
                <div className="inline-flex rounded-full border border-white/70 bg-white/40 p-1 backdrop-blur-md">
                  {PRESET_AMOUNTS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateStep(PACK_STEPS.indexOf(val))}
                      className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium tabular-nums transition-all ${
                        amount === val
                          ? 'bg-[#17171C] text-white shadow-xs'
                          : 'text-[#5A5A66] hover:text-[#17171C]'
                      }`}
                    >
                      ₹{val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Smooth Gradient Slider */}
              <div className="mt-5">
                <input
                  type="range"
                  min={0}
                  max={PACK_STEPS.length - 1}
                  step={1}
                  value={stepIndex}
                  onChange={(e) => updateStep(Number(e.target.value))}
                  aria-label="Select Instagram lead pack price"
                  style={{
                    background: `linear-gradient(to right, #7B5CF0 0%, #7B5CF0 ${progressPct}%, rgba(23,23,28,0.12) ${progressPct}%, rgba(23,23,28,0.12) 100%)`,
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full accent-[#7B5CF0]"
                />
                <div className="mt-2.5 flex justify-between text-[11px] font-medium tabular-nums text-[#8E8E98]">
                  <span>₹10 · 25</span>
                  <span>₹300 · 450</span>
                  <span>₹500 · 650</span>
                  <span>₹700 · 850</span>
                  <span>₹900 · 1,050</span>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                disabled={processing}
                onClick={handleCheckout}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#17171C] text-sm font-medium text-white shadow-[0_10px_24px_-8px_rgba(23,23,28,0.45)] transition-all hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Opening Razorpay...</span>
                  </>
                ) : (
                  <>
                    <span>
                      Get {leadsCount.toLocaleString('en-IN')} Leads for ₹{amount}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-[#72727F]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Zero deduction on failed or empty searches</span>
              </div>
            </div>
          </div>

          {/* Right: Dark Frosted Liquid Glass Feature Breakdown */}
          <div className="nv-dark-glass relative z-2 flex flex-col justify-between p-7 text-white sm:p-10">
            <div>
              <div className="text-[11px] font-semibold tracking-[0.08em] text-[#C4B0FA] uppercase">
                Everything Included
              </div>
              <h3 className="mt-2 font-serif text-[26px] leading-snug font-normal text-white">
                Built for real replies.
              </h3>

              <ul className="mt-7 space-y-4">
                {[
                  `${leadsCount.toLocaleString('en-IN')} verified local businesses`,
                  'Official @handles & public contacts',
                  'AI intro DMs in your Voice DNA',
                  '1-click Assisted Send & CSV export',
                ].map((title) => (
                  <li key={title} className="flex items-center gap-3">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7B5CF0]/25 text-[#C4B0FA]">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-sm font-medium text-white/90">{title}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-center">
              <div>
                <div className="text-base font-semibold text-white">0%</div>
                <div className="text-[11px] text-white/55">Monthly lock-in</div>
              </div>
              <div>
                <div className="text-base font-semibold tabular-nums text-[#C4B0FA]">₹{perLeadCost}</div>
                <div className="text-[11px] text-white/55">Per lead</div>
              </div>
              <div>
                <div className="text-base font-semibold text-white">Never</div>
                <div className="text-[11px] text-white/55">Credits expire</div>
              </div>
            </div>
          </div>
        </motion.div>

        {errorMsg && (
          <div className="mx-auto mt-6 max-w-[620px] rounded-2xl border border-rose-500/30 bg-white/90 px-5 py-3.5 text-center text-sm text-rose-700 shadow-xs backdrop-blur-md">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mx-auto mt-6 max-w-[640px] rounded-2xl border border-emerald-500/30 bg-white/90 px-5 py-3.5 text-center text-sm text-[#17171C] shadow-xs backdrop-blur-md">
            {successMsg}{' '}
            <button
              type="button"
              onClick={() => onNavigate('/app')}
              className="ml-1 cursor-pointer font-semibold text-[#7B5CF0] underline"
            >
              Open Instagram Leads →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
