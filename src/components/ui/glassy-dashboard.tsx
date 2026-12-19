"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  Command,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  Filter,
  LayoutDashboard,
  Linkedin,
  ListChecks,
  Loader2,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  clearInstagramLeads,
  findInstagramLeads,
  getUserWallet,
  listInstagramLeads,
  regenerateInstagramDraft,
  setUserBudgetCap,
  updateInstagramLead,
  type InstagramCustomerSummary,
  type InstagramLead,
  type InstagramLeadStatus,
  type UserWalletState,
} from "../../lib/instagramLeads";
import {
  assistLinkedInPost,
  clearLinkedInOpportunities,
  findLinkedInOpportunities,
  generateLinkedInPost,
  listLinkedInOpportunities,
  redraftLinkedInOpportunity,
  updateLinkedInOpportunity,
  type LinkedInOpportunity,
  type LinkedInOpportunityStatus,
  type LinkedInStartupContext,
} from "../../lib/linkedinLeads";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

export interface GlassyDashboardProps {
  workspaceName?: string;
  panelFrost?: number;
  initialTheme?: "light" | "dark";
  userName?: string;
  userEmail?: string;
  authProvider?: string;
  onEditName?: () => void;
  onReopenOnboarding?: () => void;
  onSaveStyleRule?: (ruleText: string, threadRef?: string) => Promise<void> | void;
  onSignOut?: () => void;
}

