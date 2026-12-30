import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Check, CheckCircle2,
  ChevronDown, ChevronUp, CircleAlert, Copy, ExternalLink, FileText, Link2, Linkedin,
  Mail, RefreshCw, Search, ShieldCheck, Sparkles, Target, TrendingUp, X
} from 'lucide-react';
import { supabase, supabasePublishableKey } from './lib/supabase';
import './redesign.css';

type Row = Record<string, unknown>;
type View = 'week' | 'radar' | 'shortlist' | 'discover' | 'graveyard';
type SignalsTab = 'company' | 'reading' | 'trends';
type DecisionCode = 'recommended_for_diligence' | 'watchlist' | 'passed';
type DecisionLabel = 'Meet' | 'Watch' | 'Pass' | 'New';
type FailurePattern = 'All' | 'Unit Economics & Burn' | 'Retention & Habit' | 'Regulatory & Compliance' | 'Thin AI / Commoditisation';

type SignalArticle = {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  snippet: string;
  publishedAt: string;
  classification: string;
  raw: Row;
};

type DeduplicatedSignalGroup = {
  key: string;
  headline: string;
  date: string;
  timestamp: number;
  eventType: string;
  company: Row | null;
  summary: string;
  articles: SignalArticle[];
  primary: SignalArticle;
};

type DecisionLogEntry = {
  id: string;
  startupId: string;
  companyName: string;
  fromDecision: string;
  toDecision: string;
  note: string;
  date: string;
};