const dashboardStyles = `
.gd-app {
  --gd-ink: #17171c;
  --gd-muted: #5a5a66;
  --gd-line: rgb(23 23 28 / 10%);
  --gd-grid: rgb(123 92 240 / 15%);
  --gd-rim: rgb(255 255 255 / 78%);
  --gd-edge-light: rgb(255 255 255 / 92%);
  --gd-edge-shade: rgb(23 23 28 / 8%);
  --gd-gloss: rgb(255 255 255 / 55%);
  --gd-frame: rgb(250 249 247 / 54%);
  --gd-rail: rgb(255 255 255 / 66%);
  --gd-card: rgb(255 255 255 / 64%);
  --gd-card-light: rgb(255 255 255 / 48%);
  --gd-raised: rgb(255 255 255 / 88%);
  --gd-inner: rgb(246 244 252 / 62%);
  --gd-surface: #faf9f7;
  --gd-track: rgb(23 23 28 / 10%);
  --gd-primary: #17171c;
  --gd-primary-ink: #ffffff;
  --gd-pick: #ffffff;
  --gd-pick-ink: #17171c;
  --gd-coral: #7b5cf0;
  --gd-teal: #059669;
  --gd-ochre: #d97706;
  --gd-graph-ink: #3f3d56;
  --gd-focus: #7b5cf0;
  --gd-dark-shadow: 23 23 28;
  inline-size: 100%;
  min-inline-size: 0;
  flex: 1 1 100%;
  position: relative;
  isolation: isolate;
  min-block-size: 100svh;
  background: transparent;
  color: var(--gd-ink);
  color-scheme: light;
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.gd-serif {
  font-family: 'Instrument Serif', Georgia, serif !important;
  font-style: italic;
  font-weight: 400 !important;
  color: var(--gd-coral);
  letter-spacing: -0.01em !important;
}
.gd-app[data-theme="dark"] {
  --gd-ink: #f6f5fb;
  --gd-muted: #b6b3c8;
  --gd-line: rgb(255 255 255 / 12%);
  --gd-grid: rgb(196 176 250 / 16%);
  --gd-rim: rgb(255 255 255 / 18%);
  --gd-edge-light: rgb(255 255 255 / 26%);
  --gd-edge-shade: rgb(0 0 0 / 35%);
  --gd-gloss: rgb(255 255 255 / 10%);
  --gd-frame: rgb(18 20 34 / 64%);
  --gd-rail: rgb(22 24 40 / 68%);
  --gd-card: rgb(28 30 48 / 64%);
  --gd-card-light: rgb(44 46 72 / 36%);
  --gd-raised: rgb(42 45 68 / 86%);
  --gd-inner: rgb(35 38 58 / 58%);
  --gd-surface: #151726;
  --gd-track: rgb(255 255 255 / 13%);
  --gd-primary: #c4b0fa;
  --gd-primary-ink: #12131f;
  --gd-pick: #ffffff;
  --gd-pick-ink: #17171c;
  --gd-coral: #a78bfa;
  --gd-teal: #34d399;
  --gd-ochre: #fbbf24;
  --gd-graph-ink: #cbd5e1;
  --gd-focus: #c4b0fa;
  --gd-dark-shadow: 4 5 12;
  background: #0b0d17;
  color-scheme: dark;
}

.gd-app *, .gd-app *::before, .gd-app *::after { box-sizing: border-box; }
.gd-app :where(button, input, select) { color: inherit; font: inherit; }
.gd-app :where(button, a, input, select):focus-visible { outline: 2px solid var(--gd-focus); outline-offset: 3px; }
.gd-app a { color: inherit; text-decoration: none; }
.gd-app button { cursor: pointer; }
.gd-app :where(h1, h2, h3, p, figure) { margin: 0; }
.gd-app svg { flex: none; }
.gd-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.gd-aurora-bg {
  position: fixed;
  z-index: -2;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(circle at 14% 16%, rgba(123, 92, 240, 0.22), transparent 44%),
    radial-gradient(circle at 86% 18%, rgba(196, 176, 250, 0.34), transparent 42%),
    radial-gradient(circle at 75% 84%, rgba(56, 189, 248, 0.16), transparent 45%),
    radial-gradient(circle at 22% 82%, rgba(244, 114, 182, 0.12), transparent 42%),
    linear-gradient(160deg, #faf9f7 0%, #f1ecfc 55%, #eef4ff 100%);
}
.gd-app[data-theme="dark"] .gd-aurora-bg {
  background:
    radial-gradient(circle at 16% 16%, rgba(123, 92, 240, 0.34), transparent 45%),
    radial-gradient(circle at 84% 22%, rgba(56, 189, 248, 0.18), transparent 44%),
    radial-gradient(circle at 50% 88%, rgba(167, 139, 250, 0.18), transparent 48%),
    linear-gradient(145deg, #0d1021 0%, #090b14 100%);
}
.gd-surround {
  inline-size: min(calc(100% - 100px), 1320px);
  margin-inline: auto;
  padding-block: 96px 24px;
}
.gd-top, .gd-dock {
  border: 1px solid var(--gd-rim);
  background: linear-gradient(165deg, var(--gd-gloss), transparent 32% 73%, var(--gd-gloss)), var(--gd-rail);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 -2px 5px var(--gd-gloss), 0 7px 24px rgb(var(--gd-dark-shadow) / 10%);
  backdrop-filter: blur(18px) saturate(1.4);
  -webkit-backdrop-filter: blur(18px) saturate(1.4);
}
.gd-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 400px) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-block-size: 60px;
  border-radius: 999px;
  padding: 6px 10px 6px 14px;
}
.gd-brand { display: flex; align-items: center; gap: 10px; min-inline-size: 0; padding-inline-start: 3px; }
.gd-logo {
  inline-size: 35px; block-size: 35px; display: grid; place-items: center;
  border-radius: 50%; background: var(--gd-pick); color: var(--gd-pick-ink);
  box-shadow: inset 0 0 0 1px var(--gd-gloss), 0 2px 7px rgb(var(--gd-dark-shadow) / 10%);
}
.gd-brand strong { display: block; font-size: 13px; letter-spacing: .02em; line-height: 1.1; font-weight: 600; }
.gd-brand small { display: block; margin-block-start: 2px; font-size: 10.5px; color: var(--gd-muted); font-weight: 400; }
.gd-ask {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-block-size: 42px;
  max-inline-size: 100%;
  border: 1px solid var(--gd-line);
  border-radius: 999px;
  background: var(--gd-inner);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
  padding: 4px 13px 4px 9px;
  text-align: start;
}
.gd-ask:hover, .gd-icon-button:hover { background: var(--gd-raised); }
.gd-orb {
  flex: none;
  inline-size: 24px;
  block-size: 24px;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 32% 24%, #faf7fe 5%, #a5b4fc 28%, transparent 58%),
    radial-gradient(ellipse at 67% 54%, #e1b7f9, #7b5cf0 55%, #353467 82%);
  box-shadow: inset 0 0 0 .75px rgb(246 245 255 / 75%), inset 0 -2px 5px #604db4, 0 0 0 3px rgb(123 92 240 / 14%), 0 2px 8px rgb(123 92 240 / 32%);
}
.gd-prompt {
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-size: 12px; font-weight: 500;
  animation: gd-prompt-in .74s steps(28, end) both;
}
@keyframes gd-prompt-in { from { clip-path: inset(0 100% 0 0); } }
.gd-ask-search { margin-inline-start: auto; width: 15px; height: 15px; color: var(--gd-muted); }
.gd-top-actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
.gd-icon-button {
  position: relative; min-inline-size: 40px; min-block-size: 40px; display: inline-grid; place-items: center;
  border-radius: 999px; border: 1px solid var(--gd-line); padding: 0; background: var(--gd-inner);
}
.gd-icon-button svg { width: 16px; height: 16px; stroke-width: 1.8; }
.gd-notices { background: var(--gd-raised); }
.gd-notices i {
  position: absolute; block-size: 6px; inline-size: 6px; inset: 8px 8px auto auto; border-radius: 50%;
  background: var(--gd-coral); box-shadow: 0 0 0 2px var(--gd-surface);
}
.gd-user-pill {
  display: inline-flex; align-items: center; gap: 7px;
  min-block-size: 40px; border-radius: 999px; border: 1px solid var(--gd-line);
  background: var(--gd-inner); padding: 3px 12px 3px 5px; font-size: 12px; font-weight: 500;
}
.gd-user-pill:hover { background: var(--gd-raised); }
.gd-user-avatar {
  inline-size: 28px; block-size: 28px; border-radius: 50%; display: grid; place-items: center;
  background: #7b5cf0; color: #fff; font-size: 11px; font-weight: 600;
}

.gd-stage-wrap { position: relative; margin-block: 12px 0; }
.gd-stage {
  color: var(--gd-ink);
  border: 1px solid var(--gd-rim);
  border-radius: 34px;
  background:
    linear-gradient(148deg, var(--gd-gloss), transparent 19% 77%, color-mix(in srgb, var(--gd-gloss) 48%, transparent)),
    var(--gd-frame);
  box-shadow: inset 1px 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade),
    inset 0 0 7px var(--gd-gloss),
    0 1px 3px rgb(var(--gd-dark-shadow) / 8%), 0 24px 72px rgb(var(--gd-dark-shadow) / 10%);
  backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.3);
  -webkit-backdrop-filter: blur(var(--gd-panel-frost, 18px)) saturate(1.3);
}
.gd-stage-scroll {
  block-size: max(605px, min(850px, calc(100svh - 165px)));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gd-line) transparent;
  border-radius: inherit;
  padding: clamp(20px, 2.2vw, 34px) clamp(24px, 3vw, 46px) 40px;
}
.gd-view-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 22px;
  margin-block-end: 20px;
}
.gd-view-head h1 {
  font-size: clamp(30px, 3.2vw, 44px);
  font-weight: 500;
  line-height: 1.06;
  letter-spacing: -.025em;
}
.gd-view-head p { color: var(--gd-muted); font-size: 13px; margin-block-start: 6px; }
.gd-view-actions { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 7px; }
.gd-period {
  display: inline-flex; align-items: center; padding: 3px; border-radius: 999px;
  border: 1px solid var(--gd-rim); background: var(--gd-inner);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-period button {
  min-block-size: 34px; min-inline-size: 56px; border: 0; border-radius: 999px; background: transparent;
  padding: 0 11px; font-size: 11.5px; font-weight: 500; white-space: nowrap;
}
.gd-period button[aria-pressed="true"] { background: var(--gd-primary); color: var(--gd-primary-ink); }
.gd-period button[aria-pressed="false"]:hover { background: var(--gd-inner); }

.gd-primary, .gd-secondary {
  display: inline-flex; justify-content: center; align-items: center; gap: 7px;
  min-block-size: 38px; padding: 7px 13px;
  font-size: 12px; font-weight: 500; line-height: 1.2; border-radius: 999px;
  border: 1px solid transparent;
}
.gd-primary { background: var(--gd-primary); color: var(--gd-primary-ink); }
.gd-secondary { background: var(--gd-raised); border-color: var(--gd-rim); color: var(--gd-ink); }
.gd-primary:hover { filter: brightness(1.12); }
.gd-secondary:hover { background: var(--gd-surface); }
.gd-primary svg, .gd-secondary svg { width: 14px; height: 14px; }
.gd-export { white-space: nowrap; }
.gd-content { min-inline-size: 0; }
.gd-analytics, .gd-command-grid, .gd-command-side, .gd-summary, .gd-metric-grid, .gd-analytics-grid { display: grid; gap: 12px; }
.gd-command-grid { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr) minmax(0, 1.05fr); align-items: stretch; }
.gd-command-side { grid-column: 1; align-content: start; }
.gd-command-grid > .gd-activity { grid-column: 2 / -1; }
.gd-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 7px; }
.gd-analytics-grid { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); }
.gd-metric-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }

.gd-panel, .gd-metric, .gd-summary {
  min-inline-size: 0;
  border: 1px solid var(--gd-rim);
  border-radius: 22px;
  background: linear-gradient(144deg, var(--gd-card-light), transparent 66%), var(--gd-card);
  box-shadow: inset 0 1px 1px var(--gd-edge-light), inset -1px -1px 1px var(--gd-edge-shade), 0 6px 20px rgb(var(--gd-dark-shadow) / 6%);
}
.gd-summary { border-radius: 22px; background: var(--gd-inner); }
.gd-summary .gd-metric { border-radius: 16px; }
.gd-panel { padding: 16px 18px; }
.gd-panel-head {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start;
  gap: 7px 12px; margin-block-end: 12px;
}
.gd-panel-head h2 { font-size: 14px; font-weight: 500; letter-spacing: -.015em; }
.gd-panel-head p { font-size: 11.5px; color: var(--gd-muted); margin-block-start: 2px; font-weight: 400; }
.gd-metric { display: flex; flex-direction: column; justify-content: space-between; min-block-size: 112px; padding: 12px 13px; }
.gd-metric[data-tone="teal"] {
  --gd-coral: #e9ddff;
  --gd-teal: #d1fae5;
  --gd-muted: #ede9fe;
  color: #fff;
  border-color: rgb(196 176 250 / 55%);
  background: radial-gradient(ellipse at 5% -20%, #9b82f6, transparent 68%), linear-gradient(145deg, #7b5cf0, #4c35a8);
  box-shadow: inset 0 1px 2px rgb(255 255 255 / 35%), 0 8px 20px rgb(123 92 240 / 24%);
}
.gd-metric-head { display: flex; justify-content: space-between; align-items: center; gap: 4px; min-inline-size: 0; font-size: 11.5px; font-weight: 500; }
.gd-metric-icon, .gd-list-icon {
  display: grid; place-items: center; flex: none; color: inherit;
  inline-size: 28px; block-size: 28px; border-radius: 10px;
  background: var(--gd-inner); box-shadow: inset 0 1px 0 var(--gd-gloss);
}
.gd-metric-icon svg, .gd-list-icon svg { width: 14px; height: 14px; }
.gd-metric[data-tone="teal"] .gd-metric-icon { background: rgb(255 255 255 / 18%); }
.gd-metric-value { display: block; font-size: clamp(22px, 2.3vw, 32px); line-height: 1.05; margin-block: 3px 7px; letter-spacing: -.03em; font-weight: 500; }
.gd-summary .gd-metric-value { font-size: clamp(20px, 2vw, 28px); }
.gd-metric-caption, .gd-balance-change { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; color: var(--gd-muted); font-size: 10.5px; font-weight: 400; }
.gd-delta {
  display: inline-flex; align-items: center; gap: 2px; color: var(--gd-teal); font-weight: 600;
  border-radius: 6px; padding: 2px 5px;
  background: color-mix(in srgb, var(--gd-teal) 12%, transparent);
}
.gd-delta[data-attention="true"] { color: var(--gd-coral); background: color-mix(in srgb, var(--gd-coral) 12%, transparent); }
.gd-delta svg { width: 11px; height: 11px; stroke-width: 2.4; }

.gd-balance .gd-panel-head { align-items: center; margin-block-end: 9px; }
.gd-unit { border-radius: 999px; padding: 3px 8px; background: color-mix(in srgb, #7b5cf0 14%, var(--gd-raised)); color: #7b5cf0; font-size: 10px; font-weight: 600; }
.gd-app[data-theme="dark"] .gd-unit { color: #c4b0fa; }
.gd-balance-number { font-size: clamp(32px, 3.6vw, 52px); font-weight: 400; font-family: 'Instrument Serif', Georgia, serif !important; letter-spacing: -.02em; line-height: 1; }
.gd-balance-change { margin-block-start: 7px; }
.gd-balance-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-block: 13px 12px; }
.gd-streams { display: flex; border-radius: 12px; background: var(--gd-inner); padding: 8px 2px; }
.gd-streams div { flex: 1; min-inline-size: 0; padding: 0 7px; }
.gd-streams div + div { border-inline-start: 1px solid var(--gd-line); }
.gd-streams span, .gd-streams strong { display: block; }
.gd-streams span { font-size: 10px; color: var(--gd-muted); }
.gd-streams strong { font-size: 12px; font-weight: 600; margin-block-start: 4px; }
.gd-capacity .gd-panel-head, .gd-approvals .gd-panel-head { margin-block-end: 10px; }
.gd-capacity-track, .gd-mix-track { display: block; height: 7px; border-radius: 999px; overflow: hidden; background: var(--gd-track); }
.gd-capacity-track .gd-fill { display: block; block-size: 100%; border-radius: inherit; background: var(--gd-coral); transform-origin: left center; }
.gd-capacity-label { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px; color: var(--gd-muted); font-size: 10px; margin-top: 8px; }
.gd-capacity-label strong { color: var(--gd-ink); }
.gd-approval-content { display: flex; align-items: center; gap: 9px; min-inline-size: 0; }
.gd-approval-content .gd-list-icon { inline-size: 37px; block-size: 37px; color: var(--gd-coral); background: color-mix(in srgb, var(--gd-coral) 12%, var(--gd-inner)); }
.gd-approval-content div { flex: 1; min-inline-size: 0; }
.gd-approval-content strong, .gd-approval-content small { display: block; }
.gd-approval-content strong { font-size: 12px; font-weight: 800; }
.gd-approval-content small { margin-top: 4px; font-size: 10px; color: var(--gd-muted); }
.gd-statement .gd-panel-head { margin-block-end: 8px; }

.gd-table-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; max-inline-size: 100%; }
.gd-search, .gd-filter {
  display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--gd-line); border-radius: 10px;
  background: var(--gd-inner); min-block-size: 35px; padding: 0 8px;
}
.gd-search svg, .gd-filter svg { width: 13px; height: 13px; color: var(--gd-muted); }
.gd-search input { width: 115px; flex: 1; min-inline-size: 0; border: 0; background: transparent; min-block-size: 33px; }
.gd-search input::placeholder { color: var(--gd-muted); opacity: 1; }
.gd-search input, .gd-filter select { font-size: 11px; }
.gd-filter select { border: 0; background: transparent; padding: 5px 0; min-inline-size: 0; }
.gd-filter select option { color: var(--gd-ink); background: var(--gd-surface); }
.gd-search:focus-within, .gd-filter:focus-within { outline: 2px solid var(--gd-focus); }
.gd-app .gd-search input:focus-visible, .gd-app .gd-filter select:focus-visible { outline: none; }
.gd-table-scroll { max-inline-size: 100%; overflow: auto; scrollbar-width: thin; }
.gd-table-scroll table { inline-size: 100%; border-spacing: 0; text-align: start; }
.gd-table-scroll th, .gd-table-scroll td { padding: 9px 10px; text-align: start; }
.gd-table-scroll th { background: var(--gd-inner); font-size: 10.5px; color: var(--gd-muted); font-weight: 500; }
.gd-table-scroll th:first-child { border-radius: 8px 0 0 8px; }
.gd-table-scroll th:last-child { border-radius: 0 8px 8px 0; }
.gd-table-scroll td { white-space: nowrap; font-size: 11.5px; font-weight: 400; }
.gd-table-scroll td:first-child { font-weight: 500; }
.gd-table-scroll tr + tr td { border-top: 1px solid var(--gd-line); }
.gd-status {
  --gd-status-color: var(--gd-graph-ink);
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 7px; border-radius: 999px; font-size: 10px; font-weight: 780;
  background: color-mix(in srgb, var(--gd-status-color) 11%, var(--gd-inner));
  color: var(--gd-status-color); white-space: nowrap;
}
.gd-status[data-state="teal"] { --gd-status-color: var(--gd-teal); }
.gd-status[data-state="coral"] { --gd-status-color: var(--gd-coral); }
.gd-status i { inline-size: 5px; block-size: 5px; border-radius: 50%; background: currentColor; }
.gd-empty { padding: 12px 3px; color: var(--gd-muted); font-size: 12px; }

.gd-app [data-tone="ink"] { --gd-series: var(--gd-graph-ink); }
.gd-app [data-tone="coral"] { --gd-series: var(--gd-coral); }
.gd-app [data-tone="teal"] { --gd-series: var(--gd-teal); }
.gd-app [data-tone="ochre"] { --gd-series: var(--gd-ochre); }
.gd-legend { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; color: var(--gd-muted); }
.gd-legend span, .gd-device-list button span:first-child { display: inline-flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 740; }
.gd-legend i, .gd-device-list button span:first-child i { inline-size: 7px; block-size: 7px; border-radius: 50%; background: var(--gd-series); }
.gd-stack-meta { display: flex; justify-content: space-between; align-items: center; height: 20px; gap: 4px; }
.gd-chart-readout { font-size: 10px; font-weight: 800; white-space: nowrap; }
.gd-stack-plot { display: grid; grid-template-columns: repeat(var(--gd-series-count), minmax(0, 1fr)); gap: 4px; block-size: 194px; margin-top: 5px; }
.gd-command-chart .gd-stack-plot { block-size: 141px; }
.gd-stack-column { display: flex; flex-direction: column; align-items: center; min-inline-size: 0; border: 0; border-radius: 8px; background: transparent; padding: 3px 0 0; }
.gd-stack-column:is(:focus-visible, :hover, [aria-pressed="true"]) { background: var(--gd-inner); }
.gd-stack-track { display: flex; justify-content: center; align-items: end; flex: 1; inline-size: 100%; border-bottom: 1px solid var(--gd-line); }
.gd-stack-bar {
  display: flex; flex-direction: column; transform-origin: center bottom;
  inline-size: min(65%, 40px); min-inline-size: 6px; border-radius: 6px 6px 3px 3px; overflow: hidden;
}
.gd-stack-bar i { display: block; flex-basis: 0; background: var(--gd-series); min-block-size: 2px; }
.gd-stack-bar i:first-child { background: repeating-linear-gradient(138deg, var(--gd-series) 0 4px, color-mix(in srgb, var(--gd-series) 76%, white) 4px 6px); }
.gd-stack-label { font-size: 9px; color: var(--gd-muted); margin-top: 7px; white-space: nowrap; }
.gd-revenue-main { display: grid; grid-template-columns: 38px minmax(0, 1fr); }
.gd-chart-y { display: flex; flex-direction: column; justify-content: space-between; padding-block: 0; font-size: 10px; color: var(--gd-muted); }
.gd-line-plot { position: relative; min-inline-size: 0; block-size: 208px; }
.gd-line-plot svg { display: block; width: 100%; height: 100%; overflow: visible; }
.gd-grid-line { stroke: var(--gd-grid); stroke-dasharray: 3 4; vector-effect: non-scaling-stroke; }
.gd-chart-path { fill: none; stroke: var(--gd-series); stroke-width: 2.5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.gd-line-cursor { stroke: var(--gd-muted); stroke-dasharray: 2 4; vector-effect: non-scaling-stroke; }
.gd-chart-zones { position: absolute; inset: 0; display: flex; align-items: stretch; }
.gd-chart-zones button { flex: 1; min-inline-size: 0; border: 0; background: transparent; padding: 0; border-radius: 2px; }
.gd-line-tooltip {
  pointer-events: none; position: absolute; top: 6px; left: clamp(70px, var(--gd-tooltip-x), calc(100% - 70px)); translate: -50% 0;
  display: grid; gap: 2px; min-inline-size: 132px; padding: 7px 8px; background: var(--gd-surface);
  border: 1px solid var(--gd-line); border-radius: 9px; font-size: 10px; box-shadow: 0 4px 10px rgb(var(--gd-dark-shadow) / 15%);
}
.gd-line-tooltip span { display: flex; justify-content: space-between; gap: 10px; }
.gd-chart-axis { display: flex; justify-content: space-between; margin: 9px 0 0 38px; font-size: 9px; color: var(--gd-muted); }
.gd-device { display: grid; gap: 8px; justify-items: stretch; }
.gd-device-ring { position: relative; inline-size: min(100%, 150px); aspect-ratio: 1; justify-self: center; }
.gd-device-ring svg { display: block; inline-size: 100%; block-size: 100%; }
.gd-device-segment { stroke: var(--gd-series); transition: opacity .2s ease; }
.gd-device-segment[data-muted="true"] { opacity: .29; }
.gd-device-total { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; pointer-events: none; }
.gd-device-total strong { font-size: 24px; line-height: 1.05; letter-spacing: -.02em; font-weight: 500; }
.gd-device-total > span { font-size: 10.5px; margin-top: 5px; color: var(--gd-muted); }
.gd-device-list { display: grid; gap: 2px; }
.gd-device-list button {
  display: grid; grid-template-columns: 66px minmax(0, 1fr) 34px; gap: 7px; align-items: center;
  min-block-size: 32px; text-align: start; background: transparent; border: 0; border-radius: 8px; padding: 3px 6px;
}
.gd-device-list button:is(:hover, [aria-pressed="true"]) { background: var(--gd-inner); }
.gd-device-list button strong { text-align: end; font-weight: 500; font-size: 11.5px; }
.gd-mix-track { height: 4px; }
.gd-mix-track .gd-fill { display: block; block-size: 100%; border-radius: inherit; background: var(--gd-series); transform-origin: left center; }

.gd-lanes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 11px; }
.gd-lanes[data-filtered="true"] { grid-template-columns: minmax(0, 1fr); }
.gd-lane { min-inline-size: 0; border: 1px solid var(--gd-line); background: var(--gd-inner); padding: 10px; border-radius: 18px; }
.gd-lane header { display: flex; align-items: center; gap: 7px; padding: 2px 4px 10px; }
.gd-lane header i { display: inline-grid; place-items: center; border-radius: 8px; width: 25px; height: 25px; color: var(--gd-series); background: color-mix(in srgb, var(--gd-series) 13%, transparent); }
.gd-lane header svg { width: 13px; height: 13px; }
.gd-lane header h3 { min-inline-size: 0; font-size: 12.5px; font-weight: 500; }
.gd-lane header span { margin-inline-start: auto; color: var(--gd-muted); font-size: 11px; font-weight: 500; }
.gd-work-item {
  display: grid; gap: 7px; width: 100%; text-align: start; border-radius: 14px; padding: 12px;
  border: 1px solid var(--gd-rim); background: var(--gd-card);
  box-shadow: inset 0 1px 0 var(--gd-gloss);
  transition: transform .18s ease, background .18s ease;
}
.gd-work-item + .gd-work-item { margin-top: 8px; }
.gd-work-item:hover { background: var(--gd-raised); transform: translateY(-1px); }
.gd-work-titlerow, .gd-work-meta { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }
.gd-work-titlerow strong { font-size: 12.5px; font-weight: 500; line-height: 1.3; }
.gd-work-titlerow svg { width: 14px; height: 14px; color: var(--gd-muted); }
.gd-work-detail { font-size: 11.5px; line-height: 1.48; color: var(--gd-muted); font-weight: 400; }
.gd-work-meta { font-size: 10.5px; font-weight: 500; margin-top: 2px; color: var(--gd-muted); }

.gd-dock {
  position: absolute; z-index: 3;
  display: flex; align-items: center; gap: 3px; padding: 4px; border-radius: 999px;
}
.gd-dock-side { flex-direction: column; left: -24px; top: clamp(66px, 16vh, 153px); }
.gd-dock-bottom { display: none; left: 50%; bottom: -24px; translate: -50% 0; }
.gd-dock a {
  z-index: 1; position: relative; display: flex; gap: 6px; justify-content: center; align-items: center;
  min-inline-size: 44px; min-block-size: 42px; padding: 0 14px; border-radius: 999px;
  font-size: 12px; font-weight: 500; white-space: nowrap;
}
.gd-dock-side a { padding: 0; }
.gd-dock a svg { width: 16px; height: 16px; stroke-width: 1.9; }
.gd-dock a[aria-current="page"] { color: var(--gd-pick-ink); }
.gd-dock a:not([aria-current="page"]):hover { background: var(--gd-inner); }
.gd-dock-indicator {
  position: absolute; inset: 0 auto auto 0; pointer-events: none; visibility: hidden;
  border-radius: 999px; background: var(--gd-pick); box-shadow: inset 0 1px 0 white, 0 2px 8px rgb(var(--gd-dark-shadow) / 14%);
}
.gd-dock-indicator[data-ready="true"] { visibility: visible; transition: transform .36s cubic-bezier(.24, .89, .26, 1), width .36s cubic-bezier(.24, .89, .26, 1), height .36s cubic-bezier(.24, .89, .26, 1); }
.gd-dock-side .gd-dock-text, .gd-dock-short { display: none; }
.gd-dock-tip {
  display: none; position: absolute; left: calc(100% + 7px); z-index: 1; pointer-events: none;
  color: var(--gd-ink); background: var(--gd-surface); padding: 6px 9px; border: 1px solid var(--gd-rim);
  border-radius: 7px; box-shadow: 0 3px 8px rgb(var(--gd-dark-shadow) / 14%);
}
.gd-dock-side a:is(:hover, :focus-visible) .gd-dock-tip { display: inline; }
.gd-footer { padding: 30px 4px 4px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.gd-footer > * {
  border-radius: 999px; padding: 5px 10px; color: var(--gd-ink); font-size: 10px; font-weight: 720;
  background: var(--gd-raised); min-block-size: 24px; display: flex; align-items: center; gap: 5px;
}

.gd-dialog {
  position: fixed; inset: 0; margin: auto;
  max-inline-size: min(calc(100% - 28px), 480px); inline-size: 100%;
  border-radius: 28px; border: 1px solid var(--gd-rim); color: var(--gd-ink); padding: 0;
  background: linear-gradient(155deg, var(--gd-raised), var(--gd-surface));
  backdrop-filter: blur(28px) saturate(1.5);
  -webkit-backdrop-filter: blur(28px) saturate(1.5);
  box-shadow: inset 0 1px 0 var(--gd-edge-light), 0 24px 80px rgb(var(--gd-dark-shadow) / 24%);
  font-family: 'Switzer', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif;
}
.gd-dialog::backdrop { background: rgb(15 16 28 / 36%); backdrop-filter: blur(6px); }
.gd-dialog-inner { padding: 22px; }
.gd-dialog-inner > header { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.gd-dialog-inner h2 { font-size: 23px; font-weight: 500; letter-spacing: -.02em; }
.gd-command-input { inline-size: 100%; padding-inline: 12px; margin-bottom: 12px; min-block-size: 44px; border-radius: 14px; }
.gd-command-input input { min-block-size: 42px; font-size: 13.5px; font-weight: 400; }
.gd-quick-list { display: grid; gap: 7px; }
.gd-quick-list button {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 11px 12px;
  text-align: start; border: 1px solid var(--gd-line); border-radius: 14px; background: var(--gd-inner);
  transition: background .16s ease, border-color .16s ease;
}
.gd-quick-list button:hover { background: var(--gd-raised); border-color: color-mix(in srgb, var(--gd-coral) 35%, var(--gd-line)); }
.gd-quick-list button svg { width: 16px; height: 16px; color: var(--gd-coral); }
.gd-quick-list button div { flex: 1; }
.gd-quick-list strong, .gd-quick-list small { display: block; }
.gd-quick-list strong { font-size: 13px; font-weight: 500; }
.gd-quick-list small { color: var(--gd-muted); margin-top: 2px; font-size: 11.5px; font-weight: 400; }
.gd-work-dialog-description { margin: 12px 0; font-size: 12.5px; line-height: 1.5; }
.gd-work-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 14px; }
.gd-work-facts div { border: 1px solid var(--gd-line); border-radius: 9px; padding: 8px; }
.gd-work-facts dt { font-size: 11px; color: var(--gd-muted); font-weight: 400; }
.gd-work-facts dd { margin: 4px 0 0; font-weight: 500; font-size: 12.5px; }

@media (max-width: 1060px) {
  .gd-surround { inline-size: calc(100% - 74px); }
  .gd-stage-scroll { padding-inline: 28px; }
  .gd-command-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .gd-command-grid > .gd-command-chart { grid-column: 1; }
  .gd-command-side { grid-column: 2; }
  .gd-command-grid > .gd-activity { grid-column: 1 / -1; }
}
@media (max-width: 760px) {
  .gd-surround { padding-top: 84px; padding-bottom: calc(73px + env(safe-area-inset-bottom)); inline-size: calc(100% - 24px); }
  .gd-top { grid-template-columns: minmax(0, 1fr) auto; padding: 7px 9px; gap: 6px 12px; border-radius: 21px; }
  .gd-brand { padding-inline-start: 3px; }
  .gd-ask { grid-area: 2 / 1 / 3 / -1; min-block-size: 41px; }
  .gd-top-actions { grid-area: 1 / 2; }
  .gd-stage { border-radius: 23px; }
  .gd-stage-scroll { block-size: auto; padding: 15px 13px 17px; overflow: visible; }
  .gd-view-head { align-items: flex-start; flex-direction: column; gap: 10px; margin-bottom: 14px; }
  .gd-view-actions { justify-content: flex-start; }
  .gd-command-grid, .gd-analytics-grid { grid-template-columns: minmax(0, 1fr); }
  .gd-command-side, .gd-command-grid > .gd-activity { grid-column: 1; }
  .gd-metric-grid, .gd-lanes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gd-dock-side { display: none; }
  .gd-dock-bottom { display: flex; position: fixed; inset: auto 11px calc(9px + env(safe-area-inset-bottom)); translate: none; justify-content: space-between; }
  .gd-dock-bottom a { flex: 1; flex-direction: column; gap: 2px; padding: 3px 5px; min-block-size: 47px; line-height: 1.2; font-size: 9.5px; }
  .gd-dock-bottom a svg { width: 15px; height: 15px; }
  .gd-dock-bottom .gd-dock-text { display: none; }
  .gd-dock-bottom .gd-dock-short { display: inline; }
  .gd-footer { padding-top: 9px; }
  .gd-lanes { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .gd-app *, .gd-app *::before, .gd-app *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

const periods = ["7 days", "30 days", "90 days"] as const;
type Period = (typeof periods)[number];

const analytics = {
  "7 days": {
    conversions: 41,
    waitlist: 27,
    downloads: 14,
    threads: 64,
    replies: 18,
    replyRate: 28.1,
    convChange: "+14.2%",
    threadChange: "+12",
    replyChange: "+6",
    axis: ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"],
    waitlistSeries: [2, 4, 3, 5, 3, 4, 6],
    downloadSeries: [1, 2, 1, 3, 2, 2, 3],
    redditShare: [58, 63, 61, 57, 59, 64, 60],
    platforms: [56, 30, 14],
  },
  "30 days": {
    conversions: 148,
    waitlist: 98,
    downloads: 50,
    threads: 242,
    replies: 76,
    replyRate: 31.4,
    convChange: "+22.6%",
    threadChange: "+48",
    replyChange: "+19",
    axis: ["Oct 19", "Oct 24", "Oct 29", "Nov 3", "Nov 8", "Nov 13", "Nov 17"],
    waitlistSeries: [9, 12, 11, 16, 14, 17, 19],
    downloadSeries: [5, 6, 5, 8, 7, 9, 10],
    redditShare: [62, 57, 64, 58, 60, 55, 61],
    platforms: [54, 32, 14],
  },
  "90 days": {
    conversions: 412,
    waitlist: 274,
    downloads: 138,
    threads: 690,
    replies: 218,
    replyRate: 34.8,
    convChange: "+31.4%",
    threadChange: "+126",
    replyChange: "+54",
    axis: ["Aug 20", "Sep 4", "Sep 19", "Oct 4", "Oct 19", "Nov 3", "Nov 17"],
    waitlistSeries: [24, 31, 35, 38, 44, 48, 54],
    downloadSeries: [12, 15, 17, 19, 22, 25, 28],
    redditShare: [60, 62, 59, 55, 56, 63, 57],
    platforms: [58, 29, 13],
  },
} satisfies Record<
  Period,
  {
    conversions: number;
    waitlist: number;
    downloads: number;
    threads: number;
    replies: number;
    replyRate: number;
    convChange: string;
    threadChange: string;
    replyChange: string;
    axis: string[];
    waitlistSeries: number[];
    downloadSeries: number[];
    redditShare: number[];
    platforms: number[];
  }
>;

const replyActivity = [
  { label: "Tue", complete: 4, review: 1 },
  { label: "Wed", complete: 6, review: 2 },
  { label: "Thu", complete: 5, review: 1 },
  { label: "Fri", complete: 7, review: 2 },
  { label: "Sat", complete: 4, review: 1 },
  { label: "Sun", complete: 5, review: 2 },
  { label: "Mon", complete: 8, review: 3 },
];

type WorkStatus = "Needs review" | "Scheduled" | "Running" | "Follow-ups";
const workStatuses: WorkStatus[] = ["Needs review", "Scheduled", "Running", "Follow-ups"];

type WorkItem = {
  id: string;
  name: string;
  description: string;
  tool: string;
  owner: string;
  status: WorkStatus;
  timestamp: string;
};

const initialWork: WorkItem[] = [
  {
    id: "NV-104",
    name: "r/SaaS · First 50 beta users",
    description:
      "Draft: \"automod flags direct links fast. answer cleanly first, then share only if they ask.\"",
    tool: "Reddit",
    owner: "Casual DNA",
    status: "Needs review",
    timestamp: "10:42",
  },
  {
    id: "NV-103",
    name: "X · Invoice reminder workflow",
    description:
      "Draft: \"keyword search misses half the threads. matching intent + 90m rhythm saves hours.\"",
    tool: "X",
    owner: "Builder DNA",
    status: "Needs review",
    timestamp: "10:18",
  },
  {
    id: "NV-102",
    name: "r/freelance · Late payment thread",
    description: "Queued for the next 90-minute pacing window.",
    tool: "Reddit",
    owner: "90m Safe",
    status: "Scheduled",
    timestamp: "11:30",
  },
  {
    id: "NV-101",
    name: "LinkedIn · Waitlist attribution",
    description: "Assisted Open draft ready for founder click-to-send.",
    tool: "LinkedIn",
    owner: "Warm DNA",
    status: "Scheduled",
    timestamp: "13:00",
  },
  {
    id: "NV-099",
    name: "r/macapps · Screenshot utility",
    description: "Posted helpful reply · tracking /r/norva-mac link.",
    tool: "Reddit",
    owner: "10 .dmg",
    status: "Running",
    timestamp: "09:52",
  },
  {
    id: "NV-097",
    name: "u/indie_maker_24 replied",
    description: "Asked for the beta link — 2nd-step follow-up drafted.",
    tool: "Reddit",
    owner: "Follow-up",
    status: "Follow-ups",
    timestamp: "09:14",
  },
];

const recentActivity = [
  { id: "ACT-108", event: "Waitlist signup attributed (/r/norva-saas)", source: "Reddit", status: "Complete", time: "10:38" },
  { id: "ACT-107", event: "Helpful reply drafted in Casual DNA", source: "Reddit", status: "Needs review", time: "10:24" },
  { id: "ACT-106", event: "macOS .dmg download verified", source: "X", status: "Complete", time: "10:07" },
  { id: "ACT-105", event: "90m pacing window scheduled", source: "LinkedIn", status: "Scheduled", time: "09:51" },
  { id: "ACT-104", event: "Follow-up question detected", source: "Reddit", status: "Needs review", time: "09:06" },
] as const;

const number = new Intl.NumberFormat("en-US");

type ChartTone = "coral" | "ink" | "teal" | "ochre";
type CountFormat = "number" | "percent";

const formatCount: Record<CountFormat, (value: number) => string> = {
  number: (value) => number.format(Math.round(value)),
  percent: (value) => `${value.toFixed(1)}%`,
};

function Counter({ value, format = "number" }: { value: number; format?: CountFormat }) {
  const text = formatCount[format](value);
  return (
    <>
      <span data-gd-count={value} data-format={format} aria-hidden="true">
        {text}
      </span>
      <span className="gd-sr">{text}</span>
    </>
  );
}

function Legend({ entries }: { entries: { label: string; tone: ChartTone }[] }) {
  return (
    <div className="gd-legend">
      {entries.map(({ label, tone }) => (
        <span key={label}>
          <i data-tone={tone} aria-hidden="true" />
          {label}
        </span>
      ))}
    </div>
  );
}

type Stack = { label: string; lower: number; upper: number };

function StackChart({
  items,
  labels,
  tones,
  format,
  title,
}: {
  items: Stack[];
  labels: [string, string];
  tones: [ChartTone, ChartTone];
  format: (value: number) => string;
  title: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...items.map((item) => item.lower + item.upper)) * 1.12;
  const selected = active === null ? undefined : items[active];

  return (
    <figure className="gd-stack" aria-label={title}>
      <div className="gd-stack-meta">
        <Legend entries={labels.map((label, index) => ({ label, tone: tones[index] }))} />
        {selected && (
          <span className="gd-chart-readout">
            {selected.label} · {format(selected.lower + selected.upper)}
          </span>
        )}
      </div>
      <div
        className="gd-stack-plot"
        style={{ "--gd-series-count": items.length } as CSSProperties}
        onMouseLeave={() => setActive(null)}
      >
        {items.map((item, index) => (
          <button
            type="button"
            className="gd-stack-column"
            key={item.label}
            aria-label={`${item.label}: ${format(item.lower)} ${labels[0]}, ${format(item.upper)} ${labels[1]}`}
            aria-pressed={active === index}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            <span className="gd-stack-track" aria-hidden="true">
              <span
                className="gd-stack-bar"
                style={{ height: `${((item.lower + item.upper) / max) * 100}%` }}
              >
                <i data-tone={tones[1]} style={{ flexGrow: item.upper }} />
                <i data-tone={tones[0]} style={{ flexGrow: item.lower }} />
              </span>
            </span>
            <span className="gd-stack-label" aria-hidden="true">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </figure>
  );
}

type Point = [number, number];

function curve(points: Point[]) {
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M ${x} ${y}`;
    const [previousX, previousY] = points[index - 1];
    const midpoint = (x + previousX) / 2;
    return `${path} C ${midpoint} ${previousY}, ${midpoint} ${y}, ${x} ${y}`;
  }, "");
}

function ConversionLineChart({
  labels,
  waitlist,
  downloads,
}: {
  labels: string[];
  waitlist: number[];
  downloads: number[];
}) {
  const fillId = `conv-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const plotHeight = 204;
  const width = 600;
  const max = Math.max(8, Math.ceil((Math.max(...waitlist, ...downloads) * 1.15) / 5) * 5);
  const points = (values: number[]): Point[] =>
    values.map((value, index) => [
      (index * width) / Math.max(1, values.length - 1),
      plotHeight - (value / max) * plotHeight,
    ]);
  const wPoints = points(waitlist);
  const dPoints = points(downloads);
  const wLine = curve(wPoints);
  const last = ((wPoints.length - 1) * width) / Math.max(1, wPoints.length - 1);
  const point = active === null ? undefined : wPoints[active];
  const dPoint = active === null ? undefined : dPoints[active];
  const ticks = [max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0];

  return (
    <figure className="gd-revenue-chart" aria-label="Waitlist signups and app downloads">
      <div className="gd-revenue-main">
        <div className="gd-chart-y" aria-hidden="true">
          {ticks.map((v, i) => (
            <span key={i}>{v}</span>
          ))}
        </div>
        <div className="gd-line-plot" onMouseLeave={() => setActive(null)}>
          <svg viewBox={`0 0 ${width} ${plotHeight}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
                <stop offset="0" stopColor="var(--gd-coral)" stopOpacity=".30" />
                <stop offset="1" stopColor="var(--gd-coral)" stopOpacity=".02" />
              </linearGradient>
            </defs>
            {ticks.map((_, index) => (
              <line
                className="gd-grid-line"
                key={index}
                x1="0"
                x2={width}
                y1={(plotHeight * index) / 4}
                y2={(plotHeight * index) / 4}
              />
            ))}
            <g className="gd-line-reveal">
              <path d={`${wLine} L ${last} ${plotHeight} H 0 Z`} fill={`url(#${fillId})`} />
              <path className="gd-chart-path" data-tone="coral" d={wLine} />
              <path className="gd-chart-path" data-tone="teal" d={curve(dPoints)} />
            </g>
            {point && dPoint && (
              <g>
                <line className="gd-line-cursor" x1={point[0]} x2={point[0]} y1="0" y2={plotHeight} />
                <circle cx={point[0]} cy={point[1]} r="4" fill="var(--gd-coral)" />
                <circle cx={dPoint[0]} cy={dPoint[1]} r="4" fill="var(--gd-teal)" />
              </g>
            )}
          </svg>
          <div className="gd-chart-zones">
            {labels.map((label, index) => (
              <button
                type="button"
                key={label}
                aria-label={`${label}: ${waitlist[index]} signups, ${downloads[index]} downloads`}
                aria-pressed={active === index}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(index)}
                onClick={() => setActive(index)}
              />
            ))}
          </div>
          {active !== null && (
            <div
              className="gd-line-tooltip"
              style={{ "--gd-tooltip-x": `${(active / (labels.length - 1)) * 100}%` } as CSSProperties}
            >
              <strong>{labels[active]}</strong>
              <span>
                Waitlist <b>{waitlist[active]}</b>
              </span>
              <span>
                Downloads <b>{downloads[active]}</b>
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="gd-chart-axis" aria-hidden="true">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </figure>
  );
}