type ManualEditor = {
  oneLiner: string;
  recommendation: '' | 'Meet' | 'Watch' | 'Pass';
  decisionReason: string;
  whyNow: string;
  biggestRisk: string;
  product: string;
  traction: string;
  founders: string;
  founderQuestions: string;
  myView: string;
  whatDifferent: string;
  confidence: 'High' | 'Medium' | 'Low' | 'Insufficient';
  scores: {
    key: string;
    label: string;
    weight: number;
    score: string;
    evidence: string;
    sourceUrl: string;
  }[];
  sourcesReviewed: boolean;
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || API_BASE + '/functions/v1/startup-api';

const DISMISSED_KEY = 'sil-dismissed-signals-v2';
const TRIGGERS_KEY = 'sil-change-triggers-v1';
const DECISION_LOG_KEY = 'sil-decision-log-v1';
const REMOVED_STARTERS_KEY = 'sil-removed-starter-decisions-v2';

// Lightspeed portfolio companies tracked strictly for market context — never pitched as net-new deals
const LIGHTSPEED_PORTFOLIO_NAMES = new Set([
  'superliving',
  'gushwork',
  'sarvam ai',
  'qure.ai',
  'emergent',
  'portkey',
  'nextbillion.ai',
  'eightfold ai',
]);

const PORTFOLIO_WATCH_NOTES: Record<string, { badge: string; note: string }> = {
  SuperLiving: {
    badge: 'Lightspeed Series A · $7M (Jun 2026)',
    note: 'Referenced in Lightspeed Oct 2026 memo (24K paid users, ~50m/day); benchmark for Consumer Health AI retention.',
  },
  Gushwork: {
    badge: 'Lightspeed India Seed · $2.1M',
    note: 'Agentic AI-search marketing platform; benchmark for SMB AI-distribution economics.',
  },
};

const WEEKLY_MEET_PICKS = [
  {
    id: '0b45cb6a-7d29-45cc-91c8-bb782af7ccbe',
    name: 'Oolka',
    thesisTag: 'My thesis · Consumer Fintech AI',
    whyNow: '$45M Bessemer Series B (Dec 2026); Z47 reports 15M+ users and 60M monthly Dhruva agent messages.',
    risk: 'Loan-partner commission conflicts and unproven D90 organic agent repeat rate.',
    reasonTwoSentence: 'Oolka’s Dhruva agent owns recurring household money workflows rather than one-off credit leads. A fresh $45M Series B and 60M monthly messages justify an immediate partner intro to verify cohort retention.',
  },
  {
    id: '48492078-cbee-4b9a-aa90-8c91fccf75cb',
    name: 'Equal AI',
    thesisTag: 'My thesis · Daily Telephony AI',
    whyNow: '$30M Prosus Series B (2026); reported 1M+ MAU and 350K+ DAU on consumer call screening.',
    risk: 'iOS/Android OS call-interception restrictions and split focus with parent enterprise business.',
    reasonTwoSentence: 'Call screening solves an unavoidable daily interruption for Indian smartphone users with immediate utility. Prosus’s $30M Series B signals breakout consumer frequency worth testing on retention and OS durability.',
  },
  {
    id: '407d998a-5973-4596-b0b1-48bcd2e11ef2',
    name: 'Arivihan',
    thesisTag: 'My thesis · Bharat AI Learning',
    whyNow: '$10M Prosus Series A (2026); reported 80% Tier-4 and rural student penetration.',
    risk: 'Curriculum hallucination accuracy and annual student paid-renewal CAC.',
    reasonTwoSentence: 'Arivihan brings affordable vernacular AI tutoring to Tier-4 students priced out of offline coaching. Strong Prosus/Accel follow-on conviction makes cohort learning gains and renewal rates the key meeting check.',
  },
];

const CURATED_STARTER_DECISIONS = [
  {
    id: '0b45cb6a-7d29-45cc-91c8-bb782af7ccbe',
    decision: 'recommended_for_diligence' as DecisionCode,
    rationale: 'Action-first personal finance agent Dhruva reached 15M+ registered users and 60M monthly messages, signaling recurring consumer utility beyond credit lead-gen.',
    question: 'What share of registered users interact with Dhruva at D90 without paid incentives, and what % of revenue comes from unbiased advisory vs. NBFC commissions?',
    nextStep: 'Schedule partner call; request cohort retention and revenue-mix breakdown.',
    changeTrigger: 'Move to Pass if D90 repeat agent usage is below 20% or >80% of revenue remains loan-referral fees.',
  },
  {
    id: '48492078-cbee-4b9a-aa90-8c91fccf75cb',
    decision: 'recommended_for_diligence' as DecisionCode,
    rationale: 'Daily AI call-screening assistant reached 1M+ MAU and 350K+ DAU, demonstrating high-frequency consumer habit on Indian telephony.',
    question: 'How resilient is the call-screening UX to iOS CallKit / Android OS policy changes, and is the founding team 100% focused on the consumer product?',
    nextStep: 'Review D30/D90 retention curves, false-positive rate, and spin-out governance.',
    changeTrigger: 'Move to Watch if Apple/Android OS changes block live call interception on >30% of target devices.',
  },
  {
    id: '407d998a-5973-4596-b0b1-48bcd2e11ef2',
    decision: 'recommended_for_diligence' as DecisionCode,
    rationale: 'Vernacular AI tutoring unlocked 80% Tier-4 & rural penetration at a fraction of offline coaching CAC.',
    question: 'What do multi-term paid renewal rates and independently measured exam score lifts look like across Tier-3/4 cohorts?',
    nextStep: 'Request cohort retention, paid conversion, and syllabus accuracy audit.',
    changeTrigger: 'Move to Watch if paid renewal drops sharply after exam season without organic referral offset.',
  },
  {
    id: '43fe1f71-daf2-4484-ac85-1b0d1e727b90',
    decision: 'watchlist' as DecisionCode,
    rationale: 'Between-visit personal health AI shifting toward agentic booking & care navigation; company release cites $12M total raised (Nov 2026).',
    question: 'What % of free health-chat users convert to paid care navigation, and how are clinical escalation guardrails audited?',
    nextStep: 'Reconcile $12M company release vs. $15M Inc42 aggregate and review paid retention.',
    changeTrigger: 'Move to Meet if paid longitudinal care conversion clears 8% with zero clinical safety incidents.',
  },
  {
    id: '28dee18d-dac2-4a33-b9ee-4ac67d1ba923',
    decision: 'watchlist' as DecisionCode,
    rationale: 'Self-serve Indian-language voice agent orchestration captures fast-growing SMB and enterprise telephony automation.',
    question: 'What are software gross margins after LLM + telephony COGS on noisy regional-dialect production calls?',
    nextStep: 'Benchmark latency, dialect accuracy, and net dollar retention across top 10 accounts.',
    changeTrigger: 'Move to Meet if net software gross margin exceeds 55% with >115% enterprise NRR.',
  },
  {
    id: '0c41eb30-a8f5-4d43-af99-8818894efd9a',
    decision: 'passed' as DecisionCode,
    rationale: 'Pivoted from AI companions toward vernacular interactive stories with no verified public active-user or retention disclosures.',
    question: 'What is the verified D30 retention of the current story format, and can human-written supply scale profitably?',
    nextStep: 'Monitor only if live D30 cohort retention and unit margins are published.',
    changeTrigger: 'Move to Watch if independent store/cohort data confirms durable D30 retention.',
  },
  {
    id: 'ab5f8ba7-6627-4827-990a-fd49f6eda156',
    decision: 'passed' as DecisionCode,
    rationale: 'Ambient AI wearable faces hardware margin compression, always-on workplace privacy friction, and smartphone OS bundling.',
    question: 'What are shipped active units, weekly recall usage, and hardware return/support rates?',
    nextStep: 'Hold pending verified shipped-unit retention and hardware gross margins.',
    changeTrigger: 'Move to Watch if >25K active devices sustain weekly usage past 6 months.',
  },
];

const INITIAL_DECISION_LOG: DecisionLogEntry[] = [
  {
    id: 'log-1',
    startupId: '0b45cb6a-7d29-45cc-91c8-bb782af7ccbe',
    companyName: 'Oolka',
    fromDecision: 'Watch',
    toDecision: 'Meet',
    note: 'Z47 Dec 2026 update confirmed $45M Bessemer Series B and 60M monthly Dhruva agent messages.',
    date: '18 Dec 2026',
  },
  {
    id: 'log-2',
    startupId: '43fe1f71-daf2-4484-ac85-1b0d1e727b90',
    companyName: 'August AI',
    fromDecision: 'New',
    toDecision: 'Watch',
    note: 'Agentic care shift promising, but reconciled $12M vs $15M funding reporting and awaiting paid cohort proof.',
    date: '22 Dec 2026',
  },
  {
    id: 'log-3',
    startupId: '0c41eb30-a8f5-4d43-af99-8818894efd9a',
    companyName: 'Companion Labs',
    fromDecision: 'Watch',
    toDecision: 'Pass',
    note: 'Interactive-story pivot lacks public retention metrics or confirmed live product website.',
    date: '27 Dec 2026',
  },
];

const COMPANY_SIGNAL_OVERRIDES: Record<string, {
  whyNow: string;
  keyRisk: string;
  changeTrigger: string;
  stageFunding?: string;
  reconciliationNote?: string;
}> = {
  Arivihan: {
    whyNow: '$10M Prosus Series A (2026); 80% Tier-4 student reach',
    keyRisk: 'Curriculum accuracy & paid annual student renewal',
    changeTrigger: 'Move to Watch if term-over-term paid renewal drops below 45%.',
    stageFunding: 'Series A · $10M',
  },
  AtomCrest: {
    whyNow: '₹10 Cr Speciale pre-seed; inline material QC on factory lines',
    keyRisk: 'OT line integration & industrial capex sales cycles',
    changeTrigger: 'Move to Watch when first 3 manufacturing lines move from pilot to paid annual contracts.',
  },
  'August AI': {
    whyNow: '$12M total (co. release, Nov 2026); agentic care shift',
    keyRisk: 'Clinical safety liability & free-chat monetization',
    changeTrigger: 'Move to Meet if paid care-navigation conversion exceeds 8% with clean clinical audit.',
    stageFunding: 'Early · $12M (co. release)',
    reconciliationNote: 'Company release (Nov 2026) states $12M total raised; Inc42 DataLabs aggregates $15M ($3M Oct 2025 seed + $12M Nov 2026). Displaying the primary company-stated $12M figure pending round breakdown.',
  },
  Bolna: {
    whyNow: 'Self-serve Indic voice agents gaining SMB/enterprise adoption',
    keyRisk: 'Model/telephony COGS & noisy regional-accent accuracy',
    changeTrigger: 'Move to Meet if net software gross margin clears 55% across 10+ paying accounts.',
  },
  'CLARC AI': {
    whyNow: '₹3.25 Cr MGS pre-seed; plant-floor yield optimization',
    keyRisk: 'Pilot-to-plant conversion & legacy OT system sync',
    changeTrigger: 'Move to Watch upon verified multi-plant expansion from an anchor industrial logo.',
  },
  'Companion Labs': {
    whyNow: '$2.5M Peak XV Surge seed (Feb 2026); vernacular story pivot',
    keyRisk: 'Human story supply cost & parasocial safety limits',
    changeTrigger: 'Move to Watch if published D30 retention and live product traction are verified.',
    stageFunding: 'Seed · $2.5M',
  },
  Curium: {
    whyNow: 'Brands tracking visibility inside generative AI search answers',
    keyRisk: 'Unverified traction & third-party LLM output volatility',
    changeTrigger: 'Move to Watch when recurring B2B ARR and customer logos are publicly verified.',
  },
  'Equal AI': {
    whyNow: '$30M Prosus Series B (2026); 1M+ MAU call assistant',
    keyRisk: 'iOS/Android OS telephony limits & parent enterprise split',
    changeTrigger: 'Move to Watch if OS policy updates restrict live call screening on iOS or Android.',
    stageFunding: 'Series B · $30M',
  },
  Gushwork: {
    whyNow: '$2.1M Lightspeed India seed; AI-search lead generation',
    keyRisk: 'LLM citation algorithm shifts & SMB CAC payback',
    changeTrigger: 'Tracked under Portfolio Watch as an AI-search distribution benchmark.',
    stageFunding: 'Seed · $2.1M',
  },
  Kello: {
    whyNow: 'Seed-stage evidence-over-CV hiring search workflow',
    keyRisk: 'Candidate data consent & recruiter ATS switching costs',
    changeTrigger: 'Move to Watch if paid recruiter seats expand meaningfully across mid-market tech teams.',
  },
  'kim.cc': {
    whyNow: 'Hybrid AI + trained human-operator support delivery model',
    keyRisk: 'Operator labor scaling & software gross-margin ceiling',
    changeTrigger: 'Move to Watch if software-assisted margin reaches >65% per resolved ticket.',
  },
  'Lymph Labs': {
    whyNow: '₹38 Cr upGrad backing (Dec 2026); traceable clinical literature AI',
    keyRisk: 'Medical hallucination liability & hospital procurement cycles',
    changeTrigger: 'Move to Meet if 5+ major hospital networks sign multi-year paid clinician seats.',
    stageFunding: 'Seed · ₹38 Cr',
  },
  Matiks: {
    whyNow: '$10M General Catalyst Pre-A (Oct 2026); social mental fitness',
    keyRisk: 'AI-light core gameplay & casual-game novelty churn',
    changeTrigger: 'Move to Meet if Jelo AI games drive >25% of payer conversion.',
    stageFunding: 'Pre-A · $10M',
  },
  NeoSapien: {
    whyNow: '$2M Merak seed (Dec 2025); India-first ambient AI wearable',
    keyRisk: 'Always-on recording privacy & hardware unit margins',
    changeTrigger: 'Move to Watch if >25K active devices sustain weekly recall usage past 6 months.',
    stageFunding: 'Seed · $2M',
  },
  Oolka: {
    whyNow: '$45M Bessemer Series B (Dec 2026); 60M monthly Dhruva msgs',
    keyRisk: 'Loan-partner conflict & repeat consumer agent utility',
    changeTrigger: 'Move to Pass if D90 repeat agent usage is <20% or >80% revenue is loan-lead fees.',
    stageFunding: 'Series B · $45M',
  },
  'Plutas.ai': {
    whyNow: '₹12.5 Cr Next Bharat seed; live weather parametric insurance',
    keyRisk: 'Weather basis risk & insurer regulatory sign-offs',
    changeTrigger: 'Move to Watch when underwriting volume scales across 3+ insurer partners.',
  },
  ProLearn: {
    whyNow: '₹30 Cr BEENEXT pre-seed (Jun 2026); 7M+ doubts solved',
    keyRisk: 'Exam hallucination risk & seasonal edtech CAC',
    changeTrigger: 'Move to Watch once paid post-exam retention cohort numbers are disclosed.',
    stageFunding: 'Pre-seed · ₹30 Cr',
  },
  'RevRag AI': {
    whyNow: '$2.5M Accion seed (Oct 2026); 45+ BFSI pilot links reported',
    keyRisk: 'BFSI compliance & model errors in financial advice',
    changeTrigger: 'Move to Watch when 10+ regulated BFSI institutions confirm production rollouts.',
    stageFunding: 'Seed · $2.5M',
  },
  'Shamrock AI': {
    whyNow: '$5M Endiya seed (2026); enterprise agentic governance',
    keyRisk: 'Long enterprise cycles & cloud-platform bundling',
    changeTrigger: 'Move to Watch upon Fortune-500 or large GCC production deployment proof.',
    stageFunding: 'Seed · $5M',
  },
  SpeakX: {
    whyNow: '$16M WestBridge round (Oct 2025); $7M ARR / 200K+ paid reported',
    keyRisk: 'Post-novelty fluency churn & 2026 run-rate lag',
    changeTrigger: 'Move to Meet if 2026 ARR and D90 fluency retention outperform 2025 baseline.',
    stageFunding: 'Growth · $16M',
  },
  SuperLiving: {
    whyNow: '$7M Lightspeed Series A (Jun 2026); 24K paid in 4 months',
    keyRisk: 'Wellness seasonality & non-medical claim boundaries',
    changeTrigger: 'Tracked under Portfolio Watch (Lightspeed Oct 2026 investment memo).',
    stageFunding: 'Series A · $7M',
  },
  Supernova: {
    whyNow: '10M+ downloads; media-reported $15M ARR spoken-English tutor',
    keyRisk: 'Spoken-accent latency & unclosed round status',
    changeTrigger: 'Move to Watch once audited ARR and new institutional round close.',
  },
  'Vaani AI Research': {
    whyNow: '$1M Bajaj Finserv bet (Dec 2026); Indic speech models',
    keyRisk: 'Dialect coverage & global foundation-model gap',
    changeTrigger: 'Move to Watch if enterprise voice API volume doubles across financial clients.',
    stageFunding: 'Seed · $1M',
  },
  WealthQ: {
    whyNow: '₹21.81–22 Cr Chiratae seed (2026); operator-led wealth AI',
    keyRisk: 'SEBI advisory perimeter & consumer trust CAC',
    changeTrigger: 'Move to Watch when live AUM / paying household subscriber count is disclosed.',
    stageFunding: 'Seed · ₹22 Cr',
  },
};

const scoreWeights = [
  { key: 'team', label: 'Team', weight: 25 },
  { key: 'problem_market', label: 'Problem and market', weight: 20 },
  { key: 'product', label: 'Product', weight: 20 },
  { key: 'traction', label: 'Traction', weight: 15 },
  { key: 'defensibility', label: 'Defensibility', weight: 10 },
  { key: 'timing', label: 'Timing', weight: 10 },
];

function asRow(value: unknown): Row {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
}

function listOf(value: unknown): Row[] {
  return Array.isArray(value) ? value.map(asRow) : [];
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&rsquo;|&#8217;|&#x2019;/gi, '’')
    .replace(/&lsquo;|&#8216;|&#x2018;/gi, '‘')
    .replace(/&rdquo;|&#8221;|&#x201d;/gi, '”')
    .replace(/&ldquo;|&#8220;|&#x201c;/gi, '“')
    .replace(/&mdash;|&#8212;/gi, '—')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&hellip;|&#8230;/gi, '…')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#039;/gi, "'")
    .replace(/&nbsp;/gi, ' ');
}

function cleanText(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return fallback;
  const text = decodeHtmlEntities(String(value).trim());
  if (!text) return fallback;
  if (/^(not known yet|no funding figure is stored|date not known)/i.test(text)) return fallback;
  return text;
}

function formatDate(value: unknown): string {
  if (!value) return '—';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function dateValue(row: Row): number {
  const raw = row.published_at || row.discovered_at || row.created_at;
  const time = raw ? new Date(String(raw)).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function getLocalValue<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getWorkspaceId(): string {
  const key = 'sil-workspace-id-v1';
  try {
    const current = window.localStorage.getItem(key);
    if (current && /^[0-9a-f-]{36}$/i.test(current)) return current;
    const next = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
          const random = Math.random() * 16 | 0;
          return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
        });
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return '00000000-0000-4000-8000-000000000001';
  }
}

function normaliseText(value: unknown): string {
  return String(value || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ' ').trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractedMentions(signal: Row): Row[] {
  return Array.isArray(signal.company_mentions)
    ? (signal.company_mentions as unknown[]).map(asRow).filter(item => String(item.name || '').trim())
    : [];
}

function isLightspeedPortfolioCompany(company: Row | null | undefined): boolean {
  if (!company) return false;
  const name = String(company.name || '').trim().toLowerCase();
  if (LIGHTSPEED_PORTFOLIO_NAMES.has(name)) return true;
  const investors = String(company.funding_investors_reported || '').toLowerCase();
  return investors.includes('lightspeed');
}

// Strict word-boundary company matching so short names like "Ema" never match inside substrings (e.g. "remained", "cinema")
function matchCompany(signal: Row, companies: Row[]): Row | null {
  const title = String(signal.article_title || '');
  const snippet = String(signal.article_snippet || '');
  const haystack = `${title} ${snippet}`;
  const sorted = companies
    .filter(company => String(company.name || '').trim().length > 2)
    .sort((a, b) => String(b.name || '').length - String(a.name || '').length);

  const directMatch = sorted.find(company => {
    const name = String(company.name || '').trim();
    if (!name) return false;
    // Require exact case-sensitive match for very short names <= 4 chars (e.g. Ema, Koo)
    const flags = name.length <= 4 ? '' : 'i';
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(name)}(?:$|[^a-z0-9])`, flags);
    return re.test(haystack);
  });
  if (directMatch) return directMatch;

  const extractedNames = extractedMentions(signal).flatMap(mention => [
    String(mention.name || ''),
    ...(Array.isArray(mention.aliases) ? mention.aliases.filter((alias): alias is string => typeof alias === 'string') : []),
  ]).map(normaliseText).filter(token => token.length > 2);

  return sorted.find(company => extractedNames.includes(normaliseText(company.name))) || null;
}

function formatCompactUsd(raw: unknown): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `$${Math.round(num / 1_000)}K`;
  return `$${num}`;
}

function extractFundingSnippet(raw: unknown): string {
  const text = String(raw || '');
  const dollar = text.match(/\$[0-9]+(?:\.[0-9]+)?(?:\s*[–-]\s*[0-9]+(?:\.[0-9]+)?)?\s*(?:M|Mn|million|B|Bn|K)?/i);
  if (dollar) return dollar[0].replace(/\s*million/i, 'M').replace(/\s*Mn/i, 'M').replace(/\s+/g, '');
  const rupee = text.match(/₹\s*[0-9]+(?:\.[0-9]+)?(?:\s*[–-]\s*[0-9]+(?:\.[0-9]+)?)?\s*(?:Cr|crore|L|lakh)?/i);
  if (rupee) return rupee[0].replace(/\s*crore/i, ' Cr').replace(/\s+/g, ' ').trim();
  return '';
}

function formatStageFunding(company: Row): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.stageFunding) {
    return COMPANY_SIGNAL_OVERRIDES[name].stageFunding!;
  }
  const rawStage = cleanText(company.stage, '');
  let stage = rawStage
    .replace(/Early institutional \/ seed-stage/i, 'Seed')
    .replace(/Pre-Series A/i, 'Pre-A')
    .split(/[.;]/)[0]
    .trim();
  if (stage.length > 20) stage = concisePhrase(stage, 2, 'Early').replace(/…$/, '');
  const amount = Number(company.funding_round_amount_reported);
  const currency = cleanText(company.funding_round_currency, '');
  const structuredRound = Number.isFinite(amount) && amount > 0 && currency
    ? (currency === 'INR'
      ? '₹' + (amount >= 10000000 ? (amount / 10000000).toFixed(amount % 10000000 === 0 ? 0 : 1) + ' Cr' : amount >= 100000 ? (amount / 100000).toFixed(1) + ' L' : amount.toLocaleString('en-IN'))
      : formatCompactUsd(amount))
    : '';
  const funding = extractFundingSnippet(company.funding_stage_verified || company.traction_signals || '')
    || structuredRound
    || formatCompactUsd(company.funding_total_reported_usd);
  if (stage && funding) return `${stage} · ${funding}`;
  if (stage) return `${stage} · Undisclosed`;
  if (funding) return `Early · ${funding}`;
  return 'Undisclosed';
}

function formatReportedRound(company: Row): string {
  const amount = Number(company.funding_round_amount_reported);
  const currency = cleanText(company.funding_round_currency, '');
  if (!Number.isFinite(amount) || amount <= 0 || !currency) return '';
  const formatted = currency === 'INR'
    ? '₹' + (amount >= 10000000 ? (amount / 10000000).toFixed(amount % 10000000 === 0 ? 0 : 1) + ' Cr' : amount >= 100000 ? (amount / 100000).toFixed(1) + ' L' : amount.toLocaleString('en-IN'))
    : currency + ' ' + amount.toLocaleString('en-US');
  const round = cleanText(company.funding_round_type, 'Funding round');
  const date = cleanText(company.funding_source_date, '');
  const dateLabel = date ? new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '';
  return [formatted, round, dateLabel].filter(Boolean).join(' · ');
}

function formatHqPill(hqRaw: unknown): string {
  const raw = String(hqRaw || '').toLowerCase();
  if (!raw) return 'IND';
  const hasBlr = /bengaluru|bangalore/.test(raw);
  const hasUs = /united states|san francisco|new york|seattle|usa/.test(raw);
  if (hasBlr && hasUs) return 'US / BLR';
  if (hasBlr) return 'BLR';
  if (/hyderabad/.test(raw)) return 'HYD';
  if (/gurugram|gurgaon|delhi|noida|ncr/.test(raw)) return 'DEL';
  if (/mumbai/.test(raw)) return 'MUM';
  if (/jaipur/.test(raw)) return 'JAI';
  if (/pune/.test(raw)) return 'PUN';
  if (/chennai/.test(raw)) return 'MAA';
  return 'IND';
}

function concisePhrase(raw: unknown, maxWords = 8, fallback = '—'): string {
  const text = cleanText(raw, '');
  if (!text) return fallback;
  const firstClause = text.split(/[.;\n]/)[0]?.trim() || text;
  const words = firstClause.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return firstClause;
  return words.slice(0, maxWords).join(' ') + '…';
}

function deriveWhyNow(company: Row, latestSignal: Row | null): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.whyNow) return COMPANY_SIGNAL_OVERRIDES[name].whyNow;
  const interesting = concisePhrase(company.why_interesting, 10, '');
  if (interesting) return interesting;
  const traction = concisePhrase(company.traction_signals, 10, '');
  if (traction) return traction;
  if (latestSignal?.article_title) return concisePhrase(latestSignal.article_title, 9);
  const cat = cleanText(company.ai_category || company.sector, 'AI');
  return `${name || 'Team'} advancing ${cat.toLowerCase()} wedge`;
}

function deriveKeyRisk(company: Row): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.keyRisk) return COMPANY_SIGNAL_OVERRIDES[name].keyRisk;
  const candidates = [company.key_investment_risks, company.key_risks]
    .map(val => concisePhrase(val, 8, ''))
    .filter(text => text && !/^(?:strong|early funding|useful|relevant|emerging)\b/i.test(text));
  if (candidates.length > 0) return candidates[0];
  if (String(company.mandate_fit || '') === 'Outside Mandate') return `${name || 'Model'} sits outside core AI thesis`;
  const cat = cleanText(company.ai_category || company.sector, 'AI').toLowerCase();
  return `${name || 'Company'} ${cat} retention & margin proof`;
}

function defaultChangeTrigger(company: Row): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.changeTrigger) return COMPANY_SIGNAL_OVERRIDES[name].changeTrigger;
  const seed = CURATED_STARTER_DECISIONS.find(s => s.id === String(company.id || ''));
  if (seed?.changeTrigger) return seed.changeTrigger;
  return `Move to Meet when independent D90 retention and paid unit economics validate ${name || 'the thesis'}.`;
}

function isAICompany(company: Row): boolean {
  return Boolean(String(company.ai_category || '').trim())
    || String(company.sector || '').toLowerCase().includes('ai');
}

function deriveAICategory(company: Row): string {
  const explicit = String(company.ai_category || '').trim();
  if (explicit) return explicit;
  const text = [company.sub_sector, company.description, company.product_and_problem, company.sector].map(v => String(v || '')).join(' ').toLowerCase();
  if (/consumer\s*\+\s*ai|consumer ai|companion|personal assistant|personal finance|wellness|wearable|tutor|learning app|brain games/.test(text)) return 'Consumer AI';
  if (/health|medical|clinical|patient|diagnostic|hospital|pharma/.test(text)) return 'Healthcare AI';
  if (/fintech|finance|credit|loan|bank|insurance|payments/.test(text)) return 'Fintech AI';
  if (/voice|speech|conversational|call agent/.test(text)) return 'Voice AI';
  if (/developer|coding|code review|software engineering/.test(text)) return 'Developer Tools';
  if (/infrastructure|inference|gpu|model hosting|cloud platform/.test(text)) return 'AI Infrastructure';
  if (/enterprise|b2b|saas|agent|automation/.test(text)) return 'Enterprise AI';
  return 'Other AI';
}

function confidenceInfo(value: unknown): { label: 'High' | 'Med' | 'Low'; tone: 'high' | 'med' | 'low' } {
  const text = String(value || '').toLowerCase();
  if (text === 'high') return { label: 'High', tone: 'high' };
  if (text === 'medium' || text === 'med') return { label: 'Med', tone: 'med' };
  return { label: 'Low', tone: 'low' };
}

function humanDecision(value: unknown): DecisionLabel {
  if (value === 'recommended_for_diligence' || value === 'Meet') return 'Meet';
  if (value === 'watchlist' || value === 'Watch') return 'Watch';
  if (value === 'passed' || value === 'Pass') return 'Pass';
  return 'New';
}

function decisionCodeFromLabel(label: string): DecisionCode | 'removed' {
  if (label === 'Meet') return 'recommended_for_diligence';
  if (label === 'Watch') return 'watchlist';
  if (label === 'Pass') return 'passed';
  return 'removed';
}

function deriveThesisBullets(company: Row, reportContent: Row): [string, string, string] {
  const problem = cleanText(reportContent.product || company.product_and_problem || company.description, 'Problem statement not sufficiently documented.');
  const wedge = cleanText(reportContent.why_now || company.why_interesting || company.traction_signals, 'No catalyst or traction evidence documented.');
  const moat = cleanText(reportContent.my_view || company.investment_thesis || company.distribution_strategy, 'Defensibility requires further founder diligence.');
  return [problem, wedge, moat];
}

function deriveFounderQuestions(company: Row, reportContent: Row): string[] {
  if (Array.isArray(reportContent.founder_questions) && reportContent.founder_questions.length > 0) {
    return (reportContent.founder_questions as unknown[]).map(item => String(item)).slice(0, 3);
  }
  const seed = CURATED_STARTER_DECISIONS.find(s => s.id === String(company.id || ''));
  const firstQ = seed?.question || `What evidence shows cohort durability toward ${cleanText(company.next_milestone, 'the next 90-day retention milestone')}?`;
  return [
    firstQ,
    `How does the product hold margin and retention against: ${deriveKeyRisk(company).toLowerCase()}?`,
    'What share of current usage is unincentivized, paid production usage vs. promotional trials?',
  ];
}

function classifyFailurePattern(item: Row): Exclude<FailurePattern, 'All'> {
  const name = String(item.company_name || '').toLowerCase();
  const text = `${item.reason || ''} ${item.screening_rule || ''} ${item.documented_failure_factors || ''}`.toLowerCase();
  if (/dunzo|shoffr|greenikk|otipy/.test(name) || /unit|margin|burn|fleet|dark-store|working-capital/.test(text)) return 'Unit Economics & Burn';
  if (/hike|zoplar/.test(name) || /regulatory|cdsco|compliance|arbitrage/.test(text)) return 'Regulatory & Compliance';
  if (/insurstaq/.test(name) || /wrapper|llm/.test(text)) return 'Thin AI / Commoditisation';
  return 'Retention & Habit';
}

function findGraveyardWarning(company: Row, graveyard: Row[]): { companyName: string; rule: string; item: Row } | null {
  if (!graveyard.length) return null;
  const sector = String(company.sector || '').toLowerCase();
  const desc = `${company.description || ''} ${company.ai_category || ''}`.toLowerCase();
  let targetName = '';
  if (sector.includes('consumer') || desc.includes('consumer') || desc.includes('tutor') || desc.includes('social')) targetName = 'Koo';
  else if (sector.includes('health') || desc.includes('health') || desc.includes('clinical')) targetName = 'Zoplar';
  else if (sector.includes('fintech') || desc.includes('fintech') || desc.includes('insur')) targetName = 'InsurStaq.ai';
  else if (/dev|code|agent|voice|infra/.test(desc)) targetName = 'Rocket (formerly DhiWise)';
  else if (sector.includes('commerce')) targetName = 'Otipy';

  const matched = (targetName && graveyard.find(g => String(g.company_name || '') === targetName))
    || graveyard.find(g => g.sector && sector && String(g.sector).toLowerCase() === sector)
    || graveyard[0];
  if (!matched) return null;
  return {
    companyName: String(matched.company_name || 'Past case'),
    rule: cleanText(matched.screening_rule, cleanText(matched.lessons_for_founders_and_investors, 'Validate unit economics and D30 retention early.')),
    item: matched,
  };
}

function classifyEventType(text: string): string {
  const low = text.toLowerCase();
  if (/\b(shuts? down|shutting down|winds? down|closure|ceases? operations|insolvency|bankruptcy|liquidation)\b/.test(low)) return 'Shutdown';
  if (/\b(acquires?|acquisition|acquired|stake|merger|buyout|takes over)\b/.test(low)) return 'M&A';
  if (/\b(raises?|raised|funding|fundraise|series [a-f]|seed round|pre-seed|investment round)\b/.test(low)) return 'Funding';
  if (/\b(launch(?:es|ed)?|unveils?|rolls? out|introduces?|releases?)\b/.test(low)) return 'Product launch';
  if (/\b(expands?|expansion|enters? .* market|goes? global)\b/.test(low)) return 'Expansion';
  if (/\b(partners? with|partnership|collaborat(?:es|ion))\b/.test(low)) return 'Partnership';
  if (/\b(revenue|arr|customers?|users?|gmv|profitability|ebitda|retention|growth)\b/.test(low)) return 'Traction';
  if (/\b(regulat(?:ion|ory)|rbi|sebi|approval|license|licence|compliance|ban)\b/.test(low)) return 'Regulatory';
  return 'Update';
}

function storyFingerprint(title: string): string {
  const stopwords = new Set([
    'the', 'a', 'an', 'in', 'on', 'to', 'for', 'of', 'and', 'with', 'from', 'by', 'as', 'at', 'is', 'are',
    'majority', 'stake', 'digital', 'learning', 'platform', 'education', 'startup', 'company', 'report', 'reports',
    'percent', 'pc', 'crore', 'cr', 'mn', 'million', 'usd', 'rs', 'inr', 'fund', 'round', 'funding', 'raises',
    'says', 'said', 'after', 'over', 'into', 'more', 'new', 'india', 'indian', 'limited', 'ltd',
  ]);
  const tokens = normaliseText(title)
    .split(' ')
    .filter(token => token.length > 2 && !stopwords.has(token) && !/^\d+$/.test(token) && !/^\d+\.\d+$/.test(token));
  return [...new Set(tokens)].sort().join('|') || normaliseText(title);
}

function isNoiseMarketArticle(signal: Row): boolean {
  const cls = String(signal.article_classification || '');
  if (cls === 'not_startup_related') return true;
  const text = `${signal.article_title || ''} ${signal.article_snippet || ''}`.toLowerCase();
  return /\b(mutual funds?|sensex|nifty|sip returns?|fixed deposits?|derivatives|f&o|csb bank|hybrid fund|santa and stock|gst demand)\b/.test(text);
}

function isRoundupOrReading(signal: Row): boolean {
  const cls = String(signal.article_classification || '');
  if (['market_analysis', 'multi_company_roundup'].includes(cls)) return true;
  const title = String(signal.article_title || '').trim();
  const typeText = `${signal.source_type || ''} ${title}`.toLowerCase();
  return /\b(?:daily|weekly|monthly)\s+(?:startup\s+)?round[\s-]?up\b|\bround[\s-]?up\b|\b(?:and|&)\s+more\s*$/i.test(title)
    || /(opinion|editorial|market reading|weekly recap|perspective|weekly funding)/.test(typeText);
}

function buildSignalGroups(signals: Row[], companies: Row[], dismissedIds: string[]): DeduplicatedSignalGroup[] {
  const filtered = signals.filter(signal => {
    const id = String(signal.id || '');
    if (dismissedIds.includes(id)) return false;
    if (isNoiseMarketArticle(signal) || isRoundupOrReading(signal)) return false;
    return true;
  });

  const groups = new Map<string, DeduplicatedSignalGroup>();
  for (const signal of filtered) {
    const matched = matchCompany(signal, companies);
    const title = decodeHtmlEntities(String(signal.article_title || '').trim());
    if (!title) continue;
    const fp = storyFingerprint(title);
    const key = 'story:' + fp;

    const article: SignalArticle = {
      id: String(signal.id || ''),
      title,
      url: String(signal.article_url || ''),
      sourceName: String(signal.source_name || 'Source'),
      snippet: decodeHtmlEntities(String(signal.article_snippet || '').trim()),
      publishedAt: formatDate(signal.published_at || signal.discovered_at),
      classification: String(signal.article_classification || ''),
      raw: signal,
    };

    const existing = groups.get(key);
    if (existing) {
      if (!existing.articles.some(a => a.url === article.url || (a.sourceName === article.sourceName && a.title === article.title))) {
        existing.articles.push(article);
      }
      if (dateValue(signal) > existing.timestamp) {
        existing.timestamp = dateValue(signal);
        existing.date = formatDate(signal.published_at || signal.discovered_at);
        existing.primary = article;
        existing.headline = title;
      }
      if (!existing.company && matched) existing.company = matched;
      if (!existing.summary && article.snippet) existing.summary = article.snippet;
    } else {
      groups.set(key, {
        key,
        headline: title,
        date: formatDate(signal.published_at || signal.discovered_at),
        timestamp: dateValue(signal),
        eventType: classifyEventType(`${title} ${article.snippet}`),
        company: matched,
        summary: article.snippet,
        articles: [article],
        primary: article,
      });
    }
  }

  return Array.from(groups.values()).sort((a, b) => b.timestamp - a.timestamp);
}

function specificSignalSummary(group: DeduplicatedSignalGroup): string {
  const snippet = cleanText(group.summary || group.primary.snippet, '');
  if (snippet && normaliseText(snippet) !== normaliseText(group.headline)) {
    return snippet;
  }
  if (group.company) {
    return `Tracked ${deriveAICategory(group.company)} profile (${formatStageFunding(group.company)}): ${cleanText(group.company.description, 'Open brief for diligence context.')}`;
  }
  return '';
}

function radarProductLine(company: Row): string {
  const detailed = cleanText(company.product_and_problem, '');
  const description = cleanText(company.description, '');
  const generic = /listed in inc42|ai application|product detail requires primary.source verification/i;
  if (detailed && !generic.test(detailed)) return concisePhrase(detailed, 16, detailed);
  if (description && !generic.test(description)) return concisePhrase(description, 16, description);
  return `${cleanText(company.sub_sector || company.ai_category, 'AI')} product`;
}

function splitGraveyardUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    for (const part of entry.split('|')) {
      const trimmed = part.trim();
      if (/^https?:\/\//i.test(trimmed) && !out.includes(trimmed)) out.push(trimmed);
    }
  }
  return out;
}

function buildOutreachDraft(company: Row, questions: string[]): string {
  const name = cleanText(company.name, 'there');
  const stageFunding = formatStageFunding(company);
  const wedge = concisePhrase(company.why_interesting || company.description, 18, 'your recent product progress');
  return [
    `Subject: Quick note on ${name} (${stageFunding})`,
    '',
    `Hi ${name} team,`,
    '',
    `I have been following your work on ${cleanText(company.description, 'building AI-native workflows in India')} and noted ${wedge.toLowerCase()}.`,
    '',
    `I would love to spend 20 minutes learning how you are thinking about ${questions[0] ? questions[0].replace(/\?$/, '').toLowerCase() : 'cohort retention and product defensibility'} over the next two quarters.`,
    '',
    'Best,',
    'Anoop',
  ].join('\n');
}

function makeEmptyEditor(company: Row): ManualEditor {
  return {
    oneLiner: String(company.description || ''),
    recommendation: '',
    decisionReason: '',
    whyNow: '',
    biggestRisk: String(company.key_risks || company.key_investment_risks || ''),
    product: String(company.product_and_problem || company.description || ''),
    traction: String(company.traction_signals || ''),
    founders: String(company.founder_background || ''),
    founderQuestions: '',
    myView: '',
    whatDifferent: '',
    confidence: 'Insufficient',
    scores: scoreWeights.map(item => ({
      key: item.key,
      label: item.label,
      weight: item.weight,
      score: '',
      evidence: '',
      sourceUrl: '',
    })),
    sourcesReviewed: false,
  };
}

export default function RedesignedWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [workspaceId] = useState(() => getWorkspaceId());
  const [view, setView] = useState<View>(() => {
    const p = new URLSearchParams(window.location.search).get('tab');
    if (p === 'companies' || p === 'radar') return 'radar';
    if (p === 'pipeline' || p === 'shortlist') return 'shortlist';
    if (p === 'signals' || p === 'discover') return 'discover';
    if (p === 'lessons' || p === 'graveyard') return 'graveyard';
    return 'week';
  });
  const [signalsTab, setSignalsTab] = useState<SignalsTab>('company');
  const [companies, setCompanies] = useState<Row[]>([]);
  const [signals, setSignals] = useState<Row[]>([]);
  const [decisions, setDecisions] = useState<Row[]>([]);
  const [reports, setReports] = useState<Row[]>([]);
  const [trends, setTrends] = useState<Row[]>([]);
  const [graveyard, setGraveyard] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Companies filters
  const [query, setQuery] = useState('');
  const [aiCategoryFilter, setAiCategoryFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [nextStepFilter, setNextStepFilter] = useState('');
  const [sortMode, setSortMode] = useState('signal');

  // Interactive workspace state
  const [dismissedSignalIds, setDismissedSignalIds] = useState<string[]>(() => getLocalValue(DISMISSED_KEY, []));
  const [removedStarterIds, setRemovedStarterIds] = useState<string[]>(() => getLocalValue(REMOVED_STARTERS_KEY, []));
  const [changeTriggers, setChangeTriggers] = useState<Record<string, string>>(() => getLocalValue(TRIGGERS_KEY, {}));
  const [decisionLog, setDecisionLog] = useState<DecisionLogEntry[]>(() => getLocalValue(DECISION_LOG_KEY, INITIAL_DECISION_LOG));
  const [selectedTriageKey, setSelectedTriageKey] = useState('');

  // Pipeline & Lessons UI state
  const [expandedPipelineIds, setExpandedPipelineIds] = useState<string[]>([]);
  const [memoPreviewOpen, setMemoPreviewOpen] = useState(false);
  const [lessonFilter, setLessonFilter] = useState<FailurePattern>('All');
  const [expandedLessonIds, setExpandedLessonIds] = useState<string[]>([]);

  // Drawer & editor
  const [savingDecision, setSavingDecision] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Row | null>(null);
  const [companyDetail, setCompanyDetail] = useState<Row | null>(null);
  const [companyReport, setCompanyReport] = useState<Row | null>(null);
  const [loadingCompany, setLoadingCompany] = useState(false);
  const [decisionRationale, setDecisionRationale] = useState('');
  const [triggerDraft, setTriggerDraft] = useState('');
  const [outreachOpen, setOutreachOpen] = useState(false);
  const [editor, setEditor] = useState<ManualEditor | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [publishingReport, setPublishingReport] = useState(false);
  const [signinOpen, setSigninOpen] = useState(false);
  const [signinEmail, setSigninEmail] = useState('');
  const [signinSending, setSigninSending] = useState(false);
  const [signinMessage, setSigninMessage] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissedSignalIds)); } catch { /* ignore */ }
  }, [dismissedSignalIds]);
  useEffect(() => {
    try { window.localStorage.setItem(REMOVED_STARTERS_KEY, JSON.stringify(removedStarterIds)); } catch { /* ignore */ }
  }, [removedStarterIds]);
  useEffect(() => {
    try { window.localStorage.setItem(TRIGGERS_KEY, JSON.stringify(changeTriggers)); } catch { /* ignore */ }
  }, [changeTriggers]);
  useEffect(() => {
    try { window.localStorage.setItem(DECISION_LOG_KEY, JSON.stringify(decisionLog.slice(0, 25))); } catch { /* ignore */ }
  }, [decisionLog]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync URL query params for shareable tabs & company briefs
  function updateUrlParams(nextView: View, companyId?: string) {
    try {
      const url = new URL(window.location.href);
      const tabSlug: Record<View, string> = {
        week: 'this-week',
        radar: 'companies',
        shortlist: 'pipeline',
        discover: 'signals',
        graveyard: 'lessons',
      };
      url.searchParams.set('tab', tabSlug[nextView]);
      if (companyId) url.searchParams.set('company', companyId);
      else url.searchParams.delete('company');
      window.history.replaceState({}, '', url.toString());
    } catch { /* ignore */ }
  }

  function switchTab(nextView: View) {
    setView(nextView);
    setError('');
    // Never carry transient search/filter state unexpectedly across pages
    if (nextView !== 'radar') {
      setQuery('');
      setAiCategoryFilter('');
      setStageFilter('');
      setNextStepFilter('');
    }
    updateUrlParams(nextView, selectedCompany ? String(selectedCompany.id || '') : undefined);
  }

  async function apiFetch(path: string, init: RequestInit = {}) {
    const response = await fetch(API + path, {
      ...init,
      headers: {
        apikey: supabasePublishableKey,
        'X-Workspace-ID': workspaceId,
        ...(session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}),
        ...(init.headers || {}),
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(String(payload.detail || 'The request could not be completed.'));
    return payload;
  }

  async function loadWorkspace(showSpinner = true) {
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError('');
    const endpoints = [
      '/api/startups?limit=500',
      '/api/source-items',
      '/api/startup-decisions',
      '/api/research-reports?limit=100',
      '/api/market-trends',
      '/api/graveyard',
    ];
    const results = await Promise.all(
      endpoints.map(path =>
        apiFetch(path)
          .then(data => ({ ok: true as const, data }))
          .catch(reason => ({ ok: false as const, reason })),
      ),
    );
    const [companiesResult, signalsResult, decisionsResult, reportsResult, trendsResult, graveyardResult] = results;
    const loadedCompanies = companiesResult.ok && Array.isArray(companiesResult.data.items) ? companiesResult.data.items : [];
    if (companiesResult.ok) setCompanies(loadedCompanies);
    if (signalsResult.ok) setSignals(Array.isArray(signalsResult.data.items) ? signalsResult.data.items : []);
    if (decisionsResult.ok) setDecisions(Array.isArray(decisionsResult.data.items) ? decisionsResult.data.items : []);
    if (reportsResult.ok) setReports(Array.isArray(reportsResult.data.items) ? reportsResult.data.items : []);
    if (trendsResult.ok) setTrends(Array.isArray(trendsResult.data.items) ? trendsResult.data.items : []);
    if (graveyardResult.ok) setGraveyard(Array.isArray(graveyardResult.data.items) ? graveyardResult.data.items : []);

    if (results.every(result => !result.ok)) {
      const firstErr = results.find(r => !r.ok) as { ok: false; reason: unknown } | undefined;
      setError(firstErr?.reason instanceof Error ? firstErr.reason.message : 'Unable to connect to the workspace.');
    }

    // Open shareable deep-linked company brief if ?company=<id> is in URL
    const linkedCompanyId = new URLSearchParams(window.location.search).get('company');
    if (linkedCompanyId && loadedCompanies.length > 0 && !selectedCompany) {
      const match = loadedCompanies.find((c: Row) => String(c.id || '') === linkedCompanyId);
      if (match) void openCompany(match, false);
    }

    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    void loadWorkspace(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token, workspaceId]);

  const effectiveDecisions = useMemo(() => {
    const map = new Map<string, Row>();
    for (const seed of CURATED_STARTER_DECISIONS) {
      if (!removedStarterIds.includes(seed.id)) {
        map.set(seed.id, { startup_id: seed.id, decision: seed.decision, rationale: seed.rationale, is_starter_pick: true });
      }
    }
    for (const item of decisions) {
      const id = String(item.startup_id || '');
      if (id) map.set(id, item);
    }
    return map;
  }, [decisions, removedStarterIds]);

  const effectiveDecisionsList = useMemo(
    () => Array.from(effectiveDecisions.values()),
    [effectiveDecisions],
  );

  const latestSignalFor = (company: Row): Row | null => {
    const matched = signals.filter(s => matchCompany(s, [company]) !== null);
    return matched.sort((a, b) => dateValue(b) - dateValue(a))[0] || null;
  };

  // Screen 1: Three founders I would meet this week (non-portfolio picks, standing still)
  const weeklyMeetCards = useMemo(() => {
    return WEEKLY_MEET_PICKS.map(pick => {
      const company = companies.find(c => String(c.id) === pick.id)
        || companies.find(c => String(c.name || '').toLowerCase() === pick.name.toLowerCase());
      if (!company) return null;
      return { company, pick };
    }).filter((item): item is { company: Row; pick: typeof WEEKLY_MEET_PICKS[number] } => Boolean(item));
  }, [companies]);

  // Separate Portfolio Watch strip (existing Lightspeed portfolio companies tracked for benchmarking)
  const portfolioWatchCards = useMemo(() => {
    return ['SuperLiving', 'Gushwork']
      .map(name => companies.find(c => String(c.name || '').toLowerCase() === name.toLowerCase()))
      .filter((c): c is Row => Boolean(c));
  }, [companies]);

  // Vetted AI companies (High & Medium confidence multi-source profiles)
  const vettedAiCompanies = useMemo(
    () => companies.filter(company => isAICompany(company) && confidenceInfo(company.research_confidence).label !== 'Low'),
    [companies],
  );

  // Deduplicated Company Signals (excluding roundups & noise)
  const signalGroups = useMemo(
    () => buildSignalGroups(signals, companies, dismissedSignalIds),
    [signals, companies, dismissedSignalIds],
  );

  // Homepage "What changed for tracked companies": prioritize updates matched cleanly to tracked companies
  const trackedChanges = useMemo(() => {
    const matched = signalGroups.filter(g => g.company !== null);
    const list = matched.length >= 3 ? matched : signalGroups;
    return list.slice(0, 5);
  }, [signalGroups]);

  const marketReading = useMemo(
    () => signals
      .filter(signal => (isRoundupOrReading(signal) || String(signal.article_classification || '') === 'ecosystem_news')
        && !isNoiseMarketArticle(signal)
        && !dismissedSignalIds.includes(String(signal.id)))
      .sort((a, b) => dateValue(b) - dateValue(a)),
    [signals, dismissedSignalIds],
  );

  useEffect(() => {
    if (!signalGroups.length) {
      setSelectedTriageKey('');
      return;
    }
    if (!selectedTriageKey || !signalGroups.some(item => item.key === selectedTriageKey)) {
      setSelectedTriageKey(signalGroups[0].key);
    }
  }, [signalGroups, selectedTriageKey]);

  const activeSignalItem = useMemo(
    () => signalGroups.find(item => item.key === selectedTriageKey) || signalGroups[0] || null,
    [signalGroups, selectedTriageKey],
  );

  const aiCategoryOptions = useMemo(
    () => Array.from(new Set(vettedAiCompanies.map(c => deriveAICategory(c)).filter(Boolean))).sort(),
    [vettedAiCompanies],
  );

  const filteredCompanies = useMemo(() => {
    let items = [...vettedAiCompanies];
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      items = items.filter(company =>
        `${company.name || ''} ${company.description || ''} ${company.sector || ''} ${deriveAICategory(company)}`.toLowerCase().includes(needle),
      );
    }
    if (aiCategoryFilter) items = items.filter(c => deriveAICategory(c) === aiCategoryFilter);
    if (stageFilter) items = items.filter(c => formatStageFunding(c).toLowerCase().includes(stageFilter.toLowerCase()));
    if (nextStepFilter) items = items.filter(c => humanDecision(effectiveDecisions.get(String(c.id))?.decision) === nextStepFilter);

    items.sort((a, b) => {
      if (sortMode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortMode === 'recent') return dateValue(latestSignalFor(b) || b) - dateValue(latestSignalFor(a) || a);
      const rankDecision = (c: Row) => {
        const d = humanDecision(effectiveDecisions.get(String(c.id))?.decision);
        if (d === 'Meet') return 4;
        if (d === 'Watch') return 3;
        if (d === 'New') return 2;
        return 1;
      };
      const diff = rankDecision(b) - rankDecision(a);
      if (diff !== 0) return diff;
      const confRank = (c: Row) => confidenceInfo(c.research_confidence).label === 'High' ? 3 : 2;
      return (confRank(b) - confRank(a)) || String(a.name || '').localeCompare(String(b.name || ''));
    });
    return items;
  }, [vettedAiCompanies, query, aiCategoryFilter, stageFilter, nextStepFilter, sortMode, effectiveDecisions, signals]);

  const hasActiveCompanyFilters = Boolean(query || aiCategoryFilter || stageFilter || nextStepFilter);

  function clearCompanyFilters() {
    setQuery('');
    setAiCategoryFilter('');
    setStageFilter('');
    setNextStepFilter('');
    setSortMode('signal');
  }

  async function openCompany(company: Row, updateUrl = true) {
    const id = String(company.id || '');
    setSelectedCompany(company);
    setCompanyDetail(null);
    setCompanyReport(null);
    setOutreachOpen(false);
    const activeDec = effectiveDecisions.get(id);
    setDecisionRationale(String(activeDec?.rationale || ''));
    setTriggerDraft(changeTriggers[id] ?? defaultChangeTrigger(company));
    if (updateUrl) updateUrlParams(view, id);
    setLoadingCompany(true);
    setError('');
    try {
      const detail = await apiFetch('/api/startups/' + encodeURIComponent(id));
      setCompanyDetail(detail);
      const associated = reports.find(r => String(r.startup_id || '') === id && r.status === 'completed' && r.human_reviewed === true)
        || reports.find(r => String(r.startup_id || '') === id && r.status === 'completed');
      if (associated?.id) {
        const report = await apiFetch('/api/research-reports/' + encodeURIComponent(String(associated.id)));
        setCompanyReport(report);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load this company brief.');
    } finally {
      setLoadingCompany(false);
    }
  }

  function closeCompany() {
    setSelectedCompany(null);
    setCompanyDetail(null);
    setCompanyReport(null);
    setEditorOpen(false);
    setEditor(null);
    setOutreachOpen(false);
    updateUrlParams(view);
  }

  async function saveDecision(startupId: string, decision: DecisionCode | 'removed', rationale = '') {
    setSavingDecision(true);
    setError('');
    const previousLabel = humanDecision(effectiveDecisions.get(startupId)?.decision);
    const nextLabel = decision === 'removed' ? 'Removed' : humanDecision(decision);
    const companyObj = companies.find(c => String(c.id) === startupId);
    const companyName = cleanText(companyObj?.name, 'Company');

    try {
      if (decision === 'removed') {
        setRemovedStarterIds(current => current.includes(startupId) ? current : [...current, startupId]);
      } else {
        setRemovedStarterIds(current => current.filter(id => id !== startupId));
      }
      await apiFetch('/api/startup-decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startup_id: startupId, decision, rationale: rationale.slice(0, 1200) }),
      });
      const payload = await apiFetch('/api/startup-decisions');
      setDecisions(Array.isArray(payload.items) ? payload.items : []);

      if (previousLabel !== nextLabel) {
        const entry: DecisionLogEntry = {
          id: `${startupId}-${Date.now()}`,
          startupId,
          companyName,
          fromDecision: previousLabel,
          toDecision: nextLabel,
          note: rationale.trim() || `Updated conviction to ${nextLabel}.`,
          date: formatDate(new Date().toISOString()),
        };
        setDecisionLog(current => [entry, ...current].slice(0, 25));
      }
      setToast(decision === 'removed' ? `${companyName} removed from Pipeline.` : `Saved ${companyName} as ${nextLabel}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save this decision.');
    } finally {
      setSavingDecision(false);
    }
  }

  function saveChangeTrigger(startupId: string) {
    const clean = triggerDraft.trim();
    if (!clean) return;
    setChangeTriggers(current => ({ ...current, [startupId]: clean }));
    setToast('Change trigger saved to this browser.');
  }

  function buildWeeklyMemoText(): string {
    const sections = [
      { key: 'recommended_for_diligence', title: 'MEET — Priority Founder Calls' },
      { key: 'watchlist', title: 'WATCH — Tracking Triggers' },
      { key: 'passed', title: 'PASS — Revisit Criteria' },
    ];
    const lines = [
      'Startup Intelligence Lab — Weekly Investment Memo (by Anoop)',
      `Generated ${formatDate(new Date().toISOString())} · ${vettedAiCompanies.length} vetted startups tracked`,
      '',
    ];
    for (const sec of sections) {
      const items = effectiveDecisionsList.filter(item => item.decision === sec.key);
      lines.push(`${sec.title} (${items.length})`);
      if (items.length === 0) {
        lines.push('  • None');
      } else {
        for (const item of items) {
          const id = String(item.startup_id || '');
          const company = companies.find(c => String(c.id) === id) || ('startups' in item ? asRow(item.startups) : {});
          const seed = CURATED_STARTER_DECISIONS.find(s => s.id === id);
          const trigger = changeTriggers[id] || defaultChangeTrigger(company);
          lines.push(`  • ${cleanText(company.name)} (${formatStageFunding(company)} · ${formatHqPill(company.headquarters)})`);
          lines.push(`    Reason: ${cleanText(item.rationale || seed?.rationale || company.why_interesting)}`);
          lines.push(`    Next: ${cleanText(seed?.nextStep || company.next_milestone, 'Confirm next milestone')} | Trigger: ${trigger}`);
        }
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  async function copyText(text: string, successMsg: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(successMsg);
    } catch {
      setToast('Clipboard unavailable in this browser.');
    }
  }

  async function copyPartnerBrief(company: Row, reportContent: Row, warning: { companyName: string; rule: string } | null) {
    const id = String(company.id || '');
    const name = cleanText(company.name, 'Startup');
    const decision = humanDecision(effectiveDecisions.get(id)?.decision);
    const [problem, wedge] = deriveThesisBullets(company, reportContent);
    const lines = [
      `${name} (${formatStageFunding(company)} · ${formatHqPill(company.headquarters)}) — Decision: ${decision}`,
      `• Wedge: ${concisePhrase(wedge || problem, 22)}`,
      `• Why Now: ${deriveWhyNow(company, latestSignalFor(company))}`,
      `• Biggest Risk: ${deriveKeyRisk(company)}`,
      `• Change Trigger: ${changeTriggers[id] || defaultChangeTrigger(company)}`,
      `• Failure Check (${warning?.companyName || 'Sector'}): ${warning?.rule || 'Validate D30 retention & unit economics.'}`,
    ];
    await copyText(lines.join('\n'), 'One-page brief copied to clipboard.');
  }

  function dismissSignalGroup(group: DeduplicatedSignalGroup) {
    const ids = group.articles.map(a => a.id).filter(Boolean);
    setDismissedSignalIds(current => Array.from(new Set([...current, ...ids])));
    setToast('Signal dismissed from feed.');
  }

  function toggleExpandedPipeline(id: string) {
    setExpandedPipelineIds(curr => curr.includes(id) ? curr.filter(x => x !== id) : [...curr, id]);
  }

  function toggleExpandedLesson(id: string) {
    setExpandedLessonIds(curr => curr.includes(id) ? curr.filter(x => x !== id) : [...curr, id]);
  }

  function openEditor() {
    const company = asRow(companyDetail?.startup || selectedCompany);
    setEditor(makeEmptyEditor(company));
    setEditorOpen(true);
  }

  function updateEditor<K extends keyof ManualEditor>(key: K, value: ManualEditor[K]) {
    setEditor(current => current ? { ...current, [key]: value } : current);
  }

  function updateScoreLine(index: number, key: 'score' | 'evidence' | 'sourceUrl', value: string) {
    setEditor(current => current ? {
      ...current,
      scores: current.scores.map((line, i) => i === index ? { ...line, [key]: value } : line),
    } : current);
  }

  async function publishManualReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !selectedCompany?.id) return;
    if (!editor.recommendation) {
      setError('Choose Meet, Watch or Pass before publishing.');
      return;
    }
    if (!session) {
      setEditorOpen(false);
      setSigninOpen(true);
      setSigninMessage('Sign in with an authorised email to publish an analyst report.');
      return;
    }
    if (!editor.sourcesReviewed) {
      setError('Confirm that you have reviewed the cited sources.');
      return;
    }
    setPublishingReport(true);
    setError('');
    const reviewedAt = new Date().toISOString();
    const missingEvidencePoints = editor.scores
      .filter(line => !line.evidence.trim() || !line.sourceUrl.trim())
      .reduce((sum, line) => sum + line.weight, 0);
    const enteredScores = editor.scores.map(line => ({
      key: line.key,
      label: line.label,
      weight: line.weight,
      score: line.score === '' ? null : Number(line.score),
      evidence_note: line.evidence.trim() || null,
      source_url: line.sourceUrl.trim() || null,
      source_date: reviewedAt,
    }));
    const validScores = enteredScores.filter(line => line.score !== null && Number.isFinite(line.score));
    const totalScore = validScores.length === editor.scores.length
      ? Number(validScores.reduce((sum, line) => sum + (line.score || 0), 0).toFixed(1))
      : null;

    try {
      await apiFetch('/api/manual-analyst-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startup_id: String(selectedCompany.id),
          one_liner: editor.oneLiner.trim(),
          recommendation: editor.recommendation,
          decision_reason: editor.decisionReason.trim(),
          why_now: editor.whyNow.trim(),
          biggest_risk: editor.biggestRisk.trim(),
          product: editor.product.trim(),
          traction: editor.traction.trim(),
          founders: editor.founders.trim(),
          founder_questions: editor.founderQuestions.split('\n').map(q => q.trim()).filter(Boolean),
          my_view: editor.myView.trim(),
          what_different: editor.whatDifferent.trim(),
          confidence: editor.confidence,
          scores: enteredScores,
          total_score: totalScore,
          missing_evidence_points: missingEvidencePoints,
          sources_reviewed: editor.sourcesReviewed,
          reviewed_at: reviewedAt,
        }),
      });
      setToast('Reviewed report published.');
      setEditorOpen(false);
      await loadWorkspace(false);
      await openCompany(selectedCompany);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to publish the analyst report.');
    } finally {
      setPublishingReport(false);
    }
  }

  async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !signinEmail.trim()) return;
    setSigninSending(true);
    setSigninMessage('');
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: signinEmail.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setSigninSending(false);
    setSigninMessage(signInError ? signInError.message : 'Check your email for a secure sign-in link.');
  }

  const navItems: { id: View; label: string; icon: typeof Activity }[] = [
    { id: 'week', label: 'This week', icon: Activity },
    { id: 'radar', label: 'Companies', icon: Target },
    { id: 'shortlist', label: 'Pipeline', icon: Bookmark },
    { id: 'discover', label: 'Signals', icon: Sparkles },
    { id: 'graveyard', label: 'Lessons', icon: ArrowDownRight },
  ];

  const selectedCompanyId = String(selectedCompany?.id || '');
  const activeDecision = effectiveDecisions.get(selectedCompanyId);
  const companyRecord = asRow(companyDetail?.startup || selectedCompany);
  const companyFounders = listOf(companyDetail?.founders);
  const companyEvidence = listOf(companyDetail?.evidence);
  const companyTractionMetrics = listOf(companyDetail?.traction_metrics);
  const reportContent = asRow(companyReport?.report);
  const drawerThesis = deriveThesisBullets(companyRecord, reportContent);
  const drawerQuestions = deriveFounderQuestions(companyRecord, reportContent);
  const drawerWarning = selectedCompany ? findGraveyardWarning(companyRecord, graveyard) : null;
  const companyConfidence = confidenceInfo(companyRecord.research_confidence);
  const companyReportedCount = companyEvidence.filter(item => item.company_reported === true).length;
  const confirmedOrThirdPartyCount = companyEvidence.length - companyReportedCount;
  const drawerReconciliationNote = COMPANY_SIGNAL_OVERRIDES[String(companyRecord.name || '')]?.reconciliationNote;

  const meetItems = effectiveDecisionsList.filter(d => d.decision === 'recommended_for_diligence');
  const watchItems = effectiveDecisionsList.filter(d => d.decision === 'watchlist');
  const passItems = effectiveDecisionsList.filter(d => d.decision === 'passed');

  const filteredLessons = useMemo(() => {
    if (lessonFilter === 'All') return graveyard;
    return graveyard.filter(item => classifyFailurePattern(item) === lessonFilter);
  }, [graveyard, lessonFilter]);

  return <div className="sil-app">
    <header className="sil-app-header">
      <div className="sil-brand">
        <div className="sil-brand-mark" aria-hidden="true"><Activity size={18}/></div>
        <div>
          <b>Startup Intelligence Lab</b>
          <span>Independent project by Anoop · Built for a Lightspeed review</span>
        </div>
      </div>

      <nav className="sil-navigation" aria-label="Main navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          const badge = item.id === 'discover' && signalGroups.length > 0 ? signalGroups.length : 0;
          return <button
            type="button"
            key={item.id}
            className={view === item.id ? 'active' : ''}
            aria-current={view === item.id ? 'page' : undefined}
            onClick={() => switchTab(item.id)}
          >
            <Icon size={16}/>
            <span>{item.label}</span>
            {badge > 0 ? <small>{badge}</small> : null}
          </button>;
        })}
      </nav>

      <div className="sil-header-right">
        <span className="sil-demo-badge" title="Public interactive demo; edits and triggers save in your browser.">
          <span className="sil-demo-dot"/>
          {session ? 'Analyst Mode' : 'Portfolio Demo'}
        </span>
        <button
          type="button"
          className="sil-icon-button"
          title="Refresh workspace data"
          aria-label="Refresh workspace data"
          onClick={() => loadWorkspace(false)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? 'sil-spin' : ''}/>
        </button>
      </div>
    </header>

    <main className="sil-page">
      {error && <div className="sil-alert" role="alert">
        <CircleAlert size={17}/>
        <span>{error}</span>
        <button type="button" onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button>
      </div>}

      {/* SCREEN 1: THIS WEEK — THE ANSWER FIRST */}
      {view === 'week' && <>
        <section className="sil-week-head">
          <div>
            <span className="sil-kicker">THIS WEEK’S PARTNER ANSWER</span>
            <h1>Three founders I would meet this week</h1>
            <p>Independent underwriting across {vettedAiCompanies.length} vetted multi-source profiles (out of {companies.length || 216} tracked). Click any card for sources, diligence questions, and change triggers.</p>
          </div>
          <button type="button" className="sil-button sil-button-secondary" onClick={() => switchTab('radar')}>
            Browse all {vettedAiCompanies.length} companies <ArrowRight size={15}/>
          </button>
        </section>

        {loading && <div className="sil-empty">Loading this week’s founder picks…</div>}

        {!loading && weeklyMeetCards.length > 0 && <section className="sil-meet-grid" aria-label="Three founders to meet this week">
          {weeklyMeetCards.map(({ company, pick }) => {
            const conf = confidenceInfo(company.research_confidence);
            return (
              <article className="sil-meet-card" key={String(company.id)}>
                <div className="sil-meet-card-top">
                  <span className="sil-thesis-pill">{pick.thesisTag}</span>
                  <span className={'sil-conf-pill ' + conf.tone}>{conf.label} conf</span>
                </div>
                <div className="sil-meet-card-title">
                  <h2>{cleanText(company.name)}</h2>
                  <span>{formatStageFunding(company)} · {formatHqPill(company.headquarters)}</span>
                </div>
                <p className="sil-meet-summary">{cleanText(company.description)}</p>
                <div className="sil-meet-detail">
                  <div>
                    <b>Why now</b>
                    <p>{pick.whyNow}</p>
                  </div>
                  <div>
                    <b>Biggest risk</b>
                    <p className="risk-text">{pick.risk}</p>
                  </div>
                </div>
                <div className="sil-meet-footer">
                  <span className="sil-decision-pill meet">Meet</span>
                  <button type="button" className="sil-button sil-button-primary" onClick={() => openCompany(company)}>
                    Open brief <ArrowRight size={15}/>
                  </button>
                </div>
              </article>
            );
          })}
        </section>}

        {!loading && portfolioWatchCards.length > 0 && <section className="sil-portfolio-watch" aria-label="Portfolio watch">
          <div className="sil-portfolio-watch-head">
            <b>Portfolio watch (existing Lightspeed investments)</b>
            <span>Tracked separately as category benchmarks, excluded from new Meet picks.</span>
          </div>
          <div className="sil-portfolio-watch-list">
            {portfolioWatchCards.map(company => {
              const info = PORTFOLIO_WATCH_NOTES[cleanText(company.name)] || { badge: formatStageFunding(company), note: cleanText(company.description) };
              return (
                <button type="button" className="sil-portfolio-watch-item" key={String(company.id)} onClick={() => openCompany(company)}>
                  <div>
                    <strong>{cleanText(company.name)}</strong>
                    <span className="sil-portfolio-badge">{info.badge}</span>
                  </div>
                  <p>{info.note}</p>
                </button>
              );
            })}
          </div>
        </section>}

        <section className="sil-section-block" aria-label="What changed for tracked companies">
          <div className="sil-section-head">
            <div>
              <span className="sil-kicker">RECENT DEVELOPMENTS</span>
              <h2>What changed across tracked startups</h2>
            </div>
            <button type="button" className="sil-text-link" onClick={() => switchTab('discover')}>
              Open all {signalGroups.length} signals <ArrowRight size={14}/>
            </button>
          </div>
          {trackedChanges.length === 0 && !loading && (
            <div className="sil-empty">No recent company-specific changes to display.</div>
          )}
          {trackedChanges.length > 0 && <div className="sil-change-list">
            {trackedChanges.map(group => {
              const uniqueSources = Array.from(new Set(group.articles.map(a => a.sourceName).filter(Boolean)));
              const summary = specificSignalSummary(group);
              return (
                <article className="sil-change-row" key={group.key}>
                  <div className="sil-change-date">{group.date}</div>
                  <div className="sil-change-body">
                    <div className="sil-change-tags">
                      <span className="sil-tag">{group.eventType}</span>
                      {group.company && <span className="sil-tag company">{cleanText(group.company.name)}</span>}
                      {uniqueSources.map(src => <span className="sil-source-text" key={src}>{src}</span>)}
                    </div>
                    <h3>{group.headline}</h3>
                    {summary && <p>{summary}</p>}
                  </div>
                  <div className="sil-change-action">
                    {group.company ? (
                      <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => openCompany(group.company!)}>
                        Open brief <ArrowRight size={14}/>
                      </button>
                    ) : (
                      <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => { setSelectedTriageKey(group.key); switchTab('discover'); }}>
                        View signal <ArrowRight size={14}/>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>}
        </section>
      </>}

      {/* SCREEN 2: COMPANIES — CLEAN 5-COLUMN VETTED LIST */}
      {view === 'radar' && <>
        <div className="sil-page-heading">
          <div>
            <h1>Companies</h1>
            <p>{vettedAiCompanies.length} vetted startups (multi-source profiles with thesis, risks &amp; evidence links) out of {companies.length || 216} tracked in database.</p>
          </div>
        </div>

        <section className="sil-filter-bar" aria-label="Company filters">
          <div className="sil-search-field">
            <Search size={16}/>
            <input
              aria-label="Search companies"
              placeholder="Search company, description, or vertical…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15}/></button>}
          </div>

          <select aria-label="Stage" className="sil-select" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
            <option value="">Stage: All</option>
            <option value="Pre">Pre-seed</option>
            <option value="Seed">Seed</option>
            <option value="Series A">Series A</option>
            <option value="Series B">Series B</option>
          </select>

          <select aria-label="Vertical" className="sil-select" value={aiCategoryFilter} onChange={e => setAiCategoryFilter(e.target.value)}>
            <option value="">Vertical: All</option>
            {aiCategoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>

          <select aria-label="Decision" className="sil-select" value={nextStepFilter} onChange={e => setNextStepFilter(e.target.value)}>
            <option value="">Decision: All</option>
            <option value="Meet">Meet</option>
            <option value="Watch">Watch</option>
            <option value="Pass">Pass</option>
            <option value="New">Unreviewed</option>
          </select>

          <select aria-label="Sort by" className="sil-select" value={sortMode} onChange={e => setSortMode(e.target.value)}>
            <option value="signal">Sort: Conviction</option>
            <option value="recent">Sort: Latest signal</option>
            <option value="name">Sort: A–Z</option>
          </select>

          {hasActiveCompanyFilters && (
            <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={clearCompanyFilters}>
              Clear filters
            </button>
          )}
        </section>

        <div className="sil-table-meta">
          <span>Showing <b>{filteredCompanies.length}</b> of <b>{vettedAiCompanies.length}</b> vetted startups</span>
          <span>Click any row to open the full brief (key risks, diligence questions, sources &amp; change triggers).</span>
        </div>

        {loading && <div className="sil-empty">Loading vetted companies…</div>}

        {!loading && filteredCompanies.length === 0 && (
          <div className="sil-empty-card">
            <div>
              <b>No vetted startups match those filters</b>
              <p>Clear active search or filters to view all {vettedAiCompanies.length} vetted profiles.</p>
            </div>
            <button type="button" className="sil-button sil-button-primary" onClick={clearCompanyFilters}>Clear filters</button>
          </div>
        )}

        {!loading && filteredCompanies.length > 0 && <div className="sil-table-wrap">
          <div className="sil-mobile-company-list">
            {filteredCompanies.map(company => {
              const id = String(company.id || '');
              const decision = humanDecision(effectiveDecisions.get(id)?.decision);
              const conf = confidenceInfo(company.research_confidence);
              const sig = latestSignalFor(company);
              return (
                <button type="button" className="sil-mobile-company-card" key={'m-' + id} onClick={() => openCompany(company)}>
                  <div className="sil-mobile-card-top">
                    <b>{cleanText(company.name)}</b>
                    <span className={'sil-decision-pill ' + decision.toLowerCase()}>{decision}</span>
                  </div>
                  <p>{radarProductLine(company)}</p>
                  <div className="sil-mobile-card-meta">
                    <span>{formatStageFunding(company)}</span>
                    <span>·</span>
                    <span>{conf.label} conf</span>
                  </div>
                  <small>Why now: {deriveWhyNow(company, sig)}</small>
                </button>
              );
            })}
          </div>

          <table className="sil-companies-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Stage &amp; Funding</th>
                <th>Why now</th>
                <th>Decision</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.map(company => {
                const id = String(company.id || '');
                const decision = humanDecision(effectiveDecisions.get(id)?.decision);
                const conf = confidenceInfo(company.research_confidence);
                const sig = latestSignalFor(company);
                const isPortfolio = isLightspeedPortfolioCompany(company);
                return (
                  <tr key={id} onClick={() => openCompany(company)} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') openCompany(company); }}>
                    <td>
                      <div className="sil-company-cell">
                        <div className="sil-company-name-row">
                          <b>{cleanText(company.name)}</b>
                          {isPortfolio && <span className="sil-portfolio-badge">Portfolio watch</span>}
                        </div>
                        <p>{radarProductLine(company)}</p>
                      </div>
                    </td>
                    <td><span className="sil-stage-text">{formatStageFunding(company)}</span></td>
                    <td><p className="sil-two-line-cell">{deriveWhyNow(company, sig)}</p></td>
                    <td onClick={e => e.stopPropagation()}>
                      <select
                        aria-label={`Decision for ${cleanText(company.name)}`}
                        className={'sil-inline-decision ' + decision.toLowerCase()}
                        value={decision}
                        disabled={savingDecision}
                        onChange={e => saveDecision(id, decisionCodeFromLabel(e.target.value), '')}
                      >
                        <option value="New">New</option>
                        <option value="Meet">Meet</option>
                        <option value="Watch">Watch</option>
                        <option value="Pass">Pass</option>
                      </select>
                    </td>
                    <td><span className={'sil-conf-pill ' + conf.tone}>{conf.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>}
      </>}

      {/* SCREEN 3: PIPELINE — DECISIONS, CHANGE TRIGGERS, DECISION LOG & MEMO PREVIEW */}
      {view === 'shortlist' && <>
        <div className="sil-page-heading">
          <div>
            <h1>Pipeline</h1>
            <p>Active Meet, Watch and Pass conviction, falsifiable change triggers, and weekly partner memo.</p>
          </div>
          <button type="button" className="sil-button sil-button-primary" onClick={() => setMemoPreviewOpen(o => !o)}>
            <FileText size={15}/> {memoPreviewOpen ? 'Hide memo preview' : 'Copy partner memo'}
          </button>
        </div>

        {memoPreviewOpen && <section className="sil-memo-preview" aria-label="Partner memo preview">
          <div className="sil-memo-preview-head">
            <div>
              <b>Partner Memo Preview</b>
              <span>Review exact text before copying to Slack, Notion, or email.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="sil-button sil-button-primary sil-button-small" onClick={() => copyText(buildWeeklyMemoText(), 'Partner memo copied to clipboard.')}>
                <Copy size={14}/> Copy memo
              </button>
              <button type="button" className="sil-icon-button" onClick={() => setMemoPreviewOpen(false)} aria-label="Close memo preview"><X size={16}/></button>
            </div>
          </div>
          <pre>{buildWeeklyMemoText()}</pre>
        </section>}

        <div className="sil-shortlist-columns">
          {[
            { key: 'recommended_for_diligence', label: 'Meet', description: 'Priority partner & founder calls.' },
            { key: 'watchlist', label: 'Watch', description: 'Held pending specific milestone triggers.' },
            { key: 'passed', label: 'Pass', description: 'Mandate or risk-filtered; revisit triggers logged.' },
          ].map(column => {
            const items = effectiveDecisionsList.filter(item => item.decision === column.key);
            return (
              <section className={'sil-shortlist-column ' + column.label.toLowerCase()} key={column.key}>
                <div className="sil-shortlist-column-head">
                  <div><h2>{column.label}</h2><p>{column.description}</p></div>
                  <b>{items.length}</b>
                </div>
                {items.length === 0 && <div className="sil-empty">No companies in {column.label}.</div>}
                {items.map(item => {
                  const id = String(item.startup_id || '');
                  const company = companies.find(c => String(c.id) === id) || ('startups' in item ? asRow(item.startups) : {});
                  const name = cleanText(company.name);
                  const seed = CURATED_STARTER_DECISIONS.find(s => s.id === id);
                  const openQuestion = seed?.question || deriveFounderQuestions(company, {})[0];
                  const nextStep = seed?.nextStep || cleanText(company.next_milestone, 'Define the next evidence milestone.');
                  const trigger = changeTriggers[id] || defaultChangeTrigger(company);
                  const isExpanded = expandedPipelineIds.includes(id);

                  return (
                    <article className="sil-shortlist-card" key={id}>
                      <div className="sil-shortlist-card-meta">
                        <span className="sil-stage-badge">{formatStageFunding(company)}</span>
                        <span className="sil-hq-pill">{formatHqPill(company.headquarters)}</span>
                      </div>
                      <h3>{name}</h3>
                      <div className="sil-shortlist-block">
                        <b>Reason</b>
                        <p>{cleanText(item.rationale || seed?.rationale || company.why_interesting, 'Rationale requires review.')}</p>
                      </div>
                      <div className="sil-shortlist-block">
                        <b>Next step</b>
                        <p>{nextStep}</p>
                      </div>

                      <button type="button" className="sil-expand-toggle" onClick={() => toggleExpandedPipeline(id)}>
                        {isExpanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                        {isExpanded ? 'Hide question & trigger' : 'Question & change trigger'}
                      </button>

                      {isExpanded && <div className="sil-pipeline-extra">
                        <div>
                          <b>#1 Diligence question</b>
                          <p>{openQuestion}</p>
                        </div>
                        <div>
                          <b>What would change my mind</b>
                          <p>{trigger}</p>
                        </div>
                      </div>}

                      <div className="sil-shortlist-card-actions">
                        <button type="button" className="sil-text-link" onClick={() => openCompany(company)}>
                          Open brief <ArrowRight size={14}/>
                        </button>
                        <div className="sil-card-move-inline">
                          {column.key !== 'recommended_for_diligence' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(id, 'recommended_for_diligence', String(item.rationale || seed?.rationale || ''))}>Meet</button>}
                          {column.key !== 'watchlist' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(id, 'watchlist', String(item.rationale || seed?.rationale || ''))}>Watch</button>}
                          {column.key !== 'passed' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(id, 'passed', String(item.rationale || seed?.rationale || ''))}>Pass</button>}
                          <button type="button" className="remove" disabled={savingDecision} onClick={() => saveDecision(id, 'removed')}>Remove</button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>

        <section className="sil-decision-log" aria-label="Decision log">
          <div className="sil-section-head">
            <div>
              <span className="sil-kicker">CONVICTION AUDIT TRAIL</span>
              <h2>Decision log</h2>
            </div>
            <span>Records how views evolve as new evidence arrives.</span>
          </div>
          <div className="sil-log-list">
            {decisionLog.slice(0, 8).map(entry => (
              <div className="sil-log-row" key={entry.id}>
                <span className="sil-log-date">{entry.date}</span>
                <span className="sil-log-move">
                  <b>{entry.companyName}</b> · {entry.fromDecision} → <strong>{entry.toDecision}</strong>
                </span>
                <p>{entry.note}</p>
              </div>
            ))}
          </div>
        </section>
      </>}

      {/* SCREEN 4: SIGNALS — CLEAN COMPANY-MATCHED DEVELOPMENTS */}
      {view === 'discover' && <>
        <div className="sil-page-heading">
          <div>
            <h1>Signals</h1>
            <p>Company-matched developments separated cleanly from newsletter roundups and macro pieces.</p>
          </div>
        </div>

        <div className="sil-tabs" role="tablist" aria-label="Signals sections">
          <button type="button" role="tab" aria-selected={signalsTab === 'company'} className={signalsTab === 'company' ? 'active' : ''} onClick={() => setSignalsTab('company')}>
            Company signals <span>{signalGroups.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={signalsTab === 'reading'} className={signalsTab === 'reading' ? 'active' : ''} onClick={() => setSignalsTab('reading')}>
            Roundups &amp; reading <span>{marketReading.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={signalsTab === 'trends'} className={signalsTab === 'trends' ? 'active' : ''} onClick={() => setSignalsTab('trends')}>
            Macro trends <span>{trends.length}</span>
          </button>
        </div>

        {signalsTab === 'company' && <>
          {signalGroups.length === 0 && <div className="sil-empty-card">
            <div>
              <b>Signal feed is clear</b>
              <p>Browse tracked companies or check roundups and macro trends.</p>
            </div>
            <button type="button" className="sil-button sil-button-secondary" onClick={() => switchTab('radar')}>Open Companies</button>
          </div>}

          {signalGroups.length > 0 && <div className="sil-triage-split">
            <div className="sil-triage-list" role="listbox" aria-label="Company signals list">
              {signalGroups.map(group => {
                const isActive = activeSignalItem?.key === group.key;
                const uniqueSources = Array.from(new Set(group.articles.map(a => a.sourceName).filter(Boolean)));
                return (
                  <button
                    type="button"
                    key={group.key}
                    className={'sil-triage-item ' + (isActive ? 'active' : '')}
                    onClick={() => setSelectedTriageKey(group.key)}
                  >
                    <div className="sil-triage-item-top">
                      <span>{group.date} · {uniqueSources.join(', ')}</span>
                      <span className="sil-tag">{group.eventType}</span>
                    </div>
                    <h3>{group.company ? cleanText(group.company.name) : concisePhrase(group.headline, 7)}</h3>
                    <p>{group.headline}</p>
                  </button>
                );
              })}
            </div>

            {activeSignalItem && <aside className="sil-triage-detail">
              <div className="sil-discover-meta">
                <span className="sil-tag">{activeSignalItem.eventType}</span>
                {activeSignalItem.company && <span className="sil-tag company">Matched: {cleanText(activeSignalItem.company.name)}</span>}
                <span>{activeSignalItem.date}</span>
              </div>
              <h2>{activeSignalItem.headline}</h2>

              {specificSignalSummary(activeSignalItem) && (
                <div className="sil-signal-context">
                  <b>What happened &amp; context</b>
                  <p>{specificSignalSummary(activeSignalItem)}</p>
                </div>
              )}

              <div className="sil-discover-meta">
                {Array.from(new Map(activeSignalItem.articles.map(a => [a.sourceName + '|' + a.url, a])).values()).map(article => (
                  <a key={article.id} href={article.url} target="_blank" rel="noreferrer" className="sil-source-chip">
                    {article.sourceName} ({article.publishedAt}) <ArrowUpRight size={12}/>
                  </a>
                ))}
              </div>

              <div className="sil-triage-actions">
                {activeSignalItem.company ? (
                  <button type="button" className="sil-button sil-button-primary" onClick={() => openCompany(activeSignalItem.company!)}>
                    Open company <ArrowRight size={15}/>
                  </button>
                ) : activeSignalItem.primary.url ? (
                  <a href={activeSignalItem.primary.url} target="_blank" rel="noreferrer" className="sil-button sil-button-primary">
                    Read source <ExternalLink size={15}/>
                  </a>
                ) : null}
                <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={() => dismissSignalGroup(activeSignalItem)}>
                  Dismiss
                </button>
              </div>
            </aside>}
          </div>}
        </>}

        {signalsTab === 'reading' && <div className="sil-reading-grid">
          {marketReading.map(item => (
            <article className="sil-reading-card" key={String(item.id)}>
              <div className="sil-discover-meta">
                <span>{cleanText(item.source_name)}</span>
                <span>{formatDate(item.published_at || item.discovered_at)}</span>
              </div>
              <h3>{cleanText(item.article_title)}</h3>
              <p>{cleanText(item.article_snippet, 'Ecosystem commentary and multi-company roundup.')}</p>
              {typeof item.article_url === 'string' && item.article_url.startsWith('http') && (
                <a href={item.article_url} target="_blank" rel="noreferrer" className="sil-source-link">
                  Read piece <ArrowUpRight size={14}/>
                </a>
              )}
            </article>
          ))}
        </div>}

        {signalsTab === 'trends' && <div className="sil-trend-list">
          {trends.map(trend => (
            <article className="sil-trend-row" key={String(trend.id)}>
              <div className="sil-trend-icon"><TrendingUp size={18}/></div>
              <div>
                <div className="sil-discover-meta">
                  <span>{cleanText(trend.sector)}</span>
                  <span>{formatDate(trend.observed_at || trend.created_at)}</span>
                </div>
                <h3>{cleanText(trend.title)}</h3>
                <p>{cleanText(trend.trend_summary)}</p>
                <b>Why it matters</b>
                <p>{cleanText(trend.market_implication)}</p>
                {typeof trend.source_url === 'string' && trend.source_url.startsWith('http') && (
                  <a href={trend.source_url} target="_blank" rel="noreferrer" className="sil-source-link">
                    Open source <ArrowUpRight size={14}/>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>}
      </>}

      {/* SCREEN 5: LESSONS — COLLAPSED SCREENING RULES + FAILURE PATTERN FILTERS */}
      {view === 'graveyard' && <>
        <div className="sil-page-heading">
          <div>
            <h1>Lessons</h1>
            <p>Indian startup shutdowns and down-rounds translated into explicit screening rules for live diligence.</p>
          </div>
          <span className="sil-section-count">{filteredLessons.length} of {graveyard.length} cases</span>
        </div>

        <div className="sil-ic-pills" role="group" aria-label="Filter by failure pattern" style={{ marginBottom: '16px' }}>
          {(['All', 'Unit Economics & Burn', 'Retention & Habit', 'Regulatory & Compliance', 'Thin AI / Commoditisation'] as FailurePattern[]).map(pattern => (
            <button
              type="button"
              key={pattern}
              className={lessonFilter === pattern ? 'active' : ''}
              onClick={() => setLessonFilter(pattern)}
            >
              {pattern}
            </button>
          ))}
        </div>

        <div className="sil-lesson-rows">
          {filteredLessons.map(item => {
            const id = String(item.id || item.company_name);
            const isExpanded = expandedLessonIds.includes(id);
            const pattern = classifyFailurePattern(item);
            const links = splitGraveyardUrls(item.evidence_urls);
            const similar = vettedAiCompanies.filter(c => c.sector && c.sector === item.sector).slice(0, 3);
            return (
              <article className="sil-lesson-row" key={id}>
                <div className="sil-lesson-main">
                  <div className="sil-lesson-rule-first">
                    <div className="sil-lesson-topline">
                      <b>{cleanText(item.company_name)}</b>
                      <span>{cleanText(item.founded_year)}–{cleanText(item.shutdown_or_pivot_year)}</span>
                      <span>{cleanText(item.total_funding, 'Undisclosed')} · {cleanText(item.last_known_stage, 'Undisclosed')}</span>
                      <span className="sil-tag">{pattern}</span>
                      <span className="sil-decision-pill pass">{cleanText(item.outcome || item.closure_status)}</span>
                    </div>
                    <p className="sil-lesson-screening-rule">
                      <ShieldCheck size={15}/> <strong>Screening rule:</strong> {cleanText(item.screening_rule || item.lessons_for_founders_and_investors)}
                    </p>
                  </div>
                  <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => toggleExpandedLesson(id)}>
                    {isExpanded ? 'Hide case' : 'Expand case'} {isExpanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                  </button>
                </div>

                {isExpanded && <div className="sil-lesson-expanded">
                  <div className="sil-lesson-meta-grid">
                    <div><b>Original product</b><p>{cleanText(item.original_product)}</p></div>
                    <div><b>Peak investors</b><p>{cleanText(item.peak_investors, 'Undisclosed')}</p></div>
                  </div>
                  <div>
                    <b>What happened</b>
                    <p>{cleanText(item.reason || item.documented_failure_factors)}</p>
                  </div>
                  {links.length > 0 && <div className="sil-graveyard-sources">
                    <b>Sources</b>
                    {links.slice(0, 4).map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noreferrer">Source {idx + 1} <ArrowUpRight size={12}/></a>
                    ))}
                  </div>}
                  {similar.length > 0 && <div className="sil-similar-links">
                    <b>Compare in Companies</b>
                    {similar.map(company => (
                      <button type="button" key={String(company.id)} onClick={() => openCompany(company)}>
                        {cleanText(company.name)} <ArrowUpRight size={12}/>
                      </button>
                    ))}
                  </div>}
                </div>}
              </article>
            );
          })}
        </div>
      </>}
    </main>

    {/* SIGNATURE SIDE-PANEL COMPANY BRIEF (SHAREABLE ?company=<id>) */}
    {selectedCompany && <div className="sil-overlay" onClick={closeCompany}>
      <aside className="sil-company-drawer" role="dialog" aria-modal="true" aria-label="Company brief" onClick={e => e.stopPropagation()}>
        <div className="sil-drawer-header">
          <div>
            <div className="sil-discover-meta">
              <span className="sil-stage-badge">{formatStageFunding(companyRecord)}</span>
              <span className="sil-hq-pill">{formatHqPill(companyRecord.headquarters)}</span>
              <span>{deriveAICategory(companyRecord)}</span>
              {isLightspeedPortfolioCompany(companyRecord) && <span className="sil-portfolio-badge">Portfolio watch</span>}
            </div>
            <h2>{cleanText(companyRecord.name)}</h2>
            <p>{cleanText(companyRecord.description)}</p>
          </div>
          <button type="button" className="sil-icon-button" onClick={closeCompany} aria-label="Close company brief"><X size={18}/></button>
        </div>

        {/* Sticky Brief Action Bar */}
        <div className="sil-drawer-sticky-bar">
          <div className="sil-drawer-decisions">
            <button
              type="button"
              className={'sil-button sil-button-small ' + (humanDecision(activeDecision?.decision) === 'Meet' ? 'sil-button-primary' : 'sil-button-secondary')}
              onClick={() => saveDecision(selectedCompanyId, 'recommended_for_diligence', decisionRationale || String(reportContent.decision_reason || ''))}
              disabled={savingDecision}
            >
              <CheckCircle2 size={14}/> Meet
            </button>
            <button
              type="button"
              className={'sil-button sil-button-small ' + (humanDecision(activeDecision?.decision) === 'Watch' ? 'sil-button-primary' : 'sil-button-secondary')}
              onClick={() => saveDecision(selectedCompanyId, 'watchlist', decisionRationale || String(reportContent.decision_reason || ''))}
              disabled={savingDecision}
            >
              Watch
            </button>
            <button
              type="button"
              className={'sil-button sil-button-small ' + (humanDecision(activeDecision?.decision) === 'Pass' ? 'sil-button-primary' : 'sil-button-quiet')}
              onClick={() => saveDecision(selectedCompanyId, 'passed', decisionRationale || String(reportContent.decision_reason || ''))}
              disabled={savingDecision}
            >
              Pass
            </button>
          </div>
          <div className="sil-drawer-tools">
            <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => copyPartnerBrief(companyRecord, reportContent, drawerWarning)}>
              <Copy size={14}/> Copy memo
            </button>
            <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => setOutreachOpen(o => !o)}>
              <Mail size={14}/> {outreachOpen ? 'Hide outreach' : 'Draft outreach'}
            </button>
            <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={() => copyText(window.location.href, 'Shareable brief link copied.')}>
              <Link2 size={14}/> Copy link
            </button>
          </div>
        </div>

        {loadingCompany && <div className="sil-empty">Loading full brief &amp; source evidence…</div>}

        {!loadingCompany && <>
          {/* Top Decision & Two-Sentence Reason */}
          <section className="sil-brief-conviction">
            <div className="sil-brief-conviction-head">
              <span className={'sil-decision-pill ' + humanDecision(activeDecision?.decision).toLowerCase()}>
                Decision: {humanDecision(activeDecision?.decision)}
              </span>
              <span className={'sil-conf-pill ' + companyConfidence.tone}>{companyConfidence.label} research confidence</span>
              {typeof companyRecord.website === 'string' && companyRecord.website.startsWith('http') && (
                <a href={companyRecord.website} target="_blank" rel="noreferrer" className="sil-source-link">
                  Website <ExternalLink size={12}/>
                </a>
              )}
            </div>
            <p>
              {cleanText(
                activeDecision?.rationale || WEEKLY_MEET_PICKS.find(p => p.id === selectedCompanyId)?.reasonTwoSentence || companyRecord.why_interesting,
                `${cleanText(companyRecord.name)} is tracked under ${deriveAICategory(companyRecord)}; inspect primary evidence and diligence questions below before setting conviction.`,
              )}
            </p>
          </section>

          {outreachOpen && <section className="sil-outreach-box" aria-label="Founder outreach draft">
            <div className="sil-memo-preview-head">
              <div>
                <b>Founder outreach draft (send yourself)</b>
                <span>Tailored to {cleanText(companyRecord.name)}’s wedge and #1 diligence topic.</span>
              </div>
              <button type="button" className="sil-button sil-button-primary sil-button-small" onClick={() => copyText(buildOutreachDraft(companyRecord, drawerQuestions), 'Outreach draft copied to clipboard.')}>
                <Copy size={14}/> Copy email
              </button>
            </div>
            <pre>{buildOutreachDraft(companyRecord, drawerQuestions)}</pre>
          </section>}

          {drawerReconciliationNote && (
            <div className="sil-reconcile-note">
              <b>Source reconciliation (disputed / differing totals)</b>
              <p>{drawerReconciliationNote}</p>
            </div>
          )}

          <div className="sil-drawer-card">
            <h3>Product, Wedge &amp; Why Now</h3>
            <ul className="sil-thesis-bullets">
              <li><b>Product</b><span>{drawerThesis[0]}</span></li>
              <li><b>Why now</b><span>{deriveWhyNow(companyRecord, latestSignalFor(companyRecord))} — {drawerThesis[1]}</span></li>
              <li><b>Moat / GTM</b><span>{drawerThesis[2]}</span></li>
            </ul>
          </div>

          <section className="sil-company-intelligence">
            <div className="sil-company-facts-grid">
              <article><b>Target customer</b><p>{cleanText(companyRecord.target_customer, 'Not documented.')}</p></article>
              <article><b>Business model</b><p>{cleanText(companyRecord.business_model, 'Pricing not yet verified.')}</p></article>
              <article><b>Competitive landscape</b><p>{cleanText(companyRecord.competitors, 'Competitors not yet documented.')}</p></article>
              <article><b>Key risks</b><p>{cleanText(companyRecord.key_investment_risks || companyRecord.key_risks, deriveKeyRisk(companyRecord))}</p></article>
            </div>
          </section>

          <div className="sil-drawer-card">
            <h3>Three Founder Diligence Questions</h3>
            <ol className="sil-question-list">
              {drawerQuestions.map((qText, idx) => <li key={idx}>{qText}</li>)}
            </ol>
          </div>

          <div className="sil-trigger-card">
            <h3>What would change my mind</h3>
            <p>Set a falsifiable trigger so this decision updates cleanly when new metrics arrive.</p>
            <div className="sil-trigger-input-row">
              <input
                value={triggerDraft}
                onChange={e => setTriggerDraft(e.target.value)}
                aria-label="What would change my mind"
                placeholder="e.g. Move to Meet if D90 paid retention exceeds 45%"
              />
              <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => saveChangeTrigger(selectedCompanyId)}>
                Save trigger
              </button>
            </div>
          </div>

          {drawerWarning && <div className="sil-graveyard-warning">
            <div className="sil-graveyard-warning-head">
              <b>Similar failure check · {drawerWarning.companyName}</b>
              <button type="button" className="sil-text-link" onClick={() => { closeCompany(); switchTab('graveyard'); }}>
                Open Lessons <ArrowRight size={13}/>
              </button>
            </div>
            <p>{drawerWarning.rule}</p>
          </div>}

          <div className="sil-profile-grid">
            <section>
              <h3>Users, Traction &amp; Funding</h3>
              <p>{cleanText(reportContent.traction || companyRecord.traction_signals, 'No structured traction narrative documented.')}</p>
              <div className="sil-traction-status-line">
                <span><b>{confirmedOrThirdPartyCount}</b> independent / third-party claims</span>
                <span><b>{companyReportedCount}</b> company-reported claims</span>
              </div>
              {companyTractionMetrics.length > 0 && <div className="sil-traction-metric-list">
                {companyTractionMetrics.slice(0, 5).map((metric, idx) => {
                  const verified = String(metric.verification_status || '').toLowerCase() === 'verified';
                  const value = metric.metric_value !== null && metric.metric_value !== undefined
                    ? `${metric.metric_value}${metric.metric_unit ? ' ' + metric.metric_unit : ''}`
                    : 'Unnormalized';
                  return <article key={String(metric.id || idx)} className="sil-traction-metric">
                    <div>
                      <b>{cleanText(metric.metric_name, cleanText(metric.metric_category, 'Metric'))}</b>
                      <span className={verified ? 'sil-traction-verified' : 'sil-traction-candidate'}>
                        {verified ? 'Confirmed' : 'Reported'}
                      </span>
                    </div>
                    <p>{value}{metric.metric_period ? ' · ' + metric.metric_period : ''}</p>
                    {typeof metric.source_url === 'string' && /^https?:\/\//i.test(metric.source_url) && (
                      <a href={metric.source_url} target="_blank" rel="noreferrer">Source <ExternalLink size={11}/></a>
                    )}
                  </article>;
                })}
              </div>}
              <h3 className="sil-funding-subheading">Funding provenance</h3>
              {formatReportedRound(companyRecord) && <p><b>Disclosed round:</b> {formatReportedRound(companyRecord)}</p>}
              {!formatReportedRound(companyRecord) && Number(companyRecord.funding_total_reported_usd) > 0 && (
                <p><b>Reported total (Inc42):</b> {formatCompactUsd(companyRecord.funding_total_reported_usd)}</p>
              )}
              {typeof companyRecord.funding_investors_reported === 'string' && companyRecord.funding_investors_reported && (
                <p><b>Investors:</b> {companyRecord.funding_investors_reported}</p>
              )}
              {typeof companyRecord.funding_source_url === 'string' && /^https?:\/\//i.test(companyRecord.funding_source_url) && (
                <p><a href={companyRecord.funding_source_url} target="_blank" rel="noreferrer">Funding source {companyRecord.funding_source_date ? `(${formatDate(companyRecord.funding_source_date)})` : ''} <ExternalLink size={11}/></a></p>
              )}
            </section>

            <section>
              <h3>Founders</h3>
              {companyFounders.length > 0 ? companyFounders.map((founder, idx) => (
                <div className="sil-founder" key={String(founder.id || idx)}>
                  <b>{cleanText(founder.name)}</b>
                  <span>{cleanText(founder.role, 'Founder')}</span>
                  {typeof founder.profile_url === 'string' && /^https?:\/\//i.test(founder.profile_url) && (
                    <a href={founder.profile_url} target="_blank" rel="noreferrer"><Linkedin size={12}/> LinkedIn profile</a>
                  )}
                  {typeof founder.public_email === 'string' && founder.public_email.includes('@') && (
                    <a href={`mailto:${founder.public_email}`}>{founder.public_email}</a>
                  )}
                </div>
              )) : <p>{cleanText(reportContent.founders || companyRecord.founder_background, 'Founder profiles not yet verified.')}</p>}
            </section>
          </div>

          <div className="sil-drawer-card">
            <div className="sil-evidence-heading">
              <div>
                <h3>Sources with dates ({companyEvidence.length})</h3>
                <p>Claims separated by provenance so every number is verifiable.</p>
              </div>
            </div>
            {companyEvidence.length === 0 && <p style={{ margin: 0, color: 'var(--text-2)' }}>No claim-level links recorded yet.</p>}
            {companyEvidence.map((item, idx) => (
              <article className="sil-evidence-row" key={String(item.id || idx)}>
                <p>{cleanText(item.claim)}</p>
                <div>
                  <span>{item.company_reported ? 'Company-reported' : cleanText(item.source_type, 'Third-party')}</span>
                  <span>{cleanText(item.confidence, 'Reported')}</span>
                  <span>{formatDate(item.retrieved_at)}</span>
                </div>
                {typeof item.source_url === 'string' && /^https?:\/\//i.test(item.source_url) && (
                  <a href={item.source_url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={12}/></a>
                )}
              </article>
            ))}
          </div>

          <label className="sil-rationale-field">
            Partner note ({humanDecision(activeDecision?.decision)})
            <textarea
              value={decisionRationale}
              onChange={e => setDecisionRationale(e.target.value)}
              placeholder="Update rationale before clicking Meet, Watch, or Pass…"
            />
          </label>

          <section className="sil-analyst-editor-entry">
            <div>
              <b>Analyst Review</b>
              <p>Publish an evidence-backed report with verified score dimensions.</p>
            </div>
            <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => session ? openEditor() : setSigninOpen(true)}>
              <FileText size={14}/> {session ? 'Write report' : 'Analyst sign in'}
            </button>
          </section>

          {editorOpen && editor && <form className="sil-editor-panel" onSubmit={publishManualReport}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Publish Analyst Report</h3>
              <button type="button" className="sil-icon-button" onClick={() => setEditorOpen(false)}><X size={16}/></button>
            </div>
            <label>One-line summary<textarea rows={2} value={editor.oneLiner} onChange={e => updateEditor('oneLiner', e.target.value)}/></label>
            <div className="sil-editor-two-col">
              <label>Decision<select required value={editor.recommendation} onChange={e => updateEditor('recommendation', e.target.value as ManualEditor['recommendation'])}><option value="">Select</option><option>Meet</option><option>Watch</option><option>Pass</option></select></label>
              <label>Confidence<select value={editor.confidence} onChange={e => updateEditor('confidence', e.target.value as ManualEditor['confidence'])}><option>High</option><option>Medium</option><option>Low</option><option>Insufficient</option></select></label>
            </div>
            <label>Decision rationale<textarea required rows={2} value={editor.decisionReason} onChange={e => updateEditor('decisionReason', e.target.value)}/></label>
            <label>Why now<textarea rows={2} value={editor.whyNow} onChange={e => updateEditor('whyNow', e.target.value)}/></label>
            <label>Biggest risk<textarea rows={2} value={editor.biggestRisk} onChange={e => updateEditor('biggestRisk', e.target.value)}/></label>
            <label>Questions for founder<textarea rows={2} value={editor.founderQuestions} onChange={e => updateEditor('founderQuestions', e.target.value)} placeholder="One per line"/></label>
            {editor.scores.map((line, index) => (
              <div className="sil-editor-score-line" key={line.key}>
                <div><b>{line.label}</b><span>Weight {line.weight}</span></div>
                <label>Pts<input type="number" min="0" max={line.weight} step="0.5" value={line.score} onChange={e => updateScoreLine(index, 'score', e.target.value)}/></label>
                <label>Evidence<input value={line.evidence} onChange={e => updateScoreLine(index, 'evidence', e.target.value)}/></label>
                <label>Source URL<input type="url" value={line.sourceUrl} onChange={e => updateScoreLine(index, 'sourceUrl', e.target.value)}/></label>
              </div>
            ))}
            <label className="sil-review-confirm">
              <input type="checkbox" checked={editor.sourcesReviewed} onChange={e => updateEditor('sourcesReviewed', e.target.checked)}/>
              I have reviewed the cited sources.
            </label>
            <div className="sil-editor-footer">
              <button type="button" className="sil-button sil-button-secondary" onClick={() => setEditorOpen(false)}>Cancel</button>
              <button type="submit" className="sil-button sil-button-primary" disabled={publishingReport}>
                {publishingReport ? 'Publishing…' : 'Publish reviewed report'}
              </button>
            </div>
          </form>}
        </>}
      </aside>
    </div>}

    {signinOpen && <div className="sil-modal-overlay" onClick={() => setSigninOpen(false)}>
      <section className="sil-signin-modal" role="dialog" aria-modal="true" aria-label="Analyst sign in" onClick={e => e.stopPropagation()}>
        <button type="button" className="sil-icon-button sil-modal-close" onClick={() => setSigninOpen(false)} aria-label="Close"><X size={16}/></button>
        <h2>Analyst sign in</h2>
        <p>Sign in with your authorised workspace email to publish reviewed reports.</p>
        <form onSubmit={sendSignInLink}>
          <label>Email address<input required type="email" value={signinEmail} onChange={e => setSigninEmail(e.target.value)} placeholder="you@company.com"/></label>
          <button type="submit" className="sil-button sil-button-primary" disabled={signinSending}>
            {signinSending ? 'Sending link…' : 'Send sign-in link'} <ArrowRight size={14}/>
          </button>
        </form>
        {signinMessage && <div className="sil-signin-message">{signinMessage}</div>}
      </section>
    </div>}

    {toast && <div className="sil-toast" role="status"><Check size={15}/> {toast}</div>}
  </div>;
}