const platformLabels = ["Reddit", "X", "LinkedIn"];
const platformTones: ChartTone[] = ["coral", "ink", "teal"];

function PlatformMixChart({ mix, total }: { mix: number[]; total: number }) {
  const maskId = `gd-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="gd-device" aria-label="Conversions by platform">
      <div className="gd-device-ring">
        <svg viewBox="0 0 124 124" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <circle
                className="gd-donut-draw"
                cx="62"
                cy="62"
                r="47"
                fill="none"
                stroke="white"
                strokeWidth="15"
                pathLength="100"
                strokeDasharray="100 0"
                transform="rotate(-90 62 62)"
              />
            </mask>
          </defs>
          <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" strokeWidth="14" />
          <g mask={`url(#${maskId})`} transform="rotate(-90 62 62)">
            {mix.map((ratio, index) => (
              <circle
                key={platformLabels[index]}
                cx="62"
                cy="62"
                r="47"
                pathLength="100"
                fill="none"
                strokeWidth="14"
                data-tone={platformTones[index]}
                className="gd-device-segment"
                data-muted={active !== null && index !== active}
                strokeDasharray={`${Math.max(0, ratio - 1.1)} 100`}
                strokeDashoffset={-mix.slice(0, index).reduce((sum, value) => sum + value, 0)}
              />
            ))}
          </g>
        </svg>
        <div className="gd-device-total">
          <strong>
            {active === null ? (
              <Counter value={total} />
            ) : (
              number.format(Math.round((total * mix[active]) / 100))
            )}
          </strong>
          <span>{active === null ? "Conversions" : platformLabels[active]}</span>
        </div>
      </div>
      <div className="gd-device-list">
        {mix.map((ratio, index) => (
          <button
            type="button"
            key={platformLabels[index]}
            aria-pressed={active === index}
            aria-label={`${platformLabels[index]}, ${ratio}%`}
            onClick={() => setActive(active === index ? null : index)}
          >
            <span>
              <i data-tone={platformTones[index]} aria-hidden="true" />
              {platformLabels[index]}
            </span>
            <span className="gd-mix-track" aria-hidden="true">
              <i className="gd-fill" data-tone={platformTones[index]} style={{ width: `${ratio}%` }} />
            </span>
            <strong>{ratio}%</strong>
          </button>
        ))}
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  action,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`gd-panel ${className}`} data-gd-enter>
      <header className="gd-panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

type View = "command" | "trends" | "metrics" | "operations" | "leads" | "linkedin" | "account";

type MetricProps = {
  title: string;
  icon: ReactNode;
  value: number;
  displayValue?: string;
  format?: CountFormat;
  change?: string;
  detail?: string;
  tone?: "teal" | "coral";
};

function Metric({ title, icon, value, displayValue, format, change, detail, tone }: MetricProps) {
  return (
    <article className="gd-metric" data-tone={tone} data-gd-enter>
      <div className="gd-metric-head">
        <span>{title}</span>
        <span className="gd-metric-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <strong className="gd-metric-value">
        {displayValue ?? <Counter value={value} format={format} />}
      </strong>
      <div className="gd-metric-caption">
        {change && (
          <span className="gd-delta" data-attention={tone === "coral"}>
            {change.startsWith("−") ? (
              <ArrowDownRight aria-hidden="true" />
            ) : (
              <ArrowUpRight aria-hidden="true" />
            )}
            {change}
          </span>
        )}
        <span>{detail ?? "vs prior period"}</span>
      </div>
    </article>
  );
}

function Badge({ status }: { status: string }) {
  const color =
    status === "Complete" || status === "Running"
      ? "teal"
      : status === "Needs review" || status === "Follow-ups"
        ? "coral"
        : "ink";
  return (
    <span className="gd-status" data-state={color}>
      <i aria-hidden="true" />
      {status}
    </span>
  );
}

function Activity() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const show = recentActivity.filter(
    (item) =>
      [item.event, item.source, item.status]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (status === "All statuses" || item.status === status),
  );

  return (
    <Panel
      title="Recent activity"
      className="gd-activity"
      action={
        <div className="gd-table-tools">
          <label className="gd-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              placeholder="Search activity"
              aria-label="Search activity"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="gd-filter">
            <Filter aria-hidden="true" />
            <select
              aria-label="Filter activity"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {["All statuses", "Complete", "Needs review", "Scheduled"].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
      }
    >
      <div className="gd-table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Activity</th>
              <th scope="col">Platform</th>
              <th scope="col">Status</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            {show.map((item) => (
              <tr key={item.id}>
                <td>{item.event}</td>
                <td>{item.source}</td>
                <td>
                  <Badge status={item.status} />
                </td>
                <td>{item.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show.length === 0 && (
        <p className="gd-empty" role="status">
          No matching activity.
        </p>
      )}
    </Panel>
  );
}

function CommandView({
  period,
  open,
  reviewCount,
}: {
  period: Period;
  open: (view: View) => void;
  reviewCount: number;
}) {
  const stats = analytics[period];
  return (
    <div className="gd-command-grid">
      <Panel title="Total conversions" className="gd-balance" action={<span className="gd-unit">LIVE</span>}>
        <div className="gd-balance-number">
          <Counter value={stats.conversions} />
        </div>
        <div className="gd-balance-change">
          <span className="gd-delta">
            <ArrowUpRight aria-hidden="true" />
            {stats.convChange}
          </span>
        </div>
        <div className="gd-balance-actions">
          <button type="button" className="gd-primary" onClick={() => open("trends")}>
            View trends <ArrowUpRight aria-hidden="true" />
          </button>
          <button type="button" className="gd-secondary" onClick={() => open("operations")}>
            Queue ({reviewCount}) <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <div className="gd-streams" aria-label="Conversion breakdown">
          <div>
            <span>Waitlist</span>
            <strong>{stats.waitlist}</strong>
          </div>
          <div>
            <span>Downloads</span>
            <strong>{stats.downloads}</strong>
          </div>
          <div>
            <span>Reply rate</span>
            <strong>{stats.replyRate}%</strong>
          </div>
        </div>
      </Panel>

      <div className="gd-summary">
        <Metric
          title="Threads found"
          icon={<Zap />}
          value={stats.threads}
          change={stats.threadChange}
          detail=""
          tone="teal"
        />
        <Metric
          title="Helpful replies"
          icon={<Users />}
          value={stats.replies}
          change={stats.replyChange}
          detail=""
        />
        <Metric
          title="Conversion rate"
          icon={<TrendingUp />}
          value={stats.replyRate}
          format="percent"
          change="+4.2%"
          detail=""
          tone="coral"
        />
        <Metric
          title="Needs review"
          icon={<ListChecks />}
          value={reviewCount}
          detail=""
        />
      </div>

      <Panel title="Reply cadence" className="gd-command-chart">
        <StackChart
          items={replyActivity.map((item) => ({
            label: item.label,
            lower: item.complete,
            upper: item.review,
          }))}
          labels={["Sent", "Review"]}
          tones={["ink", "coral"]}
          format={number.format}
          title="Reply cadence by day"
        />
      </Panel>

      <div className="gd-command-side">
        <Panel title="Platform-safe pacing" className="gd-capacity">
          <div
            className="gd-capacity-track"
            role="meter"
            aria-label="Daily pacing budget"
            aria-valuenow={18}
            aria-valuemin={0}
            aria-valuemax={24}
          >
            <span className="gd-fill" style={{ width: `${(18 / 24) * 100}%` }} />
          </div>
          <div className="gd-capacity-label">
            <span>
              <strong>18</strong> sent today
            </span>
            <span>Auto per platform T&amp;C</span>
          </div>
        </Panel>
        <Panel title="Approval queue" className="gd-approvals">
          <div className="gd-approval-content">
            <span className="gd-list-icon">
              <ShieldCheck aria-hidden="true" />
            </span>
            <div>
              <strong>{reviewCount} drafts waiting</strong>
              <small>Reddit · X · LinkedIn</small>
            </div>
            <button
              type="button"
              className="gd-icon-button"
              aria-label="Open Approval Queue"
              onClick={() => open("operations")}
            >
              <ArrowUpRight aria-hidden="true" />
            </button>
          </div>
        </Panel>
      </div>
      <Activity />
    </div>
  );
}

function AnalyticsMetrics({ period, trend }: { period: Period; trend?: boolean }) {
  const stats = analytics[period];
  return (
    <div className="gd-metric-grid">
      <Metric
        title="Total conversions"
        icon={<Sparkles />}
        value={stats.conversions}
        change={stats.convChange}
        tone="teal"
      />
      {trend ? (
        <>
          <Metric title="Waitlist signups" icon={<Users />} value={stats.waitlist} detail="attributed" />
          <Metric title="App downloads" icon={<Download />} value={stats.downloads} detail=".dmg & .exe" />
          <Metric
            title="Reply conversion"
            icon={<TrendingUp />}
            value={stats.replyRate}
            format="percent"
            detail="per thread"
          />
        </>
      ) : (
        <>
          <Metric title="Threads found" icon={<Eye />} value={stats.threads} change={stats.threadChange} />
          <Metric title="Replies sent" icon={<Zap />} value={stats.replies} change={stats.replyChange} />
          <Metric title="Reply rate" icon={<TrendingUp />} value={stats.replyRate} format="percent" />
        </>
      )}
    </div>
  );
}

function AnalyticsView({
  period,
  type,
}: {
  period: Period;
  type: "trends" | "metrics";
}) {
  const stats = analytics[period];
  const trend = type === "trends";
  return (
    <div className="gd-analytics">
      <AnalyticsMetrics period={period} trend={trend} />
      <div className="gd-analytics-grid">
        <Panel
          title={trend ? "Waitlist signups vs app downloads" : "Conversions by platform"}
          action={
            trend && (
              <Legend
                entries={[
                  { label: "Waitlist", tone: "coral" },
                  { label: "Downloads", tone: "teal" },
                ]}
              />
            )
          }
        >
          {trend ? (
            <ConversionLineChart
              labels={stats.axis}
              waitlist={stats.waitlistSeries}
              downloads={stats.downloadSeries}
            />
          ) : (
            <StackChart
              title="Conversions by platform"
              labels={["Reddit", "X & LinkedIn"]}
              tones={["coral", "ink"]}
              format={number.format}
              items={stats.axis.map((label, index) => {
                const sum = stats.waitlistSeries[index] + stats.downloadSeries[index];
                const lower = Math.round((sum * stats.redditShare[index]) / 100);
                return { label, lower, upper: sum - lower };
              })}
            />
          )}
        </Panel>
        <Panel title="Platform mix" className="gd-device-panel">
          <PlatformMixChart mix={stats.platforms} total={stats.conversions} />
        </Panel>
      </div>
      {!trend && <Activity />}
    </div>
  );
}

const statusStyle: Record<
  WorkStatus,
  { icon: ReactNode; tone: "teal" | "coral" | "ochre" | "ink" }
> = {
  "Needs review": { icon: <ListChecks />, tone: "coral" },
  Scheduled: { icon: <Clock3 />, tone: "ochre" },
  Running: { icon: <Zap />, tone: "teal" },
  "Follow-ups": { icon: <ShieldCheck />, tone: "ink" },
};

function OperationsView({
  work,
  inspect,
}: {
  work: WorkItem[];
  inspect: (item: WorkItem) => void;
}) {
  const [filter, setFilter] = useState<WorkStatus | "All lanes">("All lanes");
  const review = work.filter((item) => item.status === "Needs review").length;
  const tools = new Set(work.map((item) => item.tool)).size;
  const lanes = filter === "All lanes" ? workStatuses : [filter];
  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Conversions" icon={<Sparkles />} value={41} change="+14.2%" detail="last 7 days" tone="teal" />
        <Metric title="Active threads" icon={<Zap />} value={work.length} detail="across 4 lanes" />
        <Metric title="Needs approval" icon={<ListChecks />} value={review} detail="ready to review" />
        <Metric title="Platforms" icon={<ShieldCheck />} value={tools} detail="Reddit · X · LinkedIn" />
      </div>
      <Panel
        title="Approval queue"
        className="gd-board"
        action={
          <label className="gd-filter">
            <Filter aria-hidden="true" />
            <select
              aria-label="Filter queue lanes"
              value={filter}
              onChange={(event) => setFilter(event.target.value as WorkStatus | "All lanes")}
            >
              {["All lanes", ...workStatuses].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        }
      >
        <div className="gd-lanes" data-filtered={filter !== "All lanes"}>
          {lanes.map((lane) => {
            const items = work.filter((item) => item.status === lane);
            return (
              <section className="gd-lane" key={lane} aria-label={lane}>
                <header>
                  <i data-tone={statusStyle[lane].tone} aria-hidden="true">
                    {statusStyle[lane].icon}
                  </i>
                  <h3>{lane}</h3>
                  <span>{items.length}</span>
                </header>
                {items.map((item) => (
                  <button
                    className="gd-work-item"
                    type="button"
                    onClick={() => inspect(item)}
                    key={item.id}
                  >
                    <span className="gd-work-titlerow">
                      <strong>{item.name}</strong>
                      <Ellipsis aria-hidden="true" />
                    </span>
                    <span className="gd-work-detail">{item.description}</span>
                    <span className="gd-work-meta">
                      <span>{item.tool}</span>
                      <span>{item.timestamp}</span>
                    </span>
                  </button>
                ))}
                {items.length === 0 && <p className="gd-empty">Queue clear.</p>}
              </section>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

const IG_STAGE_OPTIONS: Array<{ value: InstagramLeadStatus; label: string }> = [
  { value: "new", label: "Found" },
  { value: "drafted", label: "Drafted" },
  { value: "sent", label: "Sent (Confirmed)" },
  { value: "replied", label: "Replied" },
  { value: "interested", label: "Interested" },
  { value: "signed_up", label: "Signed up (Manual)" },
  { value: "onboarded", label: "Onboarded (Manual)" },
  { value: "not_interested", label: "Not interested / Closed" },
];

const IG_CACHE_KEY = "norva_ig_leads_cache_v1";

function InstagramLeadsView({ onExport }: { onExport: (leads: InstagramLead[]) => void }) {
  const cachedInit = (() => {
    try {
      const raw = sessionStorage.getItem(IG_CACHE_KEY);
      if (raw) return JSON.parse(raw) as { leads?: InstagramLead[]; summary?: InstagramCustomerSummary | null };
    } catch {
      // Ignore storage errors
    }
    return null;
  })();

  const [niche, setNiche] = useState("Cafes & Restaurants");
  const [city, setCity] = useState("Pune");
  const [leads, setLeads] = useState<InstagramLead[]>(cachedInit?.leads || []);
  const [summary, setSummary] = useState<InstagramCustomerSummary | null>(cachedInit?.summary || null);
  const [wallet, setWallet] = useState<UserWalletState | null>(null);
  const [capInput, setCapInput] = useState(() =>
    cachedInit?.summary?.budget_cap_paise !== null && cachedInit?.summary?.budget_cap_paise !== undefined
      ? String(cachedInit.summary.budget_cap_paise / 100)
      : "",
  );
  const [savingCap, setSavingCap] = useState(false);
  const [capNotice, setCapNotice] = useState("");
  const [loading, setLoading] = useState(!cachedInit);
  const [scanning, setScanning] = useState(false);
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draftingId, setDraftingId] = useState<string | null>(null);

  const refreshWallet = useCallback(async () => {
    try {
      const w = await getUserWallet();
      setWallet(w);
      setCapInput(w.budget_cap_paise !== null ? String(w.budget_cap_paise / 100) : "");
    } catch {
      // Ignore if unauthenticated or schema not migrated
    }
  }, []);

  useEffect(() => {
    let active = true;
    listInstagramLeads()
      .then((res) => {
        if (!active) return;
        setLeads(res.leads);
        if (res.summary) {
          setSummary(res.summary);
          setCapInput(
            res.summary.budget_cap_paise !== null && res.summary.budget_cap_paise !== undefined
              ? String(res.summary.budget_cap_paise / 100)
              : "",
          );
        }
        try {
          sessionStorage.setItem(IG_CACHE_KEY, JSON.stringify({ leads: res.leads, summary: res.summary ?? null }));
        } catch {
          // Ignore storage errors
        }
      })
      .catch(() => {
        // Ignore if table not yet migrated
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveCap = async (nextCapInr: number | null) => {
    setSavingCap(true);
    setCapNotice("");
    try {
      const updated = await setUserBudgetCap(nextCapInr);
      setWallet(updated);
      setCapInput(updated.budget_cap_paise !== null ? String(updated.budget_cap_paise / 100) : "");
      setCapNotice(
        updated.budget_cap_paise !== null
          ? `Budget cap set to ₹${(updated.budget_cap_paise / 100).toFixed(2)} (${updated.leads_remaining} leads available now).`
          : `Budget cap cleared (${updated.leads_remaining} leads available from wallet).`,
      );
    } catch (err) {
      setCapNotice(err instanceof Error ? err.message : "Could not update budget cap.");
    } finally {
      setSavingCap(false);
    }
  };

  const handleFind = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanning(true);
    setNotice("");
    try {
      const res = await findInstagramLeads({ niche, city });
      setLeads(res.leads);
      if (res.summary) setSummary(res.summary);
      await refreshWallet();
      setNotice(
        `Found ${res.foundCount} business accounts (${res.filteredOut} blogger/meme pages filtered out · source: ${res.source}).`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not search Instagram leads.");
      await refreshWallet();
    } finally {
      setScanning(false);
    }
  };

  const handleOpenInstagram = async (lead: InstagramLead) => {
    const dm = lead.draft_dm || `Hey ${lead.name} team! Love what you're doing in ${lead.city || city}.`;
    try {
      await navigator.clipboard.writeText(dm);
      setCopiedId(lead.id);
      setNotice(`Opened ${lead.handle} & copied DM. Click "Mark as sent" after you actually send it.`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Clipboard fallback ignored
    }

    // Open the direct Instagram profile URL (avoids ig.me 429 rate limits on desktop)
    // and attach #norva_dm=... so the Norva DM Helper extension can auto-fill the box.
    let targetUrl = lead.instagram_url;
    if (lead.instagram_url.includes("instagram.com/") && !lead.instagram_url.includes("/explore/")) {
      const slug = lead.instagram_url.split("instagram.com/")[1]?.split("/")[0];
      if (slug) targetUrl = `https://www.instagram.com/${slug}/`;
    }
    const separatorHash = targetUrl.includes("#") ? "&" : "#";
    targetUrl = `${targetUrl}${separatorHash}norva_dm=${encodeURIComponent(dm)}`;

    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const handleStageChange = async (lead: InstagramLead, nextStatus: InstagramLeadStatus) => {
    try {
      const updated = await updateInstagramLead({ id: lead.id, status: nextStatus });
      if (updated) {
        setLeads((prev) => prev.map((l) => (l.id === lead.id ? updated : l)));
      }
    } catch {
      // Non-blocking stage update
    }
  };

  const handleRegenerateDraft = async (lead: InstagramLead) => {
    setDraftingId(lead.id);
    try {
      const updated = await regenerateInstagramDraft(lead.id);
      if (updated) {
        setLeads((prev) => prev.map((l) => (l.id === lead.id ? updated : l)));
      }
    } finally {
      setDraftingId(null);
    }
  };

  const effectiveCapPaise =
    wallet !== null ? wallet.budget_cap_paise : (summary?.budget_cap_paise ?? null);
  const effectiveCapRemainingPaise =
    wallet !== null ? wallet.cap_remaining_paise : (summary?.cap_remaining_paise ?? null);
  const draftedCount = leads.filter((l) => Boolean(l.draft_dm)).length;
  const sentCount = leads.filter((l) => l.status === "sent").length;
  const effectiveLeadsRemaining =
    wallet?.leads_remaining ?? summary?.searches_remaining ?? 0;
  const walletBalancePaise =
    wallet?.wallet_balance_paise ?? summary?.wallet_balance_paise ?? 0;
  const spentPaise =
    wallet?.instagram_spent_paise ?? summary?.credit_used_paise ?? 0;
  const leadsUsed =
    wallet?.instagram_leads_used ?? summary?.searches_used ?? 0;
  const budgetExhausted = effectiveLeadsRemaining <= 0;

  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric
          title="Wallet balance"
          icon={<Users />}
          value={walletBalancePaise}
          displayValue={`₹${(walletBalancePaise / 100).toFixed(2)}`}
          detail={`${Math.floor(walletBalancePaise / 40)} total leads in wallet`}
          tone="teal"
        />
        <Metric
          title="Available under cap"
          icon={<Sparkles />}
          value={effectiveLeadsRemaining}
          displayValue={`${effectiveLeadsRemaining} leads`}
          detail={
            effectiveCapPaise !== null && effectiveCapPaise !== undefined
              ? `Cap ₹${(effectiveCapPaise / 100).toFixed(2)} (₹${((effectiveCapRemainingPaise ?? 0) / 100).toFixed(2)} left)`
              : "No cap set (full wallet)"
          }
        />
        <Metric
          title="Spent on IG leads"
          icon={<ExternalLink />}
          value={spentPaise}
          displayValue={`₹${(spentPaise / 100).toFixed(2)}`}
          detail={`${leadsUsed} leads delivered · ₹0.40/lead`}
        />
        <Metric title="Opened / sent" icon={<ShieldCheck />} value={sentCount} detail={`${draftedCount} DMs drafted`} />
      </div>

      <Panel
        title="Wallet & Budget Cap"
        subtitle="Set a spending cap on your purchased balance. Searches automatically stop when your cap or wallet reaches ₹0."
        action={
          <a
            href="/pricing"
            className="gd-secondary"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            Top up leads
          </a>
        }
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <label className="gd-search" style={{ flex: "0 1 160px" }}>
            <input
              type="number"
              min={0}
              step="1"
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              placeholder="Cap in ₹ (e.g. 5)"
              aria-label="Budget cap in rupees"
              style={{ width: "100%" }}
            />
          </label>
          <button
            type="button"
            className="gd-primary"
            disabled={savingCap}
            onClick={() => {
              const trimmed = capInput.trim();
              void handleSaveCap(trimmed === "" ? null : Number(trimmed));
            }}
          >
            {savingCap ? "Saving..." : "Save Cap"}
          </button>
          <button type="button" className="gd-secondary" disabled={savingCap} onClick={() => void handleSaveCap(5)}>
            ₹5 Cap
          </button>
          <button type="button" className="gd-secondary" disabled={savingCap} onClick={() => void handleSaveCap(10)}>
            ₹10 Cap
          </button>
          <button type="button" className="gd-secondary" disabled={savingCap} onClick={() => void handleSaveCap(null)}>
            No Cap
          </button>
        </div>
        {capNotice && (
          <p style={{ marginTop: 10, fontSize: 11.5, color: "var(--gd-muted)" }}>{capNotice}</p>
        )}
      </Panel>

      <Panel
        title="Find public Instagram businesses"
        subtitle="Searches public listings, filters out bloggers & meme pages, and drafts intro DMs in your voice."
        action={
          leads.length > 0 && (
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="gd-secondary"
                onClick={async () => {
                  await clearInstagramLeads();
                  setLeads([]);
                  setNotice("Cleared saved leads.");
                }}
              >
                Clear
              </button>
              <button type="button" className="gd-secondary" onClick={() => onExport(leads)}>
                <ArrowDownToLine aria-hidden="true" />
                Export CSV
              </button>
            </div>
          )
        }
      >
        {INSTAGRAM_ONLY && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
              padding: "10px 14px",
              borderRadius: 16,
              border: "1px solid rgba(123, 92, 240, 0.25)",
              background: "rgba(123, 92, 240, 0.08)",
              fontSize: 12,
              color: "var(--gd-ink)",
            }}
          >
            <span>
              <strong>Recommended:</strong> Log in to{" "}
              <a
                href="https://www.instagram.com/accounts/login/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#7B5CF0", fontWeight: 600, textDecoration: "underline" }}
              >
                instagram.com
              </a>{" "}
              in this browser so 1-click <strong>Open Instagram</strong> opens profiles &amp; DMs directly.
            </span>
          </div>
        )}
        <form onSubmit={handleFind} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <label className="gd-search" style={{ flex: "1 1 200px" }}>
            <Search aria-hidden="true" />
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Niche (e.g. Cafes & Restaurants)"
              aria-label="Target niche"
              style={{ width: "100%" }}
            />
          </label>
          <label className="gd-search" style={{ flex: "0 1 160px" }}>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g. Pune)"
              aria-label="Target city"
              style={{ width: "100%" }}
            />
          </label>
          <button type="submit" className="gd-primary" disabled={scanning || budgetExhausted}>
            {scanning ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Search aria-hidden="true" />}
            <span>
              {scanning
                ? "Finding..."
                : budgetExhausted
                  ? walletBalancePaise === 0 && spentPaise === 0
                    ? "Buy Pack to Start"
                    : walletBalancePaise >= 40
                      ? "Cap Reached"
                      : "Budget Exhausted"
                  : "Find Leads"}
            </span>
          </button>
        </form>
        {budgetExhausted && (
          <p style={{ marginTop: 10, fontSize: 12, color: walletBalancePaise === 0 && spentPaise === 0 ? "var(--gd-muted)" : "#b91c1c" }}>
            {walletBalancePaise === 0 && spentPaise === 0 ? (
              <>
                No Instagram lead pack purchased yet.{" "}
                <a href="/pricing" style={{ color: "#7B5CF0", fontWeight: 600, textDecoration: "underline" }}>
                  Get 250 leads for ₹100
                </a>{" "}
                to start searching.
              </>
            ) : walletBalancePaise >= 40 ? (
              <>
                Your ₹{((wallet?.budget_cap_paise ?? 0) / 100).toFixed(2)} budget cap is reached (₹
                {(walletBalancePaise / 100).toFixed(2)} still in wallet). Click <strong>No Cap</strong> or
                raise your cap above to continue.
              </>
            ) : (
              <>
                0 leads remaining in your wallet.{" "}
                <a href="/pricing" style={{ color: "#7B5CF0", fontWeight: 600, textDecoration: "underline" }}>
                  Buy a lead pack
                </a>{" "}
                to continue.
              </>
            )}
          </p>
        )}
        {notice && (
          <p style={{ marginTop: 10, fontSize: 11.5, color: "var(--gd-muted)" }}>{notice}</p>
        )}
      </Panel>

      <Panel title="Collected Leads" subtitle="Click Open Instagram to copy the intro DM and open their profile in 1 click.">
        {loading ? (
          <p className="gd-empty">Loading leads...</p>
        ) : leads.length === 0 ? (
          <p className="gd-empty">No leads saved yet — enter a niche &amp; city above and click Find Leads.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {leads.map((lead) => (
              <div
                key={lead.id}
                style={{
                  border: "1px solid var(--gd-line)",
                  borderRadius: 16,
                  padding: 13,
                  background: "var(--gd-inner)",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 13 }}>{lead.name}</strong>{" "}
                    <span style={{ fontSize: 11.5, color: "var(--gd-muted)" }}>
                      {lead.handle} · {lead.city || city} · {lead.contact || "Instagram DM"}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <select
                      value={lead.status}
                      onChange={(e) => void handleStageChange(lead, e.target.value as InstagramLeadStatus)}
                      aria-label={`Stage for ${lead.name}`}
                      style={{
                        borderRadius: 8,
                        padding: "4px 8px",
                        border: "1px solid var(--gd-line)",
                        background: "var(--gd-surface)",
                        color: "var(--gd-ink)",
                        fontSize: 11,
                      }}
                    >
                      {IG_STAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {lead.status !== "sent" && (
                      <button
                        type="button"
                        className="gd-secondary"
                        onClick={() => void handleStageChange(lead, "sent")}
                        style={{ minBlockSize: 32, padding: "4px 10px", fontSize: 11 }}
                      >
                        Mark as sent
                      </button>
                    )}
                    <button
                      type="button"
                      className="gd-secondary"
                      disabled={draftingId === lead.id}
                      onClick={() => handleRegenerateDraft(lead)}
                      style={{ minBlockSize: 32, padding: "4px 10px", fontSize: 11 }}
                    >
                      {draftingId === lead.id ? "Drafting..." : "Redraft"}
                    </button>
                    <button
                      type="button"
                      className="gd-primary"
                      onClick={() => handleOpenInstagram(lead)}
                      style={{ minBlockSize: 32, padding: "4px 12px", fontSize: 11 }}
                    >
                      {copiedId === lead.id ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      <span>{copiedId === lead.id ? "Copied & Opened" : "Open Instagram"}</span>
                    </button>
                  </div>
                </div>
                {lead.bio && (
                  <p style={{ fontSize: 11, color: "var(--gd-muted)" }}>{lead.bio}</p>
                )}
                <textarea
                  rows={2}
                  value={lead.draft_dm || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, draft_dm: val } : l)));
                  }}
                  onBlur={(e) => {
                    void updateInstagramLead({ id: lead.id, draft_dm: e.target.value });
                  }}
                  placeholder="Intro DM draft..."
                  style={{
                    width: "100%",
                    borderRadius: 10,
                    border: "1px solid var(--gd-line)",
                    background: "var(--gd-surface)",
                    padding: "8px 10px",
                    fontSize: 11.5,
                    color: "var(--gd-ink)",
                    resize: "vertical",
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

const LINKEDIN_SIGNAL_LABEL: Record<LinkedInOpportunity["signal_tier"], string> = {
  explicit_demand: "Explicit Demand (Very High)",
  existing_pain: "Existing Pain (High)",
  competitor_dissatisfaction: "Competitor Pain (High)",
  general_discussion: "Discussion (Medium)",
};

const LINKEDIN_STATUS_OPTIONS: Array<{ value: LinkedInOpportunityStatus; label: string }> = [
  { value: "drafted", label: "Drafted" },
  { value: "connection_pending", label: "Connection pending" },
  { value: "interested", label: "Interested" },
  { value: "needs_review", label: "Needs review" },
  { value: "demo_requested", label: "Demo requested" },
  { value: "not_interested", label: "Not interested" },
  { value: "converted", label: "Converted" },
];

function LinkedInGrowthView({ onExport }: { onExport: (opps: LinkedInOpportunity[]) => void }) {
  const [startup, setStartup] = useState<LinkedInStartupContext | null>(null);
  const [suggestedQueries, setSuggestedQueries] = useState<string[]>([]);
  const [queryInput, setQueryInput] = useState("");
  const [opportunities, setOpportunities] = useState<LinkedInOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showAssist, setShowAssist] = useState(false);
  const [assistUrl, setAssistUrl] = useState("");
  const [assistAuthor, setAssistAuthor] = useState("");
  const [assistText, setAssistText] = useState("");
  const [assisting, setAssisting] = useState(false);

  const [showContentGen, setShowContentGen] = useState(false);
  const [contentTheme, setContentTheme] = useState(
    "Educational post sharing 3 practical ways to solve our target audience's core bottleneck",
  );
  const [generatedPost, setGeneratedPost] = useState("");
  const [generatingPost, setGeneratingPost] = useState(false);

  useEffect(() => {
    let active = true;
    listLinkedInOpportunities()
      .then((res) => {
        if (!active) return;
        setStartup(res.startup);
        setSuggestedQueries(res.suggested_queries || []);
        setOpportunities(res.opportunities || []);
      })
      .catch((err) => {
        if (active) setNotice(err instanceof Error ? err.message : "Could not load LinkedIn workflow.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFind = async (overrideQuery?: string) => {
    setScanning(true);
    setNotice(null);
    try {
      const res = await findLinkedInOpportunities(overrideQuery ?? queryInput);
      setStartup(res.startup);
      setSuggestedQueries(res.suggested_queries || []);
      setOpportunities(res.opportunities || []);
      if (res.warning) {
        setNotice(res.warning);
      } else {
        setNotice(
          `Added ${res.added_count || 0} qualified opportunities (${res.skipped_irrelevant || 0} milestone/hiring/promo posts skipped) using ${res.startup.productName} onboarding context.`,
        );
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not search LinkedIn opportunities.");
    } finally {
      setScanning(false);
    }
  };

  const handleAssist = async () => {
    if (!assistUrl.trim() || !assistText.trim()) {
      setNotice("Paste both the LinkedIn post URL and post text.");
      return;
    }
    setAssisting(true);
    setNotice(null);
    try {
      const created = await assistLinkedInPost({
        post_url: assistUrl.trim(),
        post_text: assistText.trim(),
        author_name: assistAuthor.trim() || undefined,
      });
      if (created) {
        setOpportunities((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
        setAssistUrl("");
        setAssistAuthor("");
        setAssistText("");
        setShowAssist(false);
        setNotice("Qualified post and drafted comment + transparent connection note.");
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not process pasted LinkedIn post.");
    } finally {
      setAssisting(false);
    }
  };

  const handleGenerateContent = async () => {
    setGeneratingPost(true);
    setNotice(null);
    try {
      const res = await generateLinkedInPost(contentTheme);
      setGeneratedPost(res.post_text);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not draft LinkedIn post.");
    } finally {
      setGeneratingPost(false);
    }
  };

  const handleCopyAndOpen = async (opp: LinkedInOpportunity, kind: "comment" | "note" | "dm") => {
    const text =
      kind === "comment"
        ? opp.draft_comment || ""
        : kind === "note"
          ? opp.draft_connection_note || ""
          : opp.draft_dm || "";
    const baseUrl = kind === "comment" ? opp.post_url : opp.profile_url || opp.post_url;
    const sep = baseUrl.includes("#") ? "&" : "#";
    const url = text ? `${baseUrl}${sep}norva_li=${encodeURIComponent(text)}` : baseUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(`${opp.id}:${kind}`);
      setNotice(
        `Copied ${kind === "comment" ? "comment" : kind === "note" ? "connection note" : "DM"} for ${opp.author_name} — paste & send in LinkedIn.`,
      );
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // Ignore clipboard error
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleClear = async () => {
    await clearLinkedInOpportunities();
    setOpportunities([]);
    setNotice("Cleared saved LinkedIn opportunities.");
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Panel
        title="LinkedIn Discovery & Assisted Growth"
        subtitle={`Pulled from onboarding: ${startup?.productName || "Loading..."}${
          startup?.targetAudience ? ` · ICP: ${startup.targetAudience}` : ""
        }${startup?.goal ? ` · Goal: ${startup.goal}` : ""}${
          startup?.tone ? ` · Voice: ${startup.tone}` : ""
        }`}
        action={
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className="gd-secondary"
              onClick={() => setShowAssist((v) => !v)}
              style={{ minBlockSize: 34, padding: "5px 10px", fontSize: 11.5 }}
            >
              {showAssist ? "Hide Paste" : "Assisted Paste"}
            </button>
            <button
              type="button"
              className="gd-secondary"
              onClick={() => setShowContentGen((v) => !v)}
              style={{ minBlockSize: 34, padding: "5px 10px", fontSize: 11.5 }}
            >
              <Sparkles aria-hidden="true" />
              <span>{showContentGen ? "Hide Post Writer" : "Draft Original Post"}</span>
            </button>
            {opportunities.length > 0 && (
              <button
                type="button"
                className="gd-secondary"
                onClick={() => void handleClear()}
                style={{ minBlockSize: 34, padding: "5px 10px", fontSize: 11.5 }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="gd-secondary"
              onClick={() => onExport(opportunities)}
              disabled={opportunities.length === 0}
              style={{ minBlockSize: 34, padding: "5px 10px", fontSize: 11.5 }}
            >
              <Download aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      >
        {startup?.oneLiner && (
          <p style={{ fontSize: 11.5, color: "var(--gd-muted)", marginBottom: 10 }}>
            {startup.oneLiner}
          </p>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10, alignItems: "center" }}>
          <label className="gd-search" style={{ margin: 0 }}>
            <Search aria-hidden="true" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Optional problem keyword (leave blank to auto-search from onboarding)"
              aria-label="LinkedIn problem keyword"
            />
          </label>
          <button
            type="button"
            className="gd-primary"
            disabled={scanning}
            onClick={() => void handleFind()}
            style={{ minBlockSize: 38, padding: "0 16px" }}
          >
            {scanning ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Search aria-hidden="true" />}
            <span>{scanning ? "Scanning..." : "Find Opportunities"}</span>
          </button>
        </div>

        {suggestedQueries.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            {suggestedQueries.slice(0, 3).map((q) => {
              const stripped = q.replace(/^site:linkedin\.com\/posts\s*/i, "");
              return (
                <button
                  key={q}
                  type="button"
                  className="gd-secondary"
                  style={{ fontSize: 10.5, padding: "4px 9px", minBlockSize: 26 }}
                  onClick={() => {
                    setQueryInput(stripped);
                    void handleFind(stripped);
                  }}
                >
                  {stripped}
                </button>
              );
            })}
          </div>
        )}

        {showAssist && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 12,
              border: "1px solid var(--gd-line)",
              background: "var(--gd-surface)",
              display: "grid",
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 12 }}>
              Assisted Mode: Paste a post you spotted in LinkedIn or Sales Navigator
            </strong>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: 8 }}>
              <input
                type="url"
                value={assistUrl}
                onChange={(e) => setAssistUrl(e.target.value)}
                placeholder="https://www.linkedin.com/posts/..."
                style={{
                  borderRadius: 8,
                  padding: "7px 10px",
                  border: "1px solid var(--gd-line)",
                  background: "var(--gd-surface)",
                  color: "var(--gd-ink)",
                  fontSize: 12,
                }}
              />
              <input
                type="text"
                value={assistAuthor}
                onChange={(e) => setAssistAuthor(e.target.value)}
                placeholder="Author name (optional)"
                style={{
                  borderRadius: 8,
                  padding: "7px 10px",
                  border: "1px solid var(--gd-line)",
                  background: "var(--gd-surface)",
                  color: "var(--gd-ink)",
                  fontSize: 12,
                }}
              />
            </div>
            <textarea
              value={assistText}
              onChange={(e) => setAssistText(e.target.value)}
              rows={3}
              placeholder="Paste the LinkedIn post text here..."
              style={{
                borderRadius: 8,
                padding: "8px 10px",
                border: "1px solid var(--gd-line)",
                background: "var(--gd-surface)",
                color: "var(--gd-ink)",
                fontSize: 12,
              }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="gd-primary"
                onClick={() => void handleAssist()}
                disabled={assisting}
                style={{ minBlockSize: 34, padding: "0 14px", fontSize: 11.5 }}
              >
                {assisting ? "Qualifying..." : "Qualify & Draft"}
              </button>
            </div>
          </div>
        )}

        {showContentGen && (
          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 12,
              border: "1px solid var(--gd-line)",
              background: "var(--gd-surface)",
              display: "grid",
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 12 }}>
              Original LinkedIn Post (Grounded in {startup?.productName || "your startup"} facts)
            </strong>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}>
              <input
                type="text"
                value={contentTheme}
                onChange={(e) => setContentTheme(e.target.value)}
                style={{
                  borderRadius: 8,
                  padding: "7px 10px",
                  border: "1px solid var(--gd-line)",
                  background: "var(--gd-surface)",
                  color: "var(--gd-ink)",
                  fontSize: 12,
                }}
              />
              <button
                type="button"
                className="gd-primary"
                onClick={() => void handleGenerateContent()}
                disabled={generatingPost}
                style={{ minBlockSize: 34, padding: "0 14px", fontSize: 11.5 }}
              >
                {generatingPost ? "Writing..." : "Generate Post"}
              </button>
            </div>
            {generatedPost && (
              <textarea
                value={generatedPost}
                onChange={(e) => setGeneratedPost(e.target.value)}
                rows={5}
                style={{
                  borderRadius: 8,
                  padding: "8px 10px",
                  border: "1px solid var(--gd-line)",
                  background: "var(--gd-surface)",
                  color: "var(--gd-ink)",
                  fontSize: 12,
                }}
              />
            )}
          </div>
        )}

        {notice && (
          <p style={{ marginTop: 10, fontSize: 11.5, color: "var(--gd-muted)" }} role="status">
            {notice}
          </p>
        )}
      </Panel>

      <Panel
        title="Qualified LinkedIn Opportunities"
        subtitle="Celebration/hiring posts are skipped. Verify post dates before sending; you click Send."
      >
        {loading ? (
          <p className="gd-empty">Loading LinkedIn opportunities...</p>
        ) : opportunities.length === 0 ? (
          <p className="gd-empty">
            No opportunities yet. Click Find Opportunities to search from your onboarding startup info, or use Assisted Paste.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {opportunities.map((opp) => (
              <div
                key={opp.id}
                style={{
                  border: "1px solid var(--gd-line)",
                  borderRadius: 14,
                  padding: 14,
                  background: "var(--gd-surface)",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13 }}>{opp.author_name}</strong>
                      <span style={{ fontSize: 11, color: "var(--gd-muted)" }}>{opp.author_handle}</span>
                      <span
                        style={{
                          fontSize: 10.5,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "rgba(99, 102, 241, 0.14)",
                          fontWeight: 600,
                        }}
                      >
                        {LINKEDIN_SIGNAL_LABEL[opp.signal_tier]}
                      </span>
                      <span
                        style={{
                          fontSize: 10.5,
                          padding: "2px 8px",
                          borderRadius: 999,
                          border: "1px solid var(--gd-line)",
                          color: "var(--gd-muted)",
                        }}
                      >
                        {opp.published_label || "Needs date check"}
                      </span>
                    </div>
                    {opp.post_excerpt && (
                      <p style={{ fontSize: 11.5, color: "var(--gd-muted)", marginTop: 4 }}>
                        “{opp.post_excerpt}”
                      </p>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <select
                      value={opp.status}
                      onChange={(e) => {
                        const next = e.target.value as LinkedInOpportunityStatus;
                        setOpportunities((prev) =>
                          prev.map((o) => (o.id === opp.id ? { ...o, status: next } : o)),
                        );
                        void updateLinkedInOpportunity({ id: opp.id, status: next });
                      }}
                      aria-label={`CRM status for ${opp.author_name}`}
                      style={{
                        borderRadius: 8,
                        padding: "5px 8px",
                        border: "1px solid var(--gd-line)",
                        background: "var(--gd-surface)",
                        color: "var(--gd-ink)",
                        fontSize: 11,
                      }}
                    >
                      {LINKEDIN_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="gd-secondary"
                      disabled={draftingId === opp.id}
                      onClick={() => {
                        setDraftingId(opp.id);
                        void redraftLinkedInOpportunity(opp.id)
                          .then((updated) => {
                            if (updated) {
                              setOpportunities((prev) =>
                                prev.map((o) => (o.id === opp.id ? updated : o)),
                              );
                            }
                          })
                          .finally(() => setDraftingId(null));
                      }}
                      style={{ minBlockSize: 32, padding: "4px 10px", fontSize: 11 }}
                    >
                      {draftingId === opp.id ? "Drafting..." : "Redraft"}
                    </button>
                    <button
                      type="button"
                      className="gd-primary"
                      onClick={() => void handleCopyAndOpen(opp, "comment")}
                      style={{ minBlockSize: 32, padding: "4px 12px", fontSize: 11 }}
                    >
                      {copiedKey === `${opp.id}:comment` ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      <span>{copiedKey === `${opp.id}:comment` ? "Copied & Opened" : "Open Post"}</span>
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={opp.draft_comment || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOpportunities((prev) =>
                      prev.map((o) => (o.id === opp.id ? { ...o, draft_comment: val } : o)),
                    );
                  }}
                  onBlur={(e) => {
                    void updateLinkedInOpportunity({ id: opp.id, draft_comment: e.target.value });
                  }}
                  placeholder="Comment draft..."
                  style={{
                    width: "100%",
                    borderRadius: 10,
                    border: "1px solid var(--gd-line)",
                    background: "var(--gd-surface)",
                    padding: "8px 10px",
                    fontSize: 11.5,
                    color: "var(--gd-ink)",
                    resize: "vertical",
                  }}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "center" }}>
                  <input
                    type="text"
                    value={opp.draft_connection_note || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOpportunities((prev) =>
                        prev.map((o) =>
                          o.id === opp.id ? { ...o, draft_connection_note: val } : o,
                        ),
                      );
                    }}
                    onBlur={(e) => {
                      void updateLinkedInOpportunity({
                        id: opp.id,
                        draft_connection_note: e.target.value,
                      });
                    }}
                    placeholder="Transparent manual connection note..."
                    style={{
                      borderRadius: 8,
                      border: "1px solid var(--gd-line)",
                      background: "var(--gd-surface)",
                      padding: "6px 10px",
                      fontSize: 11,
                      color: "var(--gd-ink)",
                    }}
                  />
                  <button
                    type="button"
                    className="gd-secondary"
                    onClick={() => void handleCopyAndOpen(opp, "note")}
                    style={{ minBlockSize: 30, padding: "4px 10px", fontSize: 11 }}
                  >
                    {copiedKey === `${opp.id}:note` ? "Copied Note" : "Copy Note & Profile"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function useNavigationReducedMotion(motion: boolean) {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced || !motion;
}

gsap.registerPlugin(useGSAP);

const views = [
  {
    id: "command",
    label: "Command Center",
    short: "Command",
    icon: LayoutDashboard,
    description: "",
    prompt: "Show me what needs attention.",
  },
  {
    id: "trends",
    label: "Growth Trends",
    short: "Trends",
    icon: TrendingUp,
    description: "",
    prompt: "How are signups trending?",
  },
  {
    id: "metrics",
    label: "Platform Metrics",
    short: "Metrics",
    icon: BarChart3,
    description: "",
    prompt: "Show me conversions by platform.",
  },
  {
    id: "operations",
    label: "Approval Queue",
    short: "Queue",
    icon: BriefcaseBusiness,
    description: "",
    prompt: "Which replies are waiting?",
  },
  {
    id: "leads",
    label: "Instagram Leads",
    short: "Leads",
    icon: Users,
    description: "",
    prompt: "Find public Instagram business leads.",
  },
  {
    id: "linkedin",
    label: "LinkedIn Growth",
    short: "LinkedIn",
    icon: Linkedin,
    description: "",
    prompt: "Find LinkedIn prospects & draft replies from onboarding.",
  },
  {
    id: "account",
    label: "Account Settings",
    short: "Account",
    icon: User,
    description: "",
    prompt: "Manage your profile and setup.",
  },
] as const;

const INSTAGRAM_ONLY = import.meta.env.VITE_INSTAGRAM_ONLY === "true";

const dockViews = INSTAGRAM_ONLY ? views.filter((v) => v.id === "leads") : views.slice(0, 6);

const routeOrder: View[] = views.map((view) => view.id);

function routeFromHash(): View {
  if (typeof location === "undefined") return INSTAGRAM_ONLY ? "leads" : "command";
  const id = location.hash.slice(1);
  if (INSTAGRAM_ONLY) {
    return id === "account" ? "account" : "leads";
  }
  return routeOrder.find((view) => view === id) ?? "command";
}

function saveCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Dock({
  active,
  side = false,
  select,
}: {
  active: View;
  side?: boolean;
  select: (view: View) => void;
}) {
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = nav.current;
    const indicator = marker.current;
    if (!container || !indicator) return;
    const adjust = () => {
      const current = container.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) {
        indicator.dataset.ready = "false";
        return;
      }
      indicator.style.width = `${current.offsetWidth}px`;
      indicator.style.height = `${current.offsetHeight}px`;
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
      indicator.dataset.ready = "true";
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(container);
    container.querySelectorAll("a").forEach((link) => observer.observe(link));
    adjust();
    return () => observer.disconnect();
  }, [active]);

  const onSelect = (event: MouseEvent<HTMLAnchorElement>, id: View) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    select(id);
  };

  return (
    <nav
      ref={nav}
      className={side ? "gd-dock gd-dock-side" : "gd-dock gd-dock-bottom"}
      aria-label={side ? "Workspace shortcuts" : "Workspace views"}
    >
      <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
      {dockViews.map(({ id, label, short, icon: Icon }) => (
        <a
          href={`#${id}`}
          key={id}
          aria-label={label}
          aria-current={active === id ? "page" : undefined}
          onClick={(event) => onSelect(event, id)}
        >
          <Icon aria-hidden="true" />
          <span className="gd-dock-text" aria-hidden="true">
            {label}
          </span>
          <span className="gd-dock-short" aria-hidden="true">
            {short}
          </span>
          {side && (
            <span className="gd-dock-tip" aria-hidden="true">
              {label}
            </span>
          )}
        </a>
      ))}
    </nav>
  );
}

function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector("input")?.focus();
  }, []);
  return (
    <dialog
      className="gd-dialog"
      ref={ref}
      aria-labelledby={label}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <section className="gd-dialog-inner">
        <header>
          <h2 id={label}>{title}</h2>
          <button
            type="button"
            className="gd-icon-button"
            aria-label="Close dialog"
            onClick={() => ref.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}

function QuickActions({
  workspaceName,
  select,
  close,
}: {
  workspaceName: string;
  select: (view: View) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = views.filter((view) =>
    terms.every((term) =>
      `${view.label} ${view.description} ${view.prompt}`.toLowerCase().includes(term),
    ),
  );
  return (
    <Dialog title={"Search " + workspaceName} close={close}>
      <label className="gd-search gd-command-input">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Find a dashboard view"
          placeholder="Find a view or report"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="gd-quick-list">
        {results.map(({ label, id, description, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              close();
              select(id);
            }}
          >
            <Icon aria-hidden="true" />
            <div>
              <strong>{label}</strong>
              <small>{description}</small>
            </div>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
        {results.length === 0 && (
          <p className="gd-empty" role="status">
            No matching views.
          </p>
        )}
      </div>
    </Dialog>
  );
}

type Modal = "search" | "notifications" | { itemId: string } | null;

export function GlassyDashboard({
  workspaceName = "Norva",
  panelFrost = 18,
  initialTheme = "light",
  userName,
  userEmail,
  authProvider,
  onEditName,
  onReopenOnboarding,
  onSaveStyleRule,
  onSignOut,
}: GlassyDashboardProps = {}) {
  const [view, setView] = useState<View>(routeFromHash);
  const [active, setActive] = useState(view);
  const [period, setPeriod] = useState<Period>("7 days");
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => setTheme(initialTheme), [initialTheme]);
  const [modal, setModal] = useState<Modal>(null);
  const [work, setWork] = useState(initialWork);
  const [readNotices, setReadNotices] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pending = useRef<View>(view);
  const exit = useRef<gsap.core.Tween | null>(null);
  const reduced = useNavigationReducedMotion(true);
  const { contextSafe } = useGSAP({ scope: root });

  const changeView = contextSafe((next: View) => {
    if (pending.current === next) return;
    pending.current = next;
    setActive(next);
    exit.current?.kill();
    if (reduced || !content.current) {
      setView(next);
      return;
    }
    if (next === view) {
      exit.current = gsap.to(content.current, {
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.18,
        clearProps: "opacity,filter",
      });
      return;
    }
    exit.current = gsap.to(content.current, {
      opacity: 0,
      filter: "blur(8px)",
      duration: 0.14,
      ease: "power1.in",
      onComplete: () => setView(next),
    });
  });

  function selectView(next: View) {
    if (location.hash !== `#${next}`) history.pushState(null, "", `#${next}`);
    changeView(next);
  }

  useEffect(() => {
    const restore = () => changeView(routeFromHash());
    addEventListener("popstate", restore);
    addEventListener("hashchange", restore);
    return () => {
      removeEventListener("popstate", restore);
      removeEventListener("hashchange", restore);
    };
  }, [changeView]);

  useEffect(() => {
    scrollArea.current?.scrollTo({ top: 0 });
    if (root.current && root.current.getBoundingClientRect().top < -20) {
      root.current.scrollIntoView({ block: "start" });
    }
  }, [view]);

  useGSAP(
    () => {
      const layer = content.current;
      if (!layer) return;
      const counts = layer.querySelectorAll<HTMLElement>("[data-gd-count]");
      gsap.set(layer, { clearProps: "opacity,filter" });
      if (reduced) {
        counts.forEach((el) => {
          el.textContent = formatCount[el.dataset.format as CountFormat](Number(el.dataset.gdCount));
        });
        return;
      }
      const animate = gsap.timeline({ defaults: { ease: "power3.out" } });
      animate.fromTo(
        layer,
        { opacity: 0.55, filter: "blur(5px)" },
        { opacity: 1, filter: "blur(0px)", clearProps: "opacity,filter", duration: 0.32 },
        0,
      );
      animate.from(
        "[data-gd-enter]",
        { y: 18, opacity: 0, stagger: 0.045, duration: 0.5, clearProps: "transform,opacity" },
        0.035,
      );
      const bars = layer.querySelectorAll(".gd-stack-bar");
      const line = layer.querySelector(".gd-line-reveal");
      const ring = layer.querySelector(".gd-donut-draw");
      const meters = layer.querySelectorAll(".gd-fill");
      if (bars.length) {
        animate.from(
          bars,
          { scaleY: 0, stagger: 0.034, duration: 0.46, clearProps: "transform" },
          0.17,
        );
      }
      if (line) {
        animate.fromTo(
          line,
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.74, clearProps: "clipPath" },
          0.14,
        );
      }
      if (ring) {
        animate.fromTo(
          ring,
          { attr: { "stroke-dasharray": "0 100" } },
          { attr: { "stroke-dasharray": "100 0" }, duration: 0.76 },
          0.16,
        );
      }
      if (meters.length) {
        animate.from(
          meters,
          { scaleX: 0, duration: 0.58, stagger: 0.045, clearProps: "transform" },
          0.18,
        );
      }
      counts.forEach((el, index) => {
        const value = Number(el.dataset.gdCount);
        const format = formatCount[el.dataset.format as CountFormat];
        const counter = { value: 0 };
        animate.to(
          counter,
          {
            value,
            duration: 0.75,
            onUpdate: () => {
              el.textContent = format(counter.value);
            },
          },
          0.09 + index * 0.02,
        );
      });
    },
    { scope: content, dependencies: [view, period, reduced], revertOnUpdate: true },
  );

  const current = views.find((item) => item.id === view)!;
  const workItem =
    typeof modal === "object" && modal ? work.find((item) => item.id === modal.itemId) : undefined;
  const reviewCount = work.filter((item) => item.status === "Needs review").length;
  const close = () => setModal(null);
  const inspect = (item: WorkItem) => setModal({ itemId: item.id });

  const downloadReport = () => {
    const stats = analytics[period];
    saveCsv(`norva-trends-${period.replace(" ", "-")}.csv`, [
      ["Period", "Waitlist Signups", "App Downloads"],
      ...stats.axis.map((label, index) => [
        label,
        stats.waitlistSeries[index],
        stats.downloadSeries[index],
      ]),
    ]);
  };

  const downloadWork = () =>
    saveCsv("norva-queue.csv", [
      ["ID", "Thread", "Platform", "Style", "Status", "Time"],
      ...work.map((item) => [item.id, item.name, item.tool, item.owner, item.status, item.timestamp]),
    ]);

  const firstInitial = (userName || "F").charAt(0).toUpperCase();

  return (
    <div
      className="gd-app"
      data-theme={theme}
      ref={root}
      style={{ "--gd-panel-frost": Math.max(0, Math.min(36, panelFrost)) + "px" } as CSSProperties}
    >
      <style>{dashboardStyles}</style>
      <div className="gd-surround">
        <div className="gd-stage-wrap">
          <Dock active={active} side select={selectView} />
          <main className="gd-stage">
            <div className="gd-stage-scroll" ref={scrollArea}>
              <header className="gd-view-head">
                <div>
                  <h1>
                    {current.label.split(" ").slice(0, -1).join(" ") || current.label}{" "}
                    {current.label.includes(" ") && (
                      <span className="gd-serif">{current.label.split(" ").slice(-1)[0]}</span>
                    )}
                  </h1>
                  {current.description && <p>{current.description}</p>}
                </div>
                <div className="gd-view-actions">
                  {view !== "operations" && view !== "account" && (
                    <div className="gd-period" role="group" aria-label="Reporting period">
                      {periods.map((item) => (
                        <button
                          type="button"
                          key={item}
                          aria-pressed={item === period}
                          onClick={() => setPeriod(item)}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                  {view === "trends" && (
                    <button
                      type="button"
                      className="gd-primary gd-export"
                      onClick={downloadReport}
                    >
                      <ArrowDownToLine aria-hidden="true" />
                      Export CSV
                    </button>
                  )}
                  {!INSTAGRAM_ONLY && (
                    <button
                      type="button"
                      className="gd-icon-button"
                      aria-label={"Search " + workspaceName + " views"}
                      onClick={() => setModal("search")}
                    >
                      <Search aria-hidden="true" />
                    </button>
                  )}
                  <button
                    title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                    type="button"
                    className="gd-icon-button"
                    aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                    onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                  >
                    {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
                  </button>
                  {!INSTAGRAM_ONLY && (
                    <button
                      type="button"
                      className="gd-icon-button gd-notices"
                      aria-label="Notifications"
                      onClick={() => {
                        setReadNotices(true);
                        setModal("notifications");
                      }}
                    >
                      <Bell aria-hidden="true" />
                      {!readNotices && reviewCount > 0 && <i aria-hidden="true" />}
                    </button>
                  )}
                  {userName && (
                    <button
                      type="button"
                      className="gd-user-pill"
                      onClick={() => selectView(view === "account" ? "command" : "account")}
                      aria-label="Account details"
                      aria-pressed={view === "account"}
                    >
                      <span className="gd-user-avatar">{firstInitial}</span>
                      <span>{userName.split(" ")[0]}</span>
                    </button>
                  )}
                </div>
              </header>

              <div className="gd-content" ref={content} key={view} data-view={view}>
                {view === "command" && (
                  <CommandView period={period} open={selectView} reviewCount={reviewCount} />
                )}
                {(view === "trends" || view === "metrics") && (
                  <AnalyticsView period={period} type={view} />
                )}
                {view === "operations" && <OperationsView work={work} inspect={inspect} />}
                {view === "leads" && (
                  <InstagramLeadsView
                    onExport={(rows) =>
                      saveCsv("norva-instagram-leads.csv", [
                        ["Name", "Handle", "Instagram URL", "Category", "City", "Contact", "Bio", "Status"],
                        ...rows.map((r) => [
                          r.name,
                          r.handle,
                          r.instagram_url,
                          r.category || "",
                          r.city || "",
                          r.contact || "",
                          r.bio || "",
                          r.status,
                        ]),
                      ])
                    }
                  />
                )}
                {view === "linkedin" && (
                  <LinkedInGrowthView
                    onExport={(rows) =>
                      saveCsv("norva-linkedin-opportunities.csv", [
                        [
                          "Author",
                          "Handle",
                          "Signal Tier",
                          "Published",
                          "Post URL",
                          "Comment Draft",
                          "Connection Note",
                          "Status",
                        ],
                        ...rows.map((r) => [
                          r.author_name,
                          r.author_handle || "",
                          r.signal_tier,
                          r.published_label || "",
                          r.post_url,
                          r.draft_comment || "",
                          r.draft_connection_note || "",
                          r.status,
                        ]),
                      ])
                    }
                  />
                )}
                {view === "account" && (
                  <div
                    style={{
                      minHeight: "min(480px, calc(100svh - 320px))",
                      display: "grid",
                      placeItems: "center",
                    }}
                    data-gd-enter
                  >
                    <div
                      className="gd-command-grid"
                      style={{
                        width: "100%",
                        maxWidth: 920,
                        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                      }}
                    >
                      <Panel
                        title="Profile"
                        action={<span className="gd-unit">{authProvider || "EMAIL"}</span>}
                      >
                        <div className="gd-balance-number" style={{ fontSize: "clamp(26px, 2.8vw, 38px)", marginBottom: 4 }}>
                          {userName || "Founder"}
                        </div>
                        <div className="gd-balance-change" style={{ marginBottom: 14 }}>
                          <span>{userEmail || "—"}</span>
                        </div>
                        <div className="gd-balance-actions" style={{ marginBlock: "0 12px" }}>
                          {onEditName && (
                            <button
                              type="button"
                              className="gd-secondary"
                              onClick={onEditName}
                            >
                              <User aria-hidden="true" />
                              Edit Name
                            </button>
                          )}
                          {onSignOut && (
                            <button
                              type="button"
                              className="gd-primary"
                              onClick={onSignOut}
                            >
                              <LogOut aria-hidden="true" />
                              Sign Out
                            </button>
                          )}
                        </div>
                        <div className="gd-streams">
                          <div>
                            <span>Status</span>
                            <strong>Verified</strong>
                          </div>
                          <div>
                            <span>Provider</span>
                            <strong>{authProvider || "EMAIL"}</strong>
                          </div>
                        </div>
                      </Panel>

                      <Panel
                        title="Workspace"
                        action={<span className="gd-delta">Active</span>}
                      >
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 10,
                            marginBottom: 14,
                          }}
                        >
                          <Metric
                            title="Workspace"
                            icon={<Sparkles />}
                            value={1}
                            detail={workspaceName}
                            tone="teal"
                          />
                          <Metric
                            title="Pacing"
                            icon={<ShieldCheck />}
                            value={INSTAGRAM_ONLY ? 1 : 3}
                            detail={INSTAGRAM_ONLY ? "Instagram Pilot active" : "platforms auto-paced"}
                          />
                        </div>
                        <div className="gd-balance-actions" style={{ marginBlock: 0 }}>
                          {onReopenOnboarding && (
                            <button
                              type="button"
                              className="gd-primary"
                              onClick={onReopenOnboarding}
                            >
                              <Sparkles aria-hidden="true" />
                              Setup Wizard
                            </button>
                          )}
                          <button
                            type="button"
                            className="gd-secondary"
                            onClick={() => selectView(INSTAGRAM_ONLY ? "leads" : "command")}
                          >
                            {INSTAGRAM_ONLY ? "Instagram Leads" : "Command Center"}
                          </button>
                        </div>
                      </Panel>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
          <Dock active={active} select={selectView} />
        </div>
      </div>

      {modal === "search" && (
        <QuickActions workspaceName={workspaceName} select={selectView} close={close} />
      )}

      {modal === "notifications" && (
        <Dialog title="Notifications" close={close}>
          <div className="gd-quick-list">
            {work
              .filter((item) => item.status === "Needs review")
              .map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    selectView("operations");
                    inspect(item);
                  }}
                >
                  <Bell aria-hidden="true" />
                  <div>
                    <strong>{item.name}</strong>
                    <small>{item.description}</small>
                  </div>
                  <ArrowRight aria-hidden="true" />
                </button>
              ))}
            {reviewCount === 0 && (
              <p className="gd-empty">You’re all caught up.</p>
            )}
          </div>
        </Dialog>
      )}

      {workItem && (
        <Dialog key={workItem.id} title={workItem.name} close={close}>
          <Badge status={workItem.status} />
          <p className="gd-work-dialog-description">{workItem.description}</p>
          <dl className="gd-work-facts">
            <div>
              <dt>Platform</dt>
              <dd>{workItem.tool}</dd>
            </div>
            <div>
              <dt>Tone / Tag</dt>
              <dd>{workItem.owner}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{workItem.id}</dd>
            </div>
          </dl>
          {workItem.status === "Needs review" && (
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  type="text"
                  value={feedbackNote}
                  onChange={(e) => {
                    setFeedbackNote(e.target.value);
                    setFeedbackSaved(false);
                  }}
                  placeholder="Teach Norva: e.g. Don't sound formal, keep it 1 line"
                  style={{
                    flex: 1,
                    borderRadius: 12,
                    border: "1px solid var(--gd-line)",
                    background: "var(--gd-inner)",
                    padding: "8px 12px",
                    fontSize: 12,
                  }}
                />
                <button
                  type="button"
                  className="gd-secondary"
                  onClick={async () => {
                    if (!feedbackNote.trim()) return;
                    if (onSaveStyleRule) {
                      await onSaveStyleRule(feedbackNote.trim(), workItem.id);
                    }
                    setFeedbackSaved(true);
                  }}
                >
                  {feedbackSaved ? "Saved ✓" : "Save Rule"}
                </button>
              </div>
              <button
                type="button"
                className="gd-primary"
                onClick={() => {
                  setWork((items) =>
                    items.map((item) =>
                      item.id === workItem.id ? { ...item, status: "Scheduled" } : item,
                    ),
                  );
                  setFeedbackNote("");
                  setFeedbackSaved(false);
                  close();
                }}
              >
                Approve &amp; Queue <Command aria-hidden="true" />
              </button>
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}

export default GlassyDashboard;
