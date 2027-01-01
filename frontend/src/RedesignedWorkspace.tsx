import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Check, CheckCircle2,
  CircleAlert, Copy, ExternalLink, FileText, Link2, Linkedin, Plus, RefreshCw, Search,
  Sparkles, Target, TrendingUp, X
} from 'lucide-react';
import { supabase, supabasePublishableKey } from './lib/supabase';
import './redesign.css';

type Row = Record<string, unknown>;
type View = 'week' | 'discover' | 'radar' | 'shortlist' | 'graveyard';
type DiscoverTab = 'signals' | 'reading' | 'trends';
type DecisionCode = 'recommended_for_diligence' | 'watchlist' | 'passed';
type DecisionLabel = 'Meet' | 'Watch' | 'Pass' | 'New';

type SpotlightPick = {
  id: string;
  name: string;
  thesisTag: string;
  fundingBadge: string;
  whyThesis: string;
  diligenceFocus: string;
};

const THESIS_SPOTLIGHT_PICKS: SpotlightPick[] = [
  {
    id: '0b45cb6a-7d29-45cc-91c8-bb782af7ccbe',
    name: 'Oolka',
    thesisTag: 'Thesis · Consumer Fintech AI',
    fundingBadge: 'Series B · $45M',
    whyThesis: 'Action-first personal finance agent Dhruva hit 15M+ users & 60M monthly messages—owning recurring consumer money decisions.',
    diligenceFocus: 'Diligence: D90 repeat agent usage & unbiased credit-partner economics.',
  },
  {
    id: '48492078-cbee-4b9a-aa90-8c91fccf75cb',
    name: 'Equal AI',
    thesisTag: 'Thesis · Consumer Daily Habit',
    fundingBadge: 'Series B · $30M',
    whyThesis: 'AI call-screening agent scaled to 1M+ MAU & 350K+ DAU via an everyday Indian consumer telephony wedge.',
    diligenceFocus: 'Diligence: iOS/Android OS restrictions & consumer vs. enterprise focus.',
  },
  {
    id: '407d998a-5973-4596-b0b1-48bcd2e11ef2',
    name: 'Arivihan',
    thesisTag: 'Thesis · Bharat Consumer AI',
    fundingBadge: 'Series A · $10M',
    whyThesis: 'Vernacular AI tutoring unlocked 80% Tier-4 & rural penetration at a fraction of legacy offline coaching CAC.',
    diligenceFocus: 'Diligence: Paid annual renewal rates & curriculum explanation accuracy.',
  },
  {
    id: 'e0ec9020-3301-4cb3-b46a-8f84a4ea05a0',
    name: 'SuperLiving',
    thesisTag: 'Thesis · Consumer Health AI',
    fundingBadge: 'Series A · $7M',
    whyThesis: '15 specialized AI wellness coaches built for Indian diets reached 24K+ paid subscribers & ~50 min daily engagement.',
    diligenceFocus: 'Diligence: Cohort durability past month 3 & non-seasonal health retention.',
  },
  {
    id: '28dee18d-dac2-4a33-b9ee-4ac67d1ba923',
    name: 'Bolna',
    thesisTag: 'Thesis · Applied Voice AI Infra',
    fundingBadge: 'Seed · Indic Voice',
    whyThesis: 'Self-serve multilingual voice-agent orchestration captures India-first enterprise telephony automation.',
    diligenceFocus: 'Diligence: Gross margin after LLM/telephony COGS & dialect accuracy.',
  },
  {
    id: '43fe1f71-daf2-4484-ac85-1b0d1e727b90',
    name: 'August AI',
    thesisTag: 'Thesis · Consumer Health Companion',
    fundingBadge: 'Early · $15M reported',
    whyThesis: 'Between-visit health intelligence shifting toward agentic appointment booking and care navigation.',
    diligenceFocus: 'Diligence: Clinical escalation guardrails & free-chat monetization.',
  },
];

const COMPANY_SIGNAL_OVERRIDES: Record<string, { whyNow: string; keyRisk: string }> = {
  Arivihan: {
    whyNow: '$10M Prosus Series A; 80% Tier-4 student reach',
    keyRisk: 'Curriculum accuracy & paid student renewal',
  },
  AtomCrest: {
    whyNow: '₹10 Cr Speciale pre-seed; inline material QC',
    keyRisk: 'OT line integration & manufacturing capex cycles',
  },
  'August AI': {
    whyNow: '$12M–$15M Accel/Claypond round; agentic care shift',
    keyRisk: 'Clinical safety liability & free-chat conversion',
  },
  Bolna: {
    whyNow: 'Self-serve Indic voice agents gaining deployment',
    keyRisk: 'Model/telephony COGS & noisy accent accuracy',
  },
  'CLARC AI': {
    whyNow: '₹3.25 Cr MGS pre-seed; plant-floor yield AI',
    keyRisk: 'Pilot-to-plant conversion & legacy OT sync',
  },
  'Companion Labs': {
    whyNow: '$2.5M Peak XV Surge seed; vernacular story pivot',
    keyRisk: 'Human story supply & parasocial safety limits',
  },
  Curium: {
    whyNow: 'Generative search visibility shift for brands',
    keyRisk: 'Unverified traction & third-party LLM dependency',
  },
  'Equal AI': {
    whyNow: '$30M Prosus Series B; 1M+ MAU call assistant',
    keyRisk: 'OS telephony limits & parent enterprise split',
  },
  Gushwork: {
    whyNow: '$2.1M seed round; AI-search lead gen',
    keyRisk: 'LLM citation volatility & SMB CAC payback',
  },
  Kello: {
    whyNow: 'Evidence-over-CV hiring search wedge at Seed',
    keyRisk: 'Candidate data consent & recruiter switching cost',
  },
  'kim.cc': {
    whyNow: 'Hybrid AI + human-operator support delivery model',
    keyRisk: 'Operator labor scaling & gross margin ceiling',
  },
  'Lymph Labs': {
    whyNow: '₹38 Cr upGrad backing; traceable clinical evidence',
    keyRisk: 'Medical hallucination liability & hospital cycles',
  },
  Matiks: {
    whyNow: '$10M General Catalyst Pre-A; social brain games',
    keyRisk: 'AI-light core loop & casual-game novelty fade',
  },
  NeoSapien: {
    whyNow: '$2M Merak seed; India-first ambient AI wearable',
    keyRisk: 'Always-on recording privacy & hardware margins',
  },
  Oolka: {
    whyNow: '$45M Bessemer Series B; 60M monthly agent msgs',
    keyRisk: 'Loan-partner conflict & repeat financial utility',
  },
  'Plutas.ai': {
    whyNow: '₹12.5 Cr Next Bharat seed; parametric climate risk',
    keyRisk: 'Weather basis risk & insurer regulatory approval',
  },
  ProLearn: {
    whyNow: '₹30 Cr BEENEXT pre-seed; 7M+ doubts solved',
    keyRisk: 'Exam hallucination risk & seasonal edtech CAC',
  },
  'RevRag AI': {
    whyNow: '$2.5M Accion seed; 45+ BFSI pilot links',
    keyRisk: 'BFSI compliance & financial advice errors',
  },
  'Shamrock AI': {
    whyNow: '$5M Endiya seed; enterprise agent governance',
    keyRisk: 'Long enterprise cycles & cloud suite bundling',
  },
  SpeakX: {
    whyNow: '$16M WestBridge round; $7M ARR / 200K+ paid',
    keyRisk: 'Post-novelty fluency churn & 2026 metric lag',
  },
  SuperLiving: {
    whyNow: '$7M Series A; 24K paid in 4 months',
    keyRisk: 'Wellness seasonality & unsupported health claims',
  },
  Supernova: {
    whyNow: '10M+ downloads; reported $15M ARR voice tutor',
    keyRisk: 'Spoken-accent latency & unclosed round status',
  },
  'Vaani AI Research': {
    whyNow: '$1M Bajaj Finserv bet; Indic speech models',
    keyRisk: 'Dialect coverage & global foundation-model gap',
  },
  WealthQ: {
    whyNow: '₹21.81–22 Cr Chiratae seed; operator-led wealth AI',
    keyRisk: 'SEBI advisory perimeter & trust-led CAC',
  },
};

type SavedView = {
  name: string;
  query: string;
  fit: string;
  stage: string;
  city: string;
  nextStep: string;
  aiCategory?: string;
};

type ScoreLine = {
  key: string;
  label: string;
  weight: number;
  score: string;
  evidence: string;
  sourceUrl: string;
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
  scores: ScoreLine[];
  sourcesReviewed: boolean;
};

type SignalArticle = {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  snippet: string;
  publishedAt: string;
  quote: string;
  mentions: Row[];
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
  candidateName: string;
  quote: string;
  summary: string;
  mentions: Row[];
  articles: SignalArticle[];
  primary: SignalArticle;
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || API_BASE + '/functions/v1/startup-api';
const SAVED_VIEWS_KEY = 'sil-radar-saved-views-v3';
const TRACKED_KEY = 'sil-radar-tracked-startups-v1';
const DISMISSED_KEY = 'sil-dismissed-signals-v1';
const CURATED_STARTER_DECISIONS = [
  { id: '0b45cb6a-7d29-45cc-91c8-bb782af7ccbe', decision: 'recommended_for_diligence', rationale: 'Action-oriented personal finance agent Dhruva reached 15M+ users and 60M monthly messages with strong consumer retention wedge.', question: 'How many registered users are monthly active, repeat users of the agent, and monetised cleanly?', nextStep: 'Schedule partner intro; validate repeat agent usage & credit-partner neutrality.' },
  { id: '48492078-cbee-4b9a-aa90-8c91fccf75cb', decision: 'recommended_for_diligence', rationale: 'Daily AI call-screening assistant reached 1M+ MAU & 350K+ DAU, proving high-frequency consumer habit on Indian telephony.', question: 'What share of screened calls leads to a trusted user action across iOS and Android OS constraints?', nextStep: 'Review cohort DAU/MAU curves, false-positive rates, and consumer vs. enterprise focus.' },
  { id: '407d998a-5973-4596-b0b1-48bcd2e11ef2', decision: 'recommended_for_diligence', rationale: 'Vernacular AI tutoring unlocked 80% Tier-4 & rural penetration at 1/10th offline coaching cost—strong Bharat AI distribution.', question: 'What do 90-day paid renewal rates and independently measured exam gains look like by cohort?', nextStep: 'Request Tier-4 cohort retention, paid conversion, and curriculum accuracy benchmarks.' },
  { id: 'e0ec9020-3301-4cb3-b46a-8f84a4ea05a0', decision: 'watchlist', rationale: 'Preventive wellness AI coaches hit 24K paid subscribers in 4 months with ~50 min daily engagement.', question: 'Does cohort adherence hold beyond seasonal weight-loss spikes without clinical claim risk?', nextStep: 'Track Q1/Q2 paid cohort durability and repeat coach opens.' },
  { id: '28dee18d-dac2-4a33-b9ee-4ac67d1ba923', decision: 'watchlist', rationale: 'Self-serve Indian-language voice agent orchestration captures fast-growing SMB and enterprise telephony automation demand.', question: 'How do gross margins hold up after LLM + telephony COGS on noisy regional dialects?', nextStep: 'Benchmark latency, dialect WER, and net dollar retention across top 10 accounts.' },
  { id: '0c41eb30-a8f5-4d43-af99-8818894efd9a', decision: 'passed', rationale: 'Product pivoted from AI companions toward vernacular interactive stories with unconfirmed public retention metrics.', question: 'What is the current live core loop and can human-assisted story creation scale profitably?', nextStep: 'Revisit only after durable paid D30 retention on the story product is proven.' },
  { id: 'ab5f8ba7-6627-4827-990a-fd49f6eda156', decision: 'passed', rationale: 'Ambient wearable hardware faces steep margin, always-on privacy, and smartphone OS bundling headwinds.', question: 'What are shipped active units, weekly recall accuracy, and hardware support costs?', nextStep: 'Revisit when verified device-level retention and gross margin data emerge.' },
];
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

function cleanText(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return fallback;
  const text = String(value).trim();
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

function getLocalArray<T>(key: string): T[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || '[]') as unknown;
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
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

function extractedMentions(signal: Row): Row[] {
  return Array.isArray(signal.company_mentions)
    ? (signal.company_mentions as unknown[]).map(asRow).filter(item => String(item.name || '').trim())
    : [];
}

const NOISE_CANDIDATE_RE = /^(?:it|is|in|on|at|by|to|for|the|this|that|they|we|our|how|why|what|when|where|who|exclusive|breaking|update|report|india|indian|startup|startups|investors?|funding|ai|vc|seed|series|advertisement)\b/i;

function isCleanCandidateName(raw: unknown): boolean {
  const name = String(raw || '').trim();
  if (name.length < 3 || name.length > 36) return false;
  if (NOISE_CANDIDATE_RE.test(name)) return false;
  if (/\b(?:advertisement|has raised|raises|secures|bags|launches)\b/i.test(name)) return false;
  if (name.split(/\s+/).length > 4) return false;
  return /[a-z]/i.test(name);
}

function investableMentions(signal: Row): Row[] {
  return extractedMentions(signal).filter(
    item => item.is_investable_candidate === true && isCleanCandidateName(item.name),
  );
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeHeadlineText(raw: string): string {
  return raw
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;|&#038;/gi, '&')
    .replace(/&#8217;|&#x2019;/gi, '’')
    .replace(/&#8216;|&#x2018;/gi, '‘')
    .replace(/&#8220;|&#x201C;/gi, '“')
    .replace(/&#8221;|&#x201D;/gi, '”')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripPublisherSuffix(text: string): string {
  return text
    .replace(/\s+[-–—|]\s+(?:Livemint|Education Times|Inc42|Entrackr|YourStory|The Economic Times|Economic Times|India Today|The Times of India|Times of India|Analytics India Magazine|ET Entrepreneur(?:\s+Funding)?|CXO Digitalpulse|NewsBytes|Onmanorama|Instagram|TechCrunch|Moneycontrol|Business Standard|Financial Express|Mint|NDTV|Forbes India)\s*$/i, '')
    .replace(/\s{2,}(?:Livemint|Education Times|Inc42|Entrackr|YourStory|The Economic Times|India Today|The Times of India|Analytics India Magazine|ET Entrepreneur|CXO Digitalpulse|NewsBytes|Onmanorama|Instagram)\s*$/i, '')
    .trim();
}

function cleanExtractedCompany(raw: string): string {
  const candidate = raw.trim().replace(/[’']s$/i, '').replace(/[,:;.\-]+$/, '').trim();
  if (candidate.length < 2 || candidate.length > 42) return '';
  if (NOISE_CANDIDATE_RE.test(candidate)) return '';
  if (/^(?:From|Mumbai|Meet|Some|India|Indian|Before|The|This|Months|Ranchi|Malayali|End|Startup|Daily|Weekly|Monthly|Fintech|AI|Tech)\b/i.test(candidate) && candidate.split(/\s+/).length > 2) {
    return '';
  }
  return candidate;
}

function extractLeadCompanyFromHeadline(rawHeadline: string, rawSnippet = ''): string {
  const baseHeadline = stripPublisherSuffix(decodeHeadlineText(rawHeadline));
  let title = baseHeadline
    .replace(/^(?:exclusive|breaking|watch|report|update)\s*:\s*/i, '')
    .trim();

  // Pattern 1: "End Of The Road For Minus Zero, FarEye Files DRHP & More"
  const roadMatch = title.match(/\b[Ee]nd\s+[Oo]f\s+[Tt]he\s+[Rr]oad\s+[Ff]or\s+([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*)?)(?:,\s*([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*)?)\s+(?:[Ff]iles|[Rr]aises|[Aa]cquires))?/);
  if (roadMatch && roadMatch[1]) {
    const first = cleanExtractedCompany(roadMatch[1]);
    const second = roadMatch[2] ? cleanExtractedCompany(roadMatch[2]) : '';
    if (first && second) return `${first} · ${second}`;
    if (first) return first;
  }

  // Pattern 2: "Lessons from Hexalog and Xane AI"
  const lessonsMatch = title.match(/\b[Ll]essons\s+[Ff]rom\s+([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*)?)(?:\s+(?:and|&)\s+([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*)?))?/);
  if (lessonsMatch && lessonsMatch[1]) {
    const first = cleanExtractedCompany(lessonsMatch[1]);
    const second = lessonsMatch[2] ? cleanExtractedCompany(lessonsMatch[2]) : '';
    if (first && second) return `${first} & ${second}`;
    if (first) return first;
  }

  // Pattern 3: "... for [AI healthcare] startup Mantys"
  const namedAfterNoun = title.match(/\b(?:healthcare\s+startup|infrastructure\s+startup|deeptech\s+startup|fintech\s+startup|edtech\s+startup|ai\s+startup|startup|platform|firm|company)\s+([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*){0,2}?)(?:\s*$|\s*[,:;]|\s+(?:is|in|raises|raised|bags|wins|files|plans|secures)\b)/);
  if (namedAfterNoun && namedAfterNoun[1]) {
    const candidate = cleanExtractedCompany(namedAfterNoun[1]);
    if (candidate) return candidate;
  }

  // Strip multi-investor "-backed" prefixes like "Nexus Ventures, Qualcomm-backed " or "Chiratae-Backed "
  title = title.replace(/^(?:[A-Z][A-Za-z0-9&.,'’\s-]{1,70})-[Bb]acked\s+/, '');
  // Strip leading generic descriptors before the capitalized company name
  title = title.replace(/^(?:(?:[A-Z][a-z]+|[a-z]+)\s+){0,4}(?:startup|firm|platform|company|unicorn|major|provider|maker|developer|app|giant|infrastructure\s+firm|learning\s+platform)\s+(?=[A-Z])/, '');
  const verbMatch = title.match(/^([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*){0,2}?)\s+(?:[Tt]o\s+(?:[Aa]cquire|[Rr]aise|[Ss]hut|[Ww]ind|[Ll]aunch|[Pp]artner|[Ff]ile|[Cc]lose)|[Ss]et\s+[Tt]o\s+(?:[Rr]aise|[Aa]cquire|[Ff]ile|[Ll]aunch)|[Pp]arent\s+(?:[Pp]osts|[Rr]eports|[Rr]aises|[Pp]lans)|[Aa]cquires?|[Aa]cquired|[Rr]aises?|[Rr]aised|[Ss]ecures?|[Bb]ags?|[Ff]iles?|[Pp]osts?|[Ww]inds?\s+[Dd]own|[Ss]huts?\s+[Dd]own|[Cc]loses?|[Pp]lans?|[Ll]aunches?|[Uu]nveils?|[Pp]artners?|[Ss]urges?|[Vv]aluation|[Ss]ets?\s+[Ss]ights|[Ee]yes|[Rr]eceives?|[Hh]its|[Cc]rosses|[Tt]urns)\b/);
  if (verbMatch && verbMatch[1]) {
    const candidate = cleanExtractedCompany(verbMatch[1]);
    if (candidate) return candidate;
  }

  // Fallback: inspect cleaned snippet for explicit "<descriptor> startup <Company>" or "<Company> is raising/files"
  const snippet = decodeHeadlineText(rawSnippet);
  if (snippet) {
    const snipNamed = snippet.match(/\b(?:AI\s+infrastructure\s+startup|AI\s+startup|startup|unicorn|provider|company)\s+([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*){0,2}?)\s+(?:is|has|to|raises|raised|files|filed|approved|announced)\b/);
    if (snipNamed && snipNamed[1]) {
      const candidate = cleanExtractedCompany(snipNamed[1]);
      if (candidate) return candidate;
    }
    const snipLead = snippet.match(/^([A-Z][A-Za-z0-9.&-]*(?:\s+[A-Z0-9][A-Za-z0-9.&-]*){0,2}?)\s+is\s+(?:in\s+the|winding\s+down|raising|planning|set\s+to)\b/);
    if (snipLead && snipLead[1]) {
      const candidate = cleanExtractedCompany(snipLead[1]);
      if (candidate) return candidate;
    }
  }

  return '';
}

function matchCompany(signal: Row, companies: Row[]): Row | null {
  const haystack = String(signal.article_title || '') + ' ' + String(signal.article_snippet || '');
  const sorted = companies
    .filter(company => String(company.name || '').trim().length > 1)
    .sort((a, b) => String(b.name || '').length - String(a.name || '').length);
  const directMatch = sorted.find(company => {
    const name = String(company.name || '').trim();
    if (name.length <= 2) return false;
    const regex = new RegExp(
      '(?:^|[^A-Za-z0-9])' + escapeRegex(name) + '(?:$|[^A-Za-z0-9])',
      name.length <= 4 ? '' : 'i',
    );
    return regex.test(haystack);
  });
  if (directMatch) return directMatch;

  const extractedNames = extractedMentions(signal).flatMap(mention => [
    String(mention.name || ''),
    ...(Array.isArray(mention.aliases) ? mention.aliases.filter((alias): alias is string => typeof alias === 'string') : []),
  ]).map(normaliseText).filter(Boolean);
  return sorted.find(company => extractedNames.includes(normaliseText(company.name))) || null;
}

function extractFundingSnippet(raw: unknown): string {
  const text = String(raw || '');
  const dollar = text.match(/\$[0-9]+(?:\.[0-9]+)?(?:\s*[–-]\s*[0-9]+(?:\.[0-9]+)?)?\s*(?:M|Mn|million|B|Bn|K)?/i);
  if (dollar) return dollar[0].replace(/\s*million/i, 'M').replace(/\s*Mn/i, 'M').replace(/\s+/g, '');
  const rupee = text.match(/₹\s*[0-9]+(?:\.[0-9]+)?(?:\s*[–-]\s*[0-9]+(?:\.[0-9]+)?)?\s*(?:Cr|crore|L|lakh)?/i);
  if (rupee) return rupee[0].replace(/\s*crore/i, ' Cr').replace(/\s+/g, ' ').trim();
  return '';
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

function formatCompactUsd(raw: unknown): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `$${Math.round(num / 1_000)}K`;
  return `$${num}`;
}

function formatStageFunding(company: Row): string {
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

function formatHqPill(hqRaw: unknown): string {
  const raw = String(hqRaw || '').toLowerCase();
  if (!raw) return 'IND';
  const hasBlr = /bengaluru|bangalore/.test(raw);
  const hasUs = /united states|san francisco|new york|seattle|usa/.test(raw);
  if (hasBlr && hasUs) return 'US/BLR';
  if (hasBlr) return 'BLR';
  if (/hyderabad/.test(raw)) return 'HYD';
  if (/gurugram|gurgaon|delhi|noida|ncr/.test(raw)) return 'DEL';
  if (/mumbai/.test(raw)) return 'MUM';
  if (/jaipur/.test(raw)) return 'JAI';
  if (/pune/.test(raw)) return 'PUN';
  if (/chennai/.test(raw)) return 'MAA';
  return 'IND';
}

function concisePhrase(raw: unknown, maxWords = 6, fallback = '—'): string {
  const text = cleanText(raw, '');
  if (!text) return fallback;
  const firstClause = text.split(/[.;—\n]/)[0]?.trim() || text;
  const words = firstClause.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return firstClause;
  return words.slice(0, maxWords).join(' ') + '…';
}

function deriveWhyNow(company: Row, latestSignal: Row | null): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.whyNow) return COMPANY_SIGNAL_OVERRIDES[name].whyNow;
  const interesting = concisePhrase(company.why_interesting, 7, '');
  if (interesting) return interesting;
  const traction = concisePhrase(company.traction_signals, 7, '');
  if (traction) return traction;
  if (latestSignal?.article_title) return concisePhrase(latestSignal.article_title, 7);
  const investors = concisePhrase(company.funding_investors_reported, 3, '');
  const funding = formatCompactUsd(company.funding_total_reported_usd);
  if (funding && investors) return `${funding} backed by ${investors}`;
  if (funding) return `${funding} reported capital signal`;
  const cat = cleanText(company.ai_category || company.sector, 'AI');
  return `${name || 'Team'} advancing ${cat.toLowerCase()} wedge`;
}

function deriveKeyRisk(company: Row): string {
  const name = String(company.name || '').trim();
  if (COMPANY_SIGNAL_OVERRIDES[name]?.keyRisk) return COMPANY_SIGNAL_OVERRIDES[name].keyRisk;
  const candidates = [company.key_investment_risks, company.key_risks]
    .map(val => concisePhrase(val, 6, ''))
    .filter(text => text && !/^(?:strong|early funding|useful|relevant|emerging)\b/i.test(text));
  if (candidates.length > 0) return candidates[0];
  if (String(company.mandate_fit || '') === 'Outside Mandate') return `${name || 'Model'} sits outside core AI thesis`;
  const cat = cleanText(company.ai_category || company.sector, 'AI').toLowerCase();
  return `${name || 'Company'} ${cat} retention & margin proof`;
}

function isAICompany(company: Row): boolean {
  return Boolean(String(company.ai_category || '').trim())
    || String(company.sector || '').toLowerCase().includes('ai');
}

function deriveAICategory(company: Row): string {
  const explicit = String(company.ai_category || '').trim();
  if (explicit) return explicit;
  const text = [company.sub_sector, company.description, company.product_and_problem, company.sector].map(value => String(value || '')).join(' ').toLowerCase();
  if (/consumer\s*\+\s*ai|consumer ai|companion|personal assistant|personal finance|wellness|wearable|tutor|learning app|brain games/.test(text)) return 'Consumer AI';
  if (/health|medical|clinical|patient|diagnostic|hospital|pharma/.test(text)) return 'Healthcare AI';
  if (/fintech|finance|credit|loan|bank|insurance|payments/.test(text)) return 'Fintech AI';
  if (/voice|speech|conversational|call agent/.test(text)) return 'Voice AI';
  if (/developer|coding|code review|software engineering/.test(text)) return 'Developer Tools';
  if (/infrastructure|inference|gpu|model hosting|cloud platform/.test(text)) return 'AI Infrastructure';
  if (/foundation model|large language model|llm|research model/.test(text)) return 'AI Research & Models';
  if (/video|image|music|creative|media|avatar/.test(text)) return 'Media & Creativity AI';
  if (/marketing|advertising|content generation|seo/.test(text)) return 'Marketing AI';
  if (/sales|revenue intelligence|lead generation/.test(text)) return 'Sales AI';
  if (/presentation|productivity|meeting assistant/.test(text)) return 'Productivity AI';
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
  const problem = cleanText(
    reportContent.product || company.product_and_problem || company.description,
    'Problem statement not sufficiently documented.',
  );
  const wedge = cleanText(
    reportContent.why_now || company.why_interesting || company.traction_signals,
    'No catalyst or traction evidence documented.',
  );
  const moat = cleanText(
    reportContent.my_view || company.investment_thesis || company.distribution_strategy,
    'Defensibility has not yet been assessed from available evidence.',
  );
  return [problem, wedge, moat];
}

function deriveFounderQuestions(company: Row, reportContent: Row): string[] {
  if (Array.isArray(reportContent.founder_questions) && reportContent.founder_questions.length > 0) {
    return (reportContent.founder_questions as unknown[]).map(item => String(item)).slice(0, 3);
  }
  const name = String(company.name || '');
  return [
    `What evidence demonstrates progress against ${cleanText(company.next_milestone, 'the next 90-day retention and paid-conversion milestone')}?`,
    `How do you defend against incumbent or foundation-model bundling given: ${deriveKeyRisk(company).toLowerCase()}?`,
    'What portion of current usage is paid production vs. pilot or promotional adoption?',
  ];
}

function findGraveyardWarning(company: Row, graveyard: Row[]): { companyName: string; rule: string; item: Row } | null {
  if (!graveyard.length) return null;
  const sector = String(company.sector || '').toLowerCase();
  const desc = (String(company.description || '') + ' ' + String(company.sector || '')).toLowerCase();

  let targetName = '';
  if (sector.includes('consumer')) targetName = 'Koo';
  else if (sector.includes('health')) targetName = 'Zoplar';
  else if (sector.includes('fintech')) targetName = 'InsurStaq.ai';
  else if (/dev|code|agent|ai native/.test(desc)) targetName = 'Rocket (formerly DhiWise)';
  else if (sector.includes('commerce')) targetName = 'Otipy';

  const matched = (targetName && graveyard.find(g => String(g.company_name || '') === targetName))
    || graveyard.find(g => g.sector && sector && String(g.sector).toLowerCase() === sector);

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
  if (/\b(ipo|drhp|prospectus|sebi filing|public listing)\b/.test(low)) return 'IPO / Listing';
  if (/\b(acquires?|acquisition|acquired|stake|merger|buyout|takes over)\b/.test(low)) return 'M&A';
  if (/\b(raises?|raised|funding|fundraise|series [a-f]|seed round|pre-seed|investment round)\b/.test(low)) return 'Funding';
  if (/\b(launch(?:es|ed)?|unveils?|rolls? out|introduces?|releases?)\b/.test(low)) return 'Product launch';
  if (/\b(hir(?:es|ing)|appoints?|named as|joins? as|talent)\b/.test(low)) return 'Hiring';
  if (/\b(expands?|expansion|enters? .* market|launches? in|opens? .* office|goes? global)\b/.test(low)) return 'Expansion';
  if (/\b(partners? with|partnership|collaborat(?:es|ion)|strategic alliance)\b/.test(low)) return 'Partnership';
  if (/\b(revenue|arr|customers?|users?|gmv|orders?|profitability|ebitda|retention|growth)\b/.test(low)) return 'Traction';
  if (/\b(regulat(?:ion|ory)|rbi|sebi|approval|license|licence|compliance|ban)\b/.test(low)) return 'Regulatory';
  return 'Company / ecosystem update';
}

function storyFingerprint(title: string): string {
  const stopwords = new Set([
    'the', 'a', 'an', 'in', 'on', 'to', 'for', 'of', 'and', 'with', 'from', 'by', 'as', 'at', 'is', 'are',
    'majority', 'stake', 'digital', 'learning', 'platform', 'education', 'startup', 'company', 'report', 'reports',
    'percent', 'pc', 'crore', 'cr', 'mn', 'million', 'usd', 'rs', 'inr', 'fund', 'round', 'funding', 'raises',
    'says', 'said', 'after', 'over', 'into', 'more', 'new', 'india', 'indian',
  ]);
  const tokens = normaliseText(title)
    .split(' ')
    .filter(token => token.length > 2 && !stopwords.has(token) && !/^\d+$/.test(token));
  // Use the full meaningful token set. Truncating to four tokens caused unrelated stories
  // with similar opening words to collapse into one item in the market feed.
  return [...new Set(tokens)].sort().join('|') || normaliseText(title);
}

function isNoiseMarketArticle(signal: Row): boolean {
  const cls = String(signal.article_classification || '');
  if (cls === 'not_startup_related') return true;
  const text = (String(signal.article_title || '') + ' ' + String(signal.article_snippet || '')).toLowerCase();
  return /\b(mutual funds?|sensex|nifty|sip returns?|fixed deposits?|derivatives|f&o|csb bank|hybrid fund|santa and stock)\b/.test(text);
}

function isMarketReading(signal: Row): boolean {
  const cls = String(signal.article_classification || '');
  if (['market_analysis', 'not_startup_related'].includes(cls)) return true;
  const text = (String(signal.source_type || '') + ' ' + decodeHeadlineText(String(signal.article_title || ''))).toLowerCase();
  return /(opinion|roundup|editorial|market reading|weekly recap|perspective|weekly funding)/.test(text)
    || /\b(?:202[4-9]\s+review|corner\s+nearly|remains\s+flat|survey\s+finds|missing\s+link|five\s+shifts|indian\s+ai\s+raised|indian\s+startup\s+funding|valuations?\s+cool|vcs?\s+are\s+watching|wipe\s+away\s+millions\s+of\s+jobs|some\s+of\s+the\s+biggest\s+bets|defence\s+ai\s+and\s+the)\b/i.test(text);
}

function isLowSignalMarketHeadline(signal: Row): boolean {
  const title = decodeHeadlineText(String(signal.article_title || '')).trim();
  const cls = String(signal.article_classification || '');
  // Broad multi-story digests are useful in the Signals archive, but too vague for the homepage.
  return /\b(?:daily|weekly|monthly)\s+(?:startup\s+)?round[\s-]?up\b|\bround[\s-]?up\b|(?:^|\s|[,;])(?:and|&)\s+more\s*$/i.test(title)
    || (cls === 'multi_company_roundup' && /[,;].*\bmore\b/i.test(title));
}

function buildSignalGroups(signals: Row[], companies: Row[], dismissedIds: string[], forQueue: boolean): DeduplicatedSignalGroup[] {
  const filtered = signals.filter(signal => {
    const id = String(signal.id || '');
    if (dismissedIds.includes(id)) return false;
    if (forQueue) {
      if (isNoiseMarketArticle(signal)) return false;
      const cls = String(signal.article_classification || '');
      if (cls === 'market_analysis' || isMarketReading(signal)) return false;
    }
    return true;
  });

  const groups = new Map<string, DeduplicatedSignalGroup>();
  for (const signal of filtered) {
    const matched = matchCompany(signal, companies);
    const mentions = extractedMentions(signal);
    const candidates = investableMentions(signal);
    const candidateName = !matched && candidates.length >= 1 ? String(candidates[0].name) : '';
    const title = decodeHeadlineText(String(signal.article_title || ''));
    const snippet = decodeHeadlineText(String(signal.article_snippet || ''));
    const headlineLead = !matched ? extractLeadCompanyFromHeadline(title, snippet) : '';
    const fp = storyFingerprint(stripPublisherSuffix(title));
    const key = forQueue && matched
      ? 'company:' + String(matched.id)
      : forQueue && headlineLead
        ? 'lead:' + normaliseText(headlineLead)
        : forQueue && candidateName
          ? 'candidate:' + normaliseText(candidateName)
          : 'story:' + fp;

    const rawQuote = String(mentions[0]?.evidence_quote || snippet || '').trim();
    const quoteNorm = normaliseText(stripPublisherSuffix(rawQuote));
    const titleNorm = normaliseText(stripPublisherSuffix(title));
    const quote = rawQuote && quoteNorm !== titleNorm && !quoteNorm.startsWith(titleNorm) ? rawQuote : '';
    const article: SignalArticle = {
      id: String(signal.id || ''),
      title,
      url: String(signal.article_url || ''),
      sourceName: String(signal.source_name || 'Source'),
      snippet,
      publishedAt: formatDate(signal.published_at || signal.discovered_at),
      quote,
      mentions,
      classification: String(signal.article_classification || ''),
      raw: signal,
    };

    const existing = groups.get(key);
    if (existing) {
      if (!existing.articles.some(a => a.url === article.url)) existing.articles.push(article);
      if (dateValue(signal) > existing.timestamp) {
        existing.timestamp = dateValue(signal);
        existing.date = formatDate(signal.published_at || signal.discovered_at);
        existing.primary = article;
        existing.headline = title;
      }
      if (!existing.company && matched) existing.company = matched;
      if (!existing.candidateName && candidateName) existing.candidateName = candidateName;
      if (quote.length > existing.quote.length) existing.quote = quote;
    } else {
      groups.set(key, {
        key,
        headline: title,
        date: formatDate(signal.published_at || signal.discovered_at),
        timestamp: dateValue(signal),
        eventType: classifyEventType(title + ' ' + snippet),
        company: matched,
        candidateName,
        quote,
        summary: cleanText(signal.company_extraction_summary, ''),
        mentions,
        articles: [article],
        primary: article,
      });
    }
  }

  return Array.from(groups.values()).sort((a, b) => b.timestamp - a.timestamp);
}

function investorTakeaway(group: DeduplicatedSignalGroup, startupName = ''): string {
  const company = startupName || (group.company ? String(group.company.name || 'The company') : 'The company');
  const event = group.eventType.toLowerCase();
  if (event === 'funding') return `${company}'s new capital extends its runway; the diligence question is whether customer demand and unit economics justify the round.`;
  if (event === 'traction') return `Reported growth for ${company} is a demand signal, not proof of durable PMF; verify paid cohorts, retention and revenue quality.`;
  if (event === 'product launch') return `The launch expands ${company}'s product surface; watch for repeat usage and paid adoption after initial attention fades.`;
  if (event === 'hiring') return `The hiring move signals a capability build-out at ${company}; test whether it translates into faster delivery or customer expansion.`;
  if (event === 'expansion') return `Expansion raises ${company}'s execution bar; compare local acquisition costs, repeat demand and contribution margins.`;
  if (event === 'm&a') return 'The transaction may reshape distribution or competitive positioning; assess integration risk and strategic fit.';
  if (event === 'shutdown') return `The shutdown is a category caution signal; identify the failed assumption before underwriting similar models.`;
  if (event === 'ipo / listing') return `The public filing opens ${company}'s unit economics, revenue durability, and secondary-sale scrutiny across comparable Indian startups.`;
  return `This update may change ${company}'s competitive position; validate customer adoption and commercial impact before changing conviction.`;
}

function resolveSignalStartupName(group: DeduplicatedSignalGroup, reports: Row[] = []): string {
  if (group.company) return cleanText(group.company.name, '');
  const lead = extractLeadCompanyFromHeadline(group.headline, group.primary.snippet);
  if (lead) return lead;
  if (group.candidateName) {
    const cleaned = group.candidateName.replace(/^[A-Za-z0-9&.\s,'’-]+-[Bb]acked\s+/i, '').trim();
    if (cleaned) return cleaned;
  }
  const completedReport = reports.find(r =>
    String(r.status || '') === 'completed'
    && r.company_name
    && !/^company research$/i.test(String(r.company_name || '').trim())
    && group.articles.some(art => art.id && art.id === String(r.source_item_id || '')),
  );
  if (completedReport) return cleanText(completedReport.company_name, '');
  return '';
}

const GLOBAL_ESTABLISHED_NAME_RE = /^(?:hugging\s*face(?:,?\s*inc\.?)?|nvidia|openai|anthropic|mistral(?:\s+ai)?|meta(?:\s+ai)?|google|microsoft|apple|amazon|aws|perplexity|xai|deepseek|groq|robbyant|mercor|lam\s+research|qualcomm|oracle|salesforce|sap|ibm|cisco|intel|amd|infosys|tcs|wipro|l&t|larsen\s*&\s*toubro|spicejet|halima\s+hussain\s+sayed|shreshth\s+daga)$/i;
const GLOBAL_ESTABLISHED_TEXT_RE = /\b(?:hugging\s*face|robbyant|ant\s+group-?backed\s+robbyant|ant['’]s\s+embodied\s+ai|france['’]s\s+mistral|mistral(?:\s+ai)?|mercor\b|lam\s+research|openai|anthropic['’]s\s+india\s+lab|perplexity|deepseek|sam\s+altman|dario\s+amodei|meta\s+ai\s+chief|meity\s+flags\s+meta|centre\s+summons\s+meta|aws['’]?\s+asa\s+kalavade|gigawatt-scale\s+ai\s+facility\s+with\s+nvidia|from\s+infosys\s+intern|started\s+as\s+infosys\s+intern|in\s+kuwait\b|for\s+dubai\b|moves?\s+to\s+dubai|moved\s+to\s+dubai|us\s+market\s+outlook|s&p\s+global)\b/i;

function isGlobalOrEstablishedText(text: string): boolean {
  return GLOBAL_ESTABLISHED_TEXT_RE.test(text);
}

function signalOriginScope(group: DeduplicatedSignalGroup, reports: Row[] = []): 'indian_tracked' | 'indian_startup' | 'global_established' {
  if (group.company) {
    const hq = String(group.company.headquarters || '').toLowerCase();
    const isForeignOnly = Boolean(hq)
      && !/(?:india|bengaluru|bangalore|mumbai|delhi|ncr|gurugram|gurgaon|noida|hyderabad|chennai|pune|jaipur|kolkata|ahmedabad|karnataka|telangana|tamil nadu|maharashtra|ind)/.test(hq);
    if (!isForeignOnly) return 'indian_tracked';
  }
  const resolvedName = resolveSignalStartupName(group, reports).trim();
  if (resolvedName && GLOBAL_ESTABLISHED_NAME_RE.test(resolvedName)) return 'global_established';
  const text = `${group.headline} ${group.primary.snippet}`;
  if (isGlobalOrEstablishedText(text)) return 'global_established';
  return 'indian_startup';
}

function sortSignalGroupsIndiaFirst(groups: DeduplicatedSignalGroup[], reports: Row[] = []): DeduplicatedSignalGroup[] {
  return [...groups].sort((a, b) => {
    const scopeA = signalOriginScope(a, reports);
    const scopeB = signalOriginScope(b, reports);
    const tierA = scopeA === 'global_established' ? 1 : 0;
    const tierB = scopeB === 'global_established' ? 1 : 0;
    if (tierA !== tierB) return tierA - tierB;
    if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
    if (scopeA !== scopeB) return scopeA === 'indian_tracked' ? -1 : 1;
    return 0;
  });
}

function storyCompanyTitle(group: DeduplicatedSignalGroup, reports: Row[] = []): string {
  return resolveSignalStartupName(group, reports) || cleanText(group.eventType, 'Market update');
}

function storyContextSummary(group: DeduplicatedSignalGroup): string {
  const raw = decodeHeadlineText(String(group.primary.snippet || '').replace(/\s+/g, ' ').trim());
  const headNorm = normaliseText(stripPublisherSuffix(group.headline));
  const rawNorm = normaliseText(stripPublisherSuffix(raw));
  if (raw.length >= 30 && rawNorm !== headNorm && !rawNorm.startsWith(headNorm)) {
    const cleaned = stripPublisherSuffix(raw).replace(/\.{3}|…$/g, '').trim();
    if (cleaned.length <= 185) return cleaned;
    return cleaned.slice(0, 182).replace(/\s+\S*$/, '') + '…';
  }
  return investorTakeaway(group, resolveSignalStartupName(group));
}

type GraveyardCategory = 'all' | 'Consumer' | 'Enterprise & AI' | 'Commerce' | 'Healthtech' | 'Mobility & Agri';

function graveyardCategory(item: Row): Exclude<GraveyardCategory, 'all'> {
  const sector = String(item.sector || '').toLowerCase();
  const name = String(item.company_name || '').toLowerCase();
  if (sector.includes('consumer')) return 'Consumer';
  if (sector.includes('ai native') || sector.includes('enterprise') || sector.includes('saas')) return 'Enterprise & AI';
  if (sector.includes('commerce')) return 'Commerce';
  if (sector.includes('health')) return 'Healthtech';
  if (name.includes('shoffr') || name.includes('greenikk')) return 'Mobility & Agri';
  return 'Consumer';
}

function radarProductLine(company: Row): string {
  const detailed = cleanText(company.product_and_problem, '');
  const description = cleanText(company.description, '');
  const generic = /listed in inc42|ai application|product detail requires primary.source verification/i;
  if (detailed && !generic.test(detailed)) return concisePhrase(detailed, 18, detailed);
  if (description && !generic.test(description)) return concisePhrase(description, 18, description);
  const category = cleanText(company.sub_sector || company.ai_category, 'AI');
  const known: Record<string, string> = {
    'Media & Creativity AI': 'AI tools for video, image and content production workflows.',
    'Marketing AI': 'AI software for campaign creation, optimisation and marketing analytics.',
    'Developer Tools': 'AI-assisted software development and workflow automation tools.',
    'AI Infrastructure': 'Infrastructure for model training, deployment and inference workloads.',
    'Voice AI': 'Speech and voice-agent technology for automated customer conversations.',
    'Fintech AI': 'AI applications for financial analysis and customer workflows.',
    'Commerce AI': 'AI tools for ecommerce operations and conversion optimisation.',
  };
  return known[category] || `${category} product; company-specific use case still needs primary-source verification.`;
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

export default function RedesignedWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [workspaceId] = useState(() => getWorkspaceId());
  const [view, setView] = useState<View>('week');
  const [discoverTab, setDiscoverTab] = useState<DiscoverTab>('signals');
  const [summary, setSummary] = useState<Row>({});
  const [companies, setCompanies] = useState<Row[]>([]);
  const [signals, setSignals] = useState<Row[]>([]);
  const [decisions, setDecisions] = useState<Row[]>([]);
  const [reports, setReports] = useState<Row[]>([]);
  const [discoveryCandidates, setDiscoveryCandidates] = useState<Row[]>([]);
  const [trends, setTrends] = useState<Row[]>([]);
  const [graveyard, setGraveyard] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Radar filters
  const [query, setQuery] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [fitFilter, setFitFilter] = useState('');
  const [aiCategoryFilter, setAiCategoryFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [nextStepFilter, setNextStepFilter] = useState('');
  const [sortMode, setSortMode] = useState('signal');
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [carouselOffset, setCarouselOffset] = useState(0);
  const [researchFilter, setResearchFilter] = useState<'all' | 'recommended_for_diligence' | 'watchlist' | 'passed'>('all');
  const [researchQuery, setResearchQuery] = useState('');
  const [graveyardSectorFilter, setGraveyardSectorFilter] = useState<GraveyardCategory>('all');
  const [savedViews, setSavedViews] = useState<SavedView[]>(() => getLocalArray<SavedView>(SAVED_VIEWS_KEY));
  const [savedViewName, setSavedViewName] = useState('');
  const [selectedSavedView, setSelectedSavedView] = useState('');
  const [trackedStartupIds, setTrackedStartupIds] = useState<string[]>(() => getLocalArray<string>(TRACKED_KEY));
  const [dismissedSignalIds, setDismissedSignalIds] = useState<string[]>(() => getLocalArray<string>(DISMISSED_KEY));
  const [removedStarterIds, setRemovedStarterIds] = useState<string[]>(() => getLocalArray<string>('sil-removed-starter-decisions-v1'));
  const [selectedTriageKey, setSelectedTriageKey] = useState('');
  const [signalOriginFilter, setSignalOriginFilter] = useState<'india_first' | 'indian_only'>('india_first');

  // Drawer & editor
  const [researchingSignalId, setResearchingSignalId] = useState('');
  const [signalBriefs, setSignalBriefs] = useState<Record<string, Row>>({});
  const [openSignalBriefIds, setOpenSignalBriefIds] = useState<Record<string, boolean>>({});
  const [signalResearchError, setSignalResearchError] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Row | null>(null);
  const [companyDetail, setCompanyDetail] = useState<Row | null>(null);
  const [companyReport, setCompanyReport] = useState<Row | null>(null);
  const [loadingCompany, setLoadingCompany] = useState(false);
  const [decisionRationale, setDecisionRationale] = useState('');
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
    try { window.localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(savedViews)); } catch { /* ignore */ }
  }, [savedViews]);
  useEffect(() => {
    try { window.localStorage.setItem(TRACKED_KEY, JSON.stringify(trackedStartupIds)); } catch { /* ignore */ }
  }, [trackedStartupIds]);
  useEffect(() => {
    try { window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissedSignalIds)); } catch { /* ignore */ }
  }, [dismissedSignalIds]);
  useEffect(() => {
    try { window.localStorage.setItem('sil-removed-starter-decisions-v1', JSON.stringify(removedStarterIds)); } catch { /* ignore */ }
  }, [removedStarterIds]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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
      '/api/dashboard/summary',
      '/api/startups?limit=500',
      '/api/source-items',
      '/api/startup-decisions',
      '/api/research-reports?limit=100',
      '/api/discovery-queue',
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
    const [summaryResult, companiesResult, signalsResult, decisionsResult, reportsResult, discoveryQueueResult, trendsResult, graveyardResult] = results;
    if (summaryResult.ok) setSummary(summaryResult.data);
    if (companiesResult.ok) setCompanies(Array.isArray(companiesResult.data.items) ? companiesResult.data.items : []);
    if (signalsResult.ok) setSignals(Array.isArray(signalsResult.data.items) ? signalsResult.data.items : []);
    if (decisionsResult.ok) setDecisions(Array.isArray(decisionsResult.data.items) ? decisionsResult.data.items : []);
    if (reportsResult.ok) setReports(Array.isArray(reportsResult.data.items) ? reportsResult.data.items : []);
    if (discoveryQueueResult.ok) setDiscoveryCandidates(Array.isArray(discoveryQueueResult.data.items) ? discoveryQueueResult.data.items : []);
    if (trendsResult.ok) setTrends(Array.isArray(trendsResult.data.items) ? trendsResult.data.items : []);
    if (graveyardResult.ok) setGraveyard(Array.isArray(graveyardResult.data.items) ? graveyardResult.data.items : []);

    const failed = results.find(result => !result.ok) as { ok: false; reason: unknown } | undefined;
    if (failed && results.every(result => !result.ok)) {
      setError(failed.reason instanceof Error ? failed.reason.message : 'Unable to connect to the research workspace.');
    }
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    void loadWorkspace(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token, workspaceId]);

  // Only persisted analyst decisions count as conviction. No company receives an implicit recommendation.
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
    const name = String(company.name || '').trim();
    if (name.length <= 2) return null;
    const regex = new RegExp(
      '(?:^|[^A-Za-z0-9])' + escapeRegex(name) + '(?:$|[^A-Za-z0-9])',
      name.length <= 4 ? '' : 'i',
    );
    return signals
      .filter(signal => regex.test(String(signal.article_title || '') + ' ' + String(signal.article_snippet || '')))
      .sort((a, b) => dateValue(b) - dateValue(a))[0] || null;
  };

  // Show only companies with an explicitly saved analyst decision.
  const priorityCards = useMemo(() => {
    const ordered = companies
      .filter(company => effectiveDecisions.has(String(company.id || '')))
      .sort((a, b) => {
        const da = effectiveDecisions.get(String(a.id || ''));
        const db = effectiveDecisions.get(String(b.id || ''));
        const updatedAt = (row: Row | undefined) => {
          const timestamp = new Date(String(row?.updated_at || row?.created_at || '')).getTime();
          return Number.isNaN(timestamp) ? 0 : timestamp;
        };
        return updatedAt(db) - updatedAt(da);
      });
    return ordered.slice(0, 3).map(company => {
      const decisionRow = effectiveDecisions.get(String(company.id || ''));
      return {
        company,
        stageFunding: formatStageFunding(company),
        oneLiner: cleanText(company.description, 'Company description not yet documented.'),
        whyNow: deriveWhyNow(company, latestSignalFor(company)),
        keyRisk: deriveKeyRisk(company),
        decision: humanDecision(decisionRow?.decision),
      };
    });
  }, [companies, effectiveDecisions, signals]);

  // Homepage market pulse: prioritise Indian startup developments with resolved company names, deduplicated by company.
  const whatChangedGroups = useMemo(() => {
    const base = sortSignalGroupsIndiaFirst(
      buildSignalGroups(signals, companies, dismissedSignalIds, false)
        .filter(group => !isNoiseMarketArticle(group.primary.raw))
        .filter(group => !isMarketReading(group.primary.raw) && !isLowSignalMarketHeadline(group.primary.raw))
        .filter(group => Boolean(resolveSignalStartupName(group, reports)))
        .filter(group => signalOriginScope(group, reports) !== 'global_established'),
      reports,
    );
    const byCompany = new Map<string, DeduplicatedSignalGroup>();
    for (const group of base) {
      const titleKey = normaliseText(resolveSignalStartupName(group, reports)) || group.key;
      const existing = byCompany.get(titleKey);
      if (existing) {
        for (const art of group.articles) {
          if (!existing.articles.some(item => item.url === art.url)) {
            existing.articles.push(art);
          }
        }
      } else {
        byCompany.set(titleKey, { ...group, articles: [...group.articles] });
      }
      if (byCompany.size >= 5) break;
    }
    return Array.from(byCompany.values());
  }, [signals, companies, dismissedSignalIds, reports]);

  const graveyardCounts = useMemo(() => {
    const counts: Record<GraveyardCategory, number> = {
      all: graveyard.length,
      Consumer: 0,
      'Enterprise & AI': 0,
      Commerce: 0,
      Healthtech: 0,
      'Mobility & Agri': 0,
    };
    for (const item of graveyard) counts[graveyardCategory(item)] += 1;
    return counts;
  }, [graveyard]);

  const filteredGraveyard = useMemo(() => {
    const items = graveyardSectorFilter === 'all'
      ? [...graveyard]
      : graveyard.filter(item => graveyardCategory(item) === graveyardSectorFilter);
    // Put AI-native post-mortems first so the default view reflects this workspace's AI-investing remit.
    return items.sort((a, b) => {
      const aiRank = (item: Row) => String(item.sector || '').toLowerCase().includes('ai') ? 0 : 1;
      return aiRank(a) - aiRank(b) || String(a.company_name || '').localeCompare(String(b.company_name || ''));
    });
  }, [graveyard, graveyardSectorFilter]);

  // Thesis Spotlight (6 curated high-conviction startups for floating horizontal window)
  const attentionCards = useMemo(() => {
    return THESIS_SPOTLIGHT_PICKS.map(pick => {
      const company = companies.find(item => String(item.id) === pick.id)
        || companies.find(item => String(item.name || '').toLowerCase() === pick.name.toLowerCase());
      if (!company) return null;
      return {
        company,
        pick,
        signal: latestSignalFor(company),
        whyNow: deriveWhyNow(company, latestSignalFor(company)),
        risk: deriveKeyRisk(company),
      };
    }).filter((item): item is { company: Row; pick: SpotlightPick; signal: Row | null; whyNow: string; risk: string } => Boolean(item));
  }, [companies, signals]);

  // Discover Triage Queue (deduplicated startup signals sorted India-first)
  const allTriageGroups = useMemo(
    () => sortSignalGroupsIndiaFirst(
      buildSignalGroups(signals, companies, dismissedSignalIds, true)
        .filter(group => Boolean(resolveSignalStartupName(group, reports))),
      reports,
    ),
    [signals, companies, dismissedSignalIds, reports],
  );

  const triageQueue = useMemo(
    () => signalOriginFilter === 'indian_only'
      ? allTriageGroups.filter(group => signalOriginScope(group, reports) !== 'global_established')
      : allTriageGroups,
    [allTriageGroups, signalOriginFilter, reports],
  );

  useEffect(() => {
    if (!triageQueue.length) {
      setSelectedTriageKey('');
      return;
    }
    if (!selectedTriageKey || !triageQueue.some(item => item.key === selectedTriageKey)) {
      setSelectedTriageKey(triageQueue[0].key);
    }
  }, [triageQueue, selectedTriageKey]);

  const activeTriageItem = useMemo(
    () => triageQueue.find(item => item.key === selectedTriageKey) || triageQueue[0] || null,
    [triageQueue, selectedTriageKey],
  );

  const marketReading = useMemo(
    () => signals.filter(signal =>
      (isMarketReading(signal) || String(signal.article_classification || '') === 'ecosystem_news')
      && !isNoiseMarketArticle(signal)
      && !dismissedSignalIds.includes(String(signal.id)),
    ).sort((a, b) => {
      const textA = `${String(a.article_title || '')} ${String(a.article_snippet || '')}`;
      const textB = `${String(b.article_title || '')} ${String(b.article_snippet || '')}`;
      const tierA = isGlobalOrEstablishedText(textA) ? 1 : 0;
      const tierB = isGlobalOrEstablishedText(textB) ? 1 : 0;
      if (tierA !== tierB) return tierA - tierB;
      return dateValue(b) - dateValue(a);
    }),
    [signals, dismissedSignalIds],
  );

  // Explore shows only vetted High & Medium confidence AI companies (exclude unverified Low-confidence tracker stubs)
  const vettedAiCompanies = useMemo(
    () => companies.filter(company => isAICompany(company) && confidenceInfo(company.research_confidence).label !== 'Low'),
    [companies],
  );

  const radarCities = useMemo(() => {
    const pills = new Set(vettedAiCompanies.map(c => formatHqPill(c.headquarters)));
    return Array.from(pills).sort();
  }, [vettedAiCompanies]);

  const filteredCompanies = useMemo(() => {
    let items = [...vettedAiCompanies];
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      items = items.filter(company =>
        (String(company.name || '') + ' ' + String(company.description || '') + ' ' + String(company.sector || '') + ' ' + deriveAICategory(company))
          .toLowerCase()
          .includes(needle),
      );
    }
    if (fitFilter) {
      if (fitFilter === 'Consumer + AI') items = items.filter(c => deriveAICategory(c) === 'Consumer AI');
      else items = items.filter(c => String(c.mandate_fit || '') === fitFilter);
    }
    if (aiCategoryFilter) items = items.filter(c => deriveAICategory(c) === aiCategoryFilter);
    if (stageFilter) {
      items = items.filter(c => formatStageFunding(c).toLowerCase().includes(stageFilter.toLowerCase()));
    }
    if (cityFilter) {
      items = items.filter(c => formatHqPill(c.headquarters) === cityFilter);
    }
    if (nextStepFilter) {
      items = items.filter(c => humanDecision(effectiveDecisions.get(String(c.id))?.decision) === nextStepFilter);
    }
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
  }, [vettedAiCompanies, query, fitFilter, aiCategoryFilter, stageFilter, cityFilter, nextStepFilter, sortMode, effectiveDecisions, signals]);

  // KPI metrics (In Diligence, Meet, Watch, Pass)
  const meetCount = effectiveDecisionsList.filter(d => d.decision === 'recommended_for_diligence').length;
  const watchCount = effectiveDecisionsList.filter(d => d.decision === 'watchlist').length;
  const passCount = effectiveDecisionsList.filter(d => d.decision === 'passed').length;
  const aiCompanies = vettedAiCompanies;
  const aiCategoryOptions = Array.from(new Set(aiCompanies.map(company => deriveAICategory(company)).filter(Boolean))).sort((a, b) => a === 'Consumer AI' ? -1 : b === 'Consumer AI' ? 1 : a.localeCompare(b));
  const inMandateCompanies = aiCompanies.filter(company => String(company.mandate_fit || '') === 'Core AI');
  const inMandateCount = inMandateCompanies.length;
  const adjacentCount = aiCompanies.filter(company => String(company.mandate_fit || '') === 'AI-Adjacent').length;
  const highConfidenceCount = inMandateCompanies.filter(company => String(company.research_confidence || '').toLowerCase() === 'high').length;
  const mediumConfidenceCount = inMandateCompanies.filter(company => ['medium', 'med'].includes(String(company.research_confidence || '').toLowerCase())).length;
  const lowConfidenceCount = 0;
  const missingThesisCount = inMandateCompanies.filter(company => !String(company.investment_thesis || '').trim()).length;
  const missingWebsiteCount = inMandateCompanies.filter(company => !String(company.website || '').trim()).length;

  async function openCompany(company: Row) {
    setSelectedCompany(company);
    setCompanyDetail(null);
    setCompanyReport(null);
    const activeDec = effectiveDecisions.get(String(company.id || ''));
    setDecisionRationale(String(activeDec?.rationale || ''));
    setLoadingCompany(true);
    setError('');
    try {
      const detail = await apiFetch('/api/startups/' + encodeURIComponent(String(company.id)));
      setCompanyDetail(detail);
      const associated = reports.find(r => String(r.startup_id || '') === String(company.id) && r.status === 'completed' && r.human_reviewed === true)
        || reports.find(r => String(r.startup_id || '') === String(company.id) && r.status === 'completed');
      if (associated?.id) {
        const report = await apiFetch('/api/research-reports/' + encodeURIComponent(String(associated.id)));
        setCompanyReport(report);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load this company profile.');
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
  }

  async function saveDecision(startupId: string, decision: DecisionCode | 'removed', rationale = '') {
    setSavingDecision(true);
    setError('');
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
      setToast(decision === 'removed' ? 'Company removed from My Research.' : `Updated decision to ${humanDecision(decision)}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save this decision.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function promoteTriageGroup(group: DeduplicatedSignalGroup) {
    if (group.company?.id) {
      const id = String(group.company.id);
      setTrackedStartupIds(current => current.includes(id) ? current : [id, ...current]);
      setToast(`${String(group.company.name)} pinned in this browser's Radar view.`);
      await openCompany(group.company);
      return;
    }
    const candidateName = group.candidateName || concisePhrase(group.headline, 4, 'Startup lead');
    try {
      await apiFetch('/api/discovery-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: candidateName,
          discovery_url: group.primary.url || null,
          discovery_source: group.primary.sourceName || null,
          discovery_signal: group.quote || group.headline,
        }),
      });
      setToast(`${candidateName} queued for Radar verification.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to promote signal.');
    }
  }

  function linkToExistingRadar(group: DeduplicatedSignalGroup) {
    if (group.company?.id) {
      void openCompany(group.company);
      return;
    }
    setQuery(group.candidateName || '');
    setFitFilter('');
    setAiCategoryFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setView('radar');
    setToast('Search Radar to link this signal to an existing profile.');
  }

  function searchRadarForCandidate(candidate: Row) {
    const name = String(candidate.company_name || '').trim();
    if (!name) return;
    setQuery(name);
    setFitFilter('');
    setAiCategoryFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setSelectedSavedView('');
    setView('radar');
    setToast(`Searching Radar for "${name}". Confirm the canonical company before linking any identity.`);
  }

  function dismissTriageGroup(group: DeduplicatedSignalGroup) {
    const ids = group.articles.map(a => a.id).filter(Boolean);
    setDismissedSignalIds(current => Array.from(new Set([...current, ...ids])));
    setToast('Signal triaged and cleared from queue.');
  }

  async function researchSignal(signal: Row, forceRefresh = false) {
    const id = String(signal.id || '');
    if (!id) return;
    setResearchingSignalId(id);
    setSignalResearchError('');
    setError('');
    try {
      const response = await fetch(API_BASE + '/functions/v1/startup-research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabasePublishableKey,
          ...(session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}),
        },
        body: JSON.stringify({ source_item_id: id, force_refresh: forceRefresh }),
      });
      const payload = asRow(await response.json().catch(() => ({})));
      if (!response.ok) {
        throw new Error(String(payload.detail || 'Research could not be completed. Please try again.'));
      }
      if (!payload.report) {
        throw new Error(String(payload.detail || 'The research engine returned no report.'));
      }
      setSignalBriefs(current => ({ ...current, [id]: payload }));
      setOpenSignalBriefIds(current => ({ ...current, [id]: true }));
      setToast(payload.cached ? 'Loaded saved AI research brief.' : 'AI research brief generated.');
      await loadWorkspace(false);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Unable to generate AI brief right now.';
      setSignalResearchError(message);
    } finally {
      setResearchingSignalId('');
    }
  }

  function saveRadarView() {
    const name = savedViewName.trim() || `View ${savedViews.length + 1}`;
    const next: SavedView = { name, query, fit: fitFilter, aiCategory: aiCategoryFilter, stage: stageFilter, city: cityFilter, nextStep: nextStepFilter };
    setSavedViews(current => [next, ...current.filter(item => item.name !== name)].slice(0, 12));
    setSelectedSavedView(name);
    setSavedViewName('');
    setToast(`Saved view "${name}".`);
  }

  function applyRadarView(name: string) {
    setSelectedSavedView(name);
    const found = savedViews.find(item => item.name === name);
    if (!found) return;
    setQuery(found.query);
    setFitFilter(found.fit);
    setAiCategoryFilter(found.aiCategory || '');
    setStageFilter(found.stage);
    setCityFilter(found.city);
    setNextStepFilter(found.nextStep);
  }

  function clearRadarFilters() {
    setQuery('');
    setFitFilter('');
    setAiCategoryFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setSortMode('signal');
    setSelectedSavedView('');
  }

  function submitGlobalSearch() {
    const value = globalQuery.trim();
    if (!value) return;
    setQuery(value);
    setFitFilter('');
    setAiCategoryFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setView('radar');
  }

  async function copyPartnerBrief(company: Row, reportContent: Row, warning: { companyName: string; rule: string } | null) {
    const name = cleanText(company.name, 'Startup');
    const decisionRow = effectiveDecisions.get(String(company.id || ''));
    const decision = humanDecision(decisionRow?.decision);
    const [problem, wedge] = deriveThesisBullets(company, reportContent);
    const lines = [
      `*${name}* (${formatStageFunding(company)} · ${formatHqPill(company.headquarters)}) — *Decision: ${decision}*`,
      `• *Wedge:* ${concisePhrase(wedge || problem, 22)}`,
      `• *Why Now:* ${deriveWhyNow(company, latestSignalFor(company))}`,
      `• *Key Risk:* ${deriveKeyRisk(company)}`,
      `• *Graveyard Check (${warning?.companyName || 'Sector'}):* ${warning?.rule || 'Validate D30 retention & unit economics.'}`,
      `• *Next Step:* ${cleanText(company.next_milestone, 'Define the next evidence milestone before outreach.')}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setToast('Partner brief copied to clipboard.');
    } catch {
      setToast('Clipboard unavailable — use Print / Partner memo.');
    }
  }

  async function copyWeeklyPartnerMemo() {
    const sections = [
      { key: 'recommended_for_diligence', title: 'MEET (Partner Call Priority)' },
      { key: 'watchlist', title: 'WATCH (Diligence Milestones)' },
      { key: 'passed', title: 'PASS (Monitored / Out of Mandate)' },
    ];
    const lines = ['*Startup Intelligence Lab — Weekly Investment Memo*', ''];
    for (const sec of sections) {
      const items = effectiveDecisionsList.filter(item => item.decision === sec.key);
      lines.push(`*${sec.title} (${items.length})*`);
      if (items.length === 0) {
        lines.push('• None');
      } else {
        for (const item of items) {
          const company = companies.find(c => String(c.id) === String(item.startup_id)) || ('startups' in item ? asRow(item.startups) : {});
          const seed = CURATED_STARTER_DECISIONS.find(s => s.id === String(item.startup_id));
          lines.push(`• *${cleanText(company.name)}* (${formatStageFunding(company)} · ${deriveAICategory(company)}) — ${cleanText(item.rationale || seed?.rationale || company.why_interesting)} | Next: ${cleanText(seed?.nextStep || company.next_milestone, 'Review diligence data')}`);
        }
      }
      lines.push('');
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setToast('Weekly Partner Memo copied to clipboard.');
    } catch {
      setToast('Clipboard unavailable.');
    }
  }

  function exportRadarCsv() {
    const headers = ['Company', 'Stage & Funding', 'HQ', 'Why Now', 'Key Risk', 'Thesis Theme', 'Decision'];
    const lines = filteredCompanies.map(company => {
      const decision = humanDecision(effectiveDecisions.get(String(company.id))?.decision);
      const signal = latestSignalFor(company);
      return [
        cleanText(company.name),
        formatStageFunding(company),
        formatHqPill(company.headquarters),
        deriveWhyNow(company, signal),
        deriveKeyRisk(company),
        deriveAICategory(company),
        decision,
      ].map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(',');
    });
    const blob = new Blob([[headers.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'startup-radar.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    setToast('Radar CSV downloaded.');
  }

  function openEditor() {
    const company = asRow(companyDetail?.startup || selectedCompany);
    setEditor(makeEmptyEditor(company));
    setEditorOpen(true);
  }

  function updateEditor<K extends keyof ManualEditor>(key: K, value: ManualEditor[K]) {
    setEditor(current => current ? { ...current, [key]: value } : current);
  }

  function updateScoreLine(index: number, key: keyof ScoreLine, value: string) {
    setEditor(current => current ? {
      ...current,
      scores: current.scores.map((line, lineIndex) => lineIndex === index ? { ...line, [key]: value } : line),
    } : current);
  }

  async function publishManualReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !selectedCompany?.id) return;
    if (!editor.recommendation) {
      setError('Choose Meet, Watch or Pass before publishing this analyst report.');
      return;
    }
    if (!session) {
      setEditorOpen(false);
      setSigninOpen(true);
      setSigninMessage('Sign in with an authorised workspace email to publish an analyst report.');
      return;
    }
    if (!editor.sourcesReviewed) {
      setError('Confirm that you have reviewed the sources before publishing.');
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
      source_status: editor.sourcesReviewed && line.sourceUrl.trim() ? 'Analyst checked' : 'Unverified',
      evidence_present: Boolean(line.evidence.trim() && line.sourceUrl.trim()),
    }));
    const citations = editor.scores
      .filter(line => line.sourceUrl.trim())
      .map(line => ({ title: line.label + ' evidence', url: line.sourceUrl.trim(), source_date: reviewedAt, status: 'Analyst checked' }));
    const scoreTotal = missingEvidencePoints > 40 || enteredScores.some(line => line.score === null)
      ? null
      : enteredScores.reduce((sum, line) => sum + Number(line.score || 0), 0);
    const payload = {
      startup_id: String(selectedCompany.id),
      company_name: String(asRow(companyDetail?.startup || selectedCompany).name || selectedCompany.name || ''),
      report: {
        report_type: 'manual_analyst_report',
        analyst_reviewed: true,
        sources_reviewed: editor.sourcesReviewed,
        one_liner: editor.oneLiner.trim() || null,
        recommendation: editor.recommendation,
        decision_reason: editor.decisionReason.trim(),
        why_now: editor.whyNow.trim(),
        biggest_risk: editor.biggestRisk.trim(),
        product: editor.product.trim(),
        traction: editor.traction.trim(),
        founders: editor.founders.trim(),
        founder_questions: editor.founderQuestions.split('\n').map(item => item.trim()).filter(Boolean),
        my_view: editor.myView.trim(),
        what_different_this_time: editor.whatDifferent.trim(),
        evidence: enteredScores.filter(line => line.evidence_present).map(line => ({
          claim: line.evidence_note,
          source_url: line.source_url,
          source_type: 'Analyst-cited',
          company_reported: false,
          retrieved_at: reviewedAt,
          confidence: 'Analyst checked',
        })),
        confidence: editor.confidence,
        score_breakdown: enteredScores,
        evidence_missing_points: missingEvidencePoints,
        evidence_covered_points: 100 - missingEvidencePoints,
        total_score: scoreTotal,
      },
      citations,
    };
    try {
      await apiFetch('/api/manual-analyst-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setEditorOpen(false);
      setEditor(null);
      setToast('Analyst report published.');
      await loadWorkspace(false);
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
    setSigninMessage(signInError
      ? signInError.message
      : 'Check your email for a secure sign-in link.');
  }

  const navItems: { id: View; label: string; icon: typeof Activity }[] = [
    { id: 'week', label: 'Home', icon: Activity },
    { id: 'discover', label: 'Signals', icon: Sparkles },
    { id: 'radar', label: 'Explore', icon: Target },
    { id: 'shortlist', label: 'My Research', icon: Bookmark },
    ...(graveyard.length >= 5 ? [{ id: 'graveyard' as View, label: 'Graveyard', icon: ArrowDownRight }] : []),
  ];

  const selectedCompanyId = String(selectedCompany?.id || '');
  const activeDecision = effectiveDecisions.get(selectedCompanyId);
  const companyRecord = asRow(companyDetail?.startup || selectedCompany);
  const companyFounders = listOf(companyDetail?.founders);
  const companyEvidence = listOf(companyDetail?.evidence);
  const companyTractionMetrics = listOf(companyDetail?.traction_metrics);
  const verifiedTractionMetrics = companyTractionMetrics.filter(item => String(item.verification_status || '').toLowerCase() === 'verified');
  const candidateTractionMetrics = companyTractionMetrics.filter(item => String(item.verification_status || '').toLowerCase() === 'candidate');
  const reportContent = asRow(companyReport?.report);
  const drawerThesis = deriveThesisBullets(companyRecord, reportContent);
  const drawerQuestions = deriveFounderQuestions(companyRecord, reportContent);
  const drawerWarning = selectedCompany ? findGraveyardWarning(companyRecord, graveyard) : null;
  const highEvidenceCount = companyEvidence.filter(item => String(item.confidence || '').toLowerCase() === 'high').length;
  const mediumEvidenceCount = companyEvidence.filter(item => String(item.confidence || '').toLowerCase() === 'medium').length;
  const unverifiedEvidenceCount = companyEvidence.filter(item => /unverified|unknown|low/i.test(String(item.confidence || ''))).length;
  const companyReportedCount = companyEvidence.filter(item => item.company_reported === true).length;
  const sourcedEvidenceCount = companyEvidence.filter(item => typeof item.source_url === 'string' && /^https?:\/\//i.test(item.source_url)).length;
  const researchCitations = listOf(companyReport?.citations).filter(item => typeof item.url === 'string' && /^https?:\/\//i.test(item.url));
  const reportIsHumanReviewed = reportContent.human_reviewed === true || reportContent.analyst_reviewed === true;
  const totalScannedArticles = Number(summary.public_signal_count || signals.length || 0);

  return <div className="sil-app">
    <header className="sil-app-header">
      <div className="sil-brand">
        <div className="sil-brand-mark"><Activity size={18}/></div>
        <div><b>Startup Intelligence</b><span>Lab · Investor workspace</span></div>
      </div>

      <nav className="sil-navigation" aria-label="Main navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          const badge = item.id === 'discover' && triageQueue.length > 0 ? triageQueue.length : 0;
          return <button
            type="button"
            key={item.id}
            className={view === item.id ? 'active' : ''}
            aria-current={view === item.id ? 'page' : undefined}
            onClick={() => { setView(item.id); setError(''); }}
          >
            <Icon size={16}/>
            <span>{item.label}</span>
            {badge > 0 ? <small>{badge}</small> : null}
          </button>;
        })}
      </nav>

      <div className="sil-header-right">
         <span className="sil-demo-badge" title="Public research workspace; local pins and saved views stay in this browser.">
          <span className="sil-demo-dot"/>
          {session ? 'Analyst Mode' : 'Portfolio Demo'}
        </span>
      </div>
    </header>

    <div className="sil-main">
      {view !== 'week' && <header className="sil-topbar">
        <div className="sil-breadcrumb">{navItems.find(item => item.id === view)?.label || 'Workspace'}</div>
        <form className="sil-global-search" onSubmit={event => { event.preventDefault(); submitGlobalSearch(); }}>
          <Search size={14}/>
          <input
            aria-label="Search all companies"
            value={globalQuery}
            onChange={event => setGlobalQuery(event.target.value)}
            placeholder="Search companies…"
          />
          <kbd>↵</kbd>
        </form>
        <div className="sil-topbar-actions">
          <button
            type="button"
            className="sil-icon-button"
            title="Refresh workspace"
            onClick={() => loadWorkspace(false)}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? 'sil-spin' : ''}/>
          </button>
        </div>
      </header>}

      {error && <div className="sil-alert">
        <CircleAlert size={16}/>
        <span>{error}</span>
        <button type="button" onClick={() => setError('')} aria-label="Dismiss error"><X size={15}/></button>
      </div>}

      <main className={'sil-page' + (view === 'week' ? ' sil-page-home' : '')}>
        {/* SCREEN 1: EDITORIAL STARTUP DISCOVERY HOME */}
        {view === 'week' && <>
          <section className="sil-home-hero sil-home-hero-compact">
            <div className="sil-home-hero-top">
              <div className="sil-home-eyebrow">STARTUP INTELLIGENCE LAB <span>·</span> INDIA AI INVESTMENT WORKSPACE</div>
              <span className="sil-home-pill-stat">{aiCompanies.length} vetted startups · {signals.length} signals</span>
            </div>
            <h1>Find the next <em>buzz in Indian AI.</em></h1>
            <p>High-conviction Indian AI startups screened across consumer habits, voice infrastructure, and applied AI.</p>
            <form className="sil-home-search" onSubmit={event => { event.preventDefault(); submitGlobalSearch(); }}>
              <Search size={18}/>
              <input value={globalQuery} onChange={event => setGlobalQuery(event.target.value)} placeholder="Search companies, themes, or traction (e.g. Consumer AI, Voice AI, Series B)" aria-label="Search the startup ecosystem"/>
              <button type="submit">Explore <ArrowRight size={15}/></button>
            </form>
            <div className="sil-home-search-hints">
              <span>Thesis filters:</span>
              {['Consumer AI', 'Voice AI', 'Healthcare AI', 'Fintech AI'].map(term => (
                <button type="button" key={term} onClick={() => { setGlobalQuery(''); setQuery(''); setAiCategoryFilter(term); setView('radar'); }}>{term}</button>
              ))}
            </div>
          </section>

          <section className="sil-home-section">
            <div className="sil-home-section-head">
              <div>
                <span className="sil-home-kicker">THESIS SPOTLIGHT</span>
                <h2>Worth your attention</h2>
                <p>Six investable startups aligned across consumer habits, Bharat AI, and applied voice/health theses. Hover to pause.</p>
              </div>
              <div className="sil-float-controls">
                <button
                  type="button"
                  className="sil-float-btn"
                  onClick={() => setCarouselOffset(prev => (prev - 1 + Math.max(attentionCards.length, 1)) % Math.max(attentionCards.length, 1))}
                  aria-label="Previous spotlight company"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="sil-float-btn"
                  onClick={() => setCarouselPaused(p => !p)}
                >
                  {carouselPaused ? 'Play' : 'Pause'}
                </button>
                <button
                  type="button"
                  className="sil-float-btn"
                  onClick={() => setCarouselOffset(prev => (prev + 1) % Math.max(attentionCards.length, 1))}
                  aria-label="Next spotlight company"
                >
                  →
                </button>
                <button type="button" className="sil-home-link" onClick={() => setView('radar')}>Explore all {aiCompanies.length} <ArrowRight size={14}/></button>
              </div>
            </div>
            {loading && <div className="sil-empty">Loading thesis spotlight…</div>}
            {!loading && attentionCards.length > 0 && <div className="sil-float-window" aria-label="Floating thesis spotlight companies">
              <div
                className={'sil-float-track' + (carouselPaused ? ' paused' : '')}
                style={carouselOffset > 0 ? { transform: `translateX(-${carouselOffset * 340}px)`, animation: 'none' } : undefined}
              >
                {[...attentionCards, ...attentionCards].map(({ company, pick, whyNow, risk }, idx) => (
                  <article className="sil-home-company-card sil-float-card" key={`${String(company.id)}-${idx}`}>
                    <div className="sil-home-card-meta">
                      <span className="sil-ls-thesis-pill">{pick.thesisTag}</span>
                      <span className="sil-hq-pill">{formatHqPill(company.headquarters)}</span>
                    </div>
                    <button type="button" className="sil-home-company-title" onClick={() => openCompany(company)}>
                      {cleanText(company.name)} <ArrowUpRight size={15}/>
                    </button>
                    <p className="sil-home-company-desc">{pick.whyThesis}</p>
                    <div className="sil-home-evidence">
                      <span>WHY NOW · {pick.fundingBadge}</span>
                      <p>{whyNow}</p>
                      <small>DILIGENCE · {risk}</small>
                    </div>
                    <div className="sil-home-card-footer">
                      <span>{formatStageFunding(company)}</span>
                      <button type="button" onClick={() => openCompany(company)}>Inspect Brief <ArrowRight size={13}/></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>}
          </section>

          <section className="sil-home-section sil-home-market">
            <div className="sil-home-section-head">
              <div><span className="sil-home-kicker">MARKET INTELLIGENCE</span><h2>What’s changing</h2><p>High-signal developments across Indian AI, deduplicated by story and mapped to investable companies.</p></div>
              <button type="button" className="sil-home-link" onClick={() => { setView('discover'); setDiscoverTab('signals'); }}>See all signals <ArrowRight size={14}/></button>
            </div>
            {whatChangedGroups.length === 0 && !loading && <div className="sil-home-empty"><b>No specific market developments to feature right now.</b><span>Broader roundups remain available in the Signals feed.</span></div>}
            {whatChangedGroups.length > 0 && <div className="sil-home-stories">
              {whatChangedGroups.map(group => {
                const sourceCount = new Set(group.articles.map(article => article.sourceName).filter(Boolean)).size;
                const companyTitle = storyCompanyTitle(group, reports);
                const context = storyContextSummary(group);
                return (
                  <article className="sil-home-story" key={group.key}>
                    <div className="sil-home-story-date">{group.date}</div>
                    <div className="sil-home-story-body">
                      <div className="sil-home-story-head">
                        <h3 className="sil-home-story-company-title">{companyTitle}</h3>
                        {group.company && <span className="sil-home-story-in-radar">In Radar</span>}
                      </div>
                      <p className="sil-home-story-subtitle">{group.headline}</p>
                      <p className="sil-home-story-context">{context}</p>
                      <div className="sil-home-story-meta">
                        <span>{group.eventType}</span>
                        <span className="sil-home-story-source-count">{sourceCount || group.articles.length} {(sourceCount || group.articles.length) === 1 ? 'source' : 'sources'}</span>
                        {group.articles.slice(0,2).filter(article => article.url).map(article => <a key={article.id} href={article.url} target="_blank" rel="noreferrer">{article.sourceName} <ArrowUpRight size={10}/></a>)}
                      </div>
                    </div>
                    <button type="button" className="sil-home-story-action" onClick={() => { setSelectedTriageKey(group.key); setView('discover'); setDiscoverTab('signals'); }}>Read brief <ArrowRight size={13}/></button>
                  </article>
                );
              })}
            </div>}
          </section>

          <section className="sil-home-explore">
            <div><span className="sil-home-kicker">GO DEEPER</span><h2>Explore the ecosystem</h2><p>Jump straight into core AI verticals backed by vetted research briefs.</p></div>
            <div className="sil-home-category-grid">
              {[
                {label:'Consumer AI',detail:'Everyday consumer agents, tutoring & wellness'},
                {label:'Voice AI',detail:'Indic speech models & telephony workflows'},
                {label:'Healthcare AI',detail:'Clinical evidence & preventive health companions'},
                {label:'Fintech AI',detail:'Personal finance & BFSI relationship intelligence'},
              ].map(item => <button type="button" key={item.label} onClick={() => { setQuery(''); setAiCategoryFilter(item.label); setView('radar'); }}><span>{item.label}</span><small>{item.detail}</small><ArrowUpRight size={17}/></button>)}
            </div>
          </section>

          <section className="sil-home-research">
            <div><span className="sil-home-kicker">PARTNER WORKFLOW</span><h2>Continue your research</h2><p>Jump into the vetted company universe, your IC conviction board, or institutional failure lessons.</p></div>
            <div className="sil-home-research-actions">
              <button type="button" onClick={() => setView('radar')}><Target size={18}/><span><b>Explore vetted startups</b><small>{aiCompanies.length} High &amp; Medium confidence AI profiles</small></span><ArrowRight size={16}/></button>
              <button type="button" onClick={() => setView('shortlist')}><Bookmark size={18}/><span><b>My Research &amp; IC Pipeline</b><small>{meetCount} Meet · {watchCount} Watch · {passCount} Pass decisions</small></span><ArrowRight size={16}/></button>
              <button type="button" onClick={() => setView('graveyard')}><ArrowDownRight size={18}/><span><b>Startup Graveyard</b><small>{graveyard.length} documented post-mortems &amp; failure patterns</small></span><ArrowRight size={16}/></button>
            </div>
          </section>
        </>}
        {/* SCREEN 2: SIGNALS — DEDUPLICATED DEAL FLOW READER */}
        {view === 'discover' && <>
          <div className="sil-page-heading">
            <div>
              <h1>Signals</h1>
              <p>Deduplicated startup developments, investor context, and market trends.</p>
            </div>
          </div>

          <div className="sil-tabs-row">
            <div className="sil-tabs" role="tablist" aria-label="Signals sections">
              <button type="button" role="tab" aria-selected={discoverTab === 'signals'} className={discoverTab === 'signals' ? 'active' : ''} onClick={() => setDiscoverTab('signals')}>
                Signal feed <span>{triageQueue.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={discoverTab === 'reading'} className={discoverTab === 'reading' ? 'active' : ''} onClick={() => setDiscoverTab('reading')}>
                Market reading <span>{marketReading.length}</span>
              </button>
              <button type="button" role="tab" aria-selected={discoverTab === 'trends'} className={discoverTab === 'trends' ? 'active' : ''} onClick={() => setDiscoverTab('trends')}>
                Trends <span>{trends.length}</span>
              </button>
            </div>
            {discoverTab === 'signals' && (
              <div className="sil-scope-toggle" role="group" aria-label="Signal geography priority">
                <button
                  type="button"
                  className={signalOriginFilter === 'india_first' ? 'active' : ''}
                  onClick={() => setSignalOriginFilter('india_first')}
                >
                  Indian first
                </button>
                <button
                  type="button"
                  className={signalOriginFilter === 'indian_only' ? 'active' : ''}
                  onClick={() => setSignalOriginFilter('indian_only')}
                >
                  Indian startups only
                </button>
              </div>
            )}
          </div>

          {discoverTab === 'signals' && <>
            {triageQueue.length === 0 && <div className="sil-empty-card">
              <div>
                <b>Signal feed is caught up</b>
                <p>New company signals from the scheduled daily collector will appear here automatically.</p>
              </div>
              <button type="button" className="sil-button sil-button-secondary" onClick={() => setView('radar')}>Open Explore</button>
            </div>}

            {triageQueue.length > 0 && <div className="sil-triage-split">
              <div className="sil-triage-list" role="listbox" aria-label="Deduplicated signals feed">
                {triageQueue.map(group => {
                  const isActive = activeTriageItem?.key === group.key;
                  const title = resolveSignalStartupName(group, reports) || concisePhrase(group.headline, 6);
                  const isGlobal = signalOriginScope(group, reports) === 'global_established';
                  return (
                    <button
                      type="button"
                      key={group.key}
                      className={'sil-triage-item ' + (isActive ? 'active' : '')}
                      onClick={() => { setSelectedTriageKey(group.key); setSignalResearchError(''); }}
                    >
                      <div className="sil-triage-item-top">
                        <span>{group.date} · {group.articles.map(a => a.sourceName).join(', ')}</span>
                        <span className="sil-triage-badges">
                          {isGlobal && <span className="sil-global-tag">Global</span>}
                          <span className="sil-thesis-tag">{group.eventType}</span>
                        </span>
                      </div>
                      <h3>{title}</h3>
                      <p>{group.headline}</p>
                    </button>
                  );
                })}
              </div>

              {activeTriageItem && (() => {
                const isRoundupHeadline = isLowSignalMarketHeadline(activeTriageItem.primary.raw);
                const isGlobalDetail = signalOriginScope(activeTriageItem, reports) === 'global_established';
                const detailCompanyTitle = resolveSignalStartupName(activeTriageItem, reports);
                const cleanedSnippet = stripPublisherSuffix(decodeHeadlineText(cleanText(activeTriageItem.primary.snippet, '')));
                const headNorm = normaliseText(stripPublisherSuffix(activeTriageItem.headline));
                const snipNorm = normaliseText(cleanedSnippet);
                const showSnippet = Boolean(cleanedSnippet)
                  && cleanedSnippet.length >= 25
                  && snipNorm !== headNorm
                  && !snipNorm.startsWith(headNorm);
                const primaryId = activeTriageItem.primary.id;
                const savedMatchingReport = reports.find(r =>
                  String(r.status || '') === 'completed'
                  && r.report
                  && activeTriageItem.articles.some(art => art.id && art.id === String(r.source_item_id || '')),
                );
                const activeBriefPayload = signalBriefs[primaryId] || savedMatchingReport || null;
                const isBriefOpen = Boolean(openSignalBriefIds[primaryId] && activeBriefPayload);
                const briefReport = asRow(activeBriefPayload?.report);
                const briefCitations = listOf(activeBriefPayload?.citations).filter(c => typeof c.url === 'string' && /^https?:\/\//i.test(c.url));
                const briefRisks = Array.isArray(briefReport.key_risks) ? (briefReport.key_risks as unknown[]).map(r => cleanText(r)).filter(r => r !== '—').slice(0, 3) : [];
                const briefQuestions = Array.isArray(briefReport.diligence_questions) ? (briefReport.diligence_questions as unknown[]).map(q => cleanText(q)).filter(q => q !== '—').slice(0, 3) : [];
                const isResearchingThis = researchingSignalId === primaryId;
                return (
                  <aside className="sil-triage-detail">
                    <div className="sil-triage-detail-header">
                      <div className="sil-discover-meta">
                        <span className="sil-thesis-tag">{activeTriageItem.eventType}</span>
                        {isGlobalDetail && <span className="sil-global-tag">Global / Established</span>}
                        {isRoundupHeadline && <span className="sil-triage-roundup-tag">Ecosystem Roundup</span>}
                        <span>{activeTriageItem.date}</span>
                        <span>{activeTriageItem.articles.length} {activeTriageItem.articles.length === 1 ? 'source' : 'sources'}</span>
                      </div>
                    </div>

                    <div className="sil-triage-detail-title">
                      {detailCompanyTitle ? (
                        <>
                          <h2>{detailCompanyTitle}</h2>
                          <p className="sil-triage-subtitle">{activeTriageItem.headline}</p>
                        </>
                      ) : (
                        <h2>{activeTriageItem.headline}</h2>
                      )}
                    </div>

                    <div className="sil-signal-context">
                      {showSnippet && (
                        <div className="sil-signal-context-block">
                          <b>Coverage Summary</b>
                          <p>{cleanedSnippet}</p>
                        </div>
                      )}
                      <div className="sil-signal-context-block">
                        <b>Investor Takeaway</b>
                        <p>{investorTakeaway(activeTriageItem, detailCompanyTitle)}</p>
                      </div>
                    </div>

                    {activeTriageItem.company && (
                      <div className="sil-signal-linked-card">
                        <div>
                          <span>Tracked in Explore · {deriveAICategory(activeTriageItem.company)}</span>
                          <b>{cleanText(activeTriageItem.company.name)} ({formatStageFunding(activeTriageItem.company)})</b>
                        </div>
                        <button type="button" className="sil-text-link" onClick={() => openCompany(activeTriageItem.company!)}>
                          Open Brief <ArrowRight size={13}/>
                        </button>
                      </div>
                    )}

                    <div className="sil-triage-sources-row">
                      <span className="sil-triage-sources-label">Sources</span>
                      <div className="sil-discover-meta">
                        {activeTriageItem.articles.map(article => (
                          <a key={article.id} href={article.url} target="_blank" rel="noreferrer" className="sil-source-chip">
                            {article.sourceName} <ArrowUpRight size={11}/>
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="sil-triage-actions">
                      <button
                        type="button"
                        className="sil-button sil-button-primary sil-button-small"
                        onClick={() => {
                          if (activeBriefPayload && !isBriefOpen) {
                            setSignalResearchError('');
                            setOpenSignalBriefIds(current => ({ ...current, [primaryId]: true }));
                          } else {
                            researchSignal(activeTriageItem.primary.raw, Boolean(activeBriefPayload));
                          }
                        }}
                        disabled={isResearchingThis}
                      >
                        <Sparkles size={14}/> {isResearchingThis ? 'Generating AI Brief…' : isBriefOpen ? 'Refresh AI Brief' : 'AI Brief'}
                      </button>
                      <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => promoteTriageGroup(activeTriageItem)}>
                        <Plus size={14}/> {activeTriageItem.company ? 'Open Company Profile' : 'Track Signal'}
                      </button>
                      <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => linkToExistingRadar(activeTriageItem)}>
                        <Link2 size={14}/> Find in Explore
                      </button>
                      <button type="button" className="sil-button sil-button-quiet sil-button-small sil-triage-dismiss" onClick={() => dismissTriageGroup(activeTriageItem)}>
                        Dismiss
                      </button>
                    </div>

                    {signalResearchError && (
                      <div className="sil-triage-inline-error" role="alert">
                        <CircleAlert size={14}/>
                        <span>{signalResearchError}</span>
                      </div>
                    )}

                    {isBriefOpen && activeBriefPayload && (
                      <section className="sil-signal-ai-brief" aria-label="AI generated research brief">
                        <div className="sil-signal-ai-brief-head">
                          <div>
                            <span className="sil-ls-thesis-pill"><Sparkles size={11}/> AI Research Brief</span>
                            <h4>{cleanText(briefReport.company_name || activeBriefPayload.company_name || detailCompanyTitle || 'Company Brief')}</h4>
                            <div className="sil-discover-meta">
                              {cleanText(briefReport.mandate_fit, '') && <span className="sil-thesis-tag">{cleanText(briefReport.mandate_fit)}</span>}
                              {cleanText(briefReport.ai_category, '') && <span>{cleanText(briefReport.ai_category)}</span>}
                              {cleanText(briefReport.stage, '') && <span>{cleanText(briefReport.stage)}</span>}
                              <span>{briefCitations.length} cited {briefCitations.length === 1 ? 'source' : 'sources'}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="sil-icon-button"
                            aria-label="Close AI Brief"
                            onClick={() => setOpenSignalBriefIds(current => ({ ...current, [primaryId]: false }))}
                          >
                            <X size={14}/>
                          </button>
                        </div>

                        <div className="sil-signal-ai-brief-section">
                          <b>Investment Thesis</b>
                          <p>{cleanText(briefReport.investment_thesis || briefReport.description, 'No thesis narrative returned.')}</p>
                        </div>

                        <div className="sil-signal-ai-brief-grid">
                          <div><b>Product &amp; Problem</b><p>{cleanText(briefReport.product_and_problem, 'Not established in public sources.')}</p></div>
                          <div><b>Traction &amp; Adoption</b><p>{cleanText(briefReport.traction_summary, 'Not publicly disclosed.')}</p></div>
                          <div><b>Funding Context</b><p>{cleanText(briefReport.funding_summary, 'Not publicly disclosed.')}</p></div>
                          <div><b>Market Opportunity</b><p>{cleanText(briefReport.market_opportunity, 'Not assessed.')}</p></div>
                        </div>

                        {briefRisks.length > 0 && (
                          <div className="sil-signal-ai-brief-section">
                            <b>Key Risks</b>
                            <ul>{briefRisks.map((risk, idx) => <li key={idx}>{risk}</li>)}</ul>
                          </div>
                        )}

                        {briefQuestions.length > 0 && (
                          <div className="sil-signal-ai-brief-section">
                            <b>Founder Diligence Questions</b>
                            <ol>{briefQuestions.map((q, idx) => <li key={idx}>{q}</li>)}</ol>
                          </div>
                        )}

                        {briefCitations.length > 0 && (
                          <div className="sil-triage-sources-row">
                            <span className="sil-triage-sources-label">Cited Sources</span>
                            <div className="sil-discover-meta">
                              {briefCitations.slice(0, 6).map((citation, idx) => (
                                <a key={String(citation.url)} href={String(citation.url)} target="_blank" rel="noreferrer" className="sil-source-chip">
                                  {cleanText(citation.title, `Source ${idx + 1}`).slice(0, 40)} <ArrowUpRight size={10}/>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    )}
                  </aside>
                );
              })()}
            </div>}
          </>}

          {discoverTab === 'reading' && <div className="sil-reading-grid">
            {marketReading.map(item => (
              <article className="sil-reading-card" key={String(item.id)}>
                <div className="sil-discover-meta">
                  <span>{cleanText(item.source_name)}</span>
                  <span>{formatDate(item.published_at || item.discovered_at)}</span>
                </div>
                <h3>{decodeHeadlineText(cleanText(item.article_title))}</h3>
                <p>{decodeHeadlineText(cleanText(item.article_snippet, 'Ecosystem commentary and sector briefing.'))}</p>
                {typeof item.article_url === 'string' && item.article_url.startsWith('http') && (
                  <a href={item.article_url} target="_blank" rel="noreferrer" className="sil-source-link">
                    Read piece <ArrowUpRight size={13}/>
                  </a>
                )}
              </article>
            ))}
          </div>}

          {discoverTab === 'trends' && <div className="sil-trend-list">
            {trends.map(trend => (
              <article className="sil-trend-row" key={String(trend.id)}>
                <div className="sil-trend-icon"><TrendingUp size={17}/></div>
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
                      Open source <ArrowUpRight size={13}/>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>}
        </>}

        {/* SCREEN 3: EXPLORE — VETTED STARTUPS WITH UNIQUE SIGNALS & RISKS */}
        {view === 'radar' && <>
          <div className="sil-page-heading">
            <div>
              <h1>Explore</h1>
              <p>Vetted High &amp; Medium confidence AI startups with company-specific timing catalysts and diligence risks.</p>
            </div>
            <button type="button" className="sil-button sil-button-secondary" onClick={exportRadarCsv}>
              Export CSV
            </button>
          </div>

          <section className="sil-radar-toolbar-compact" aria-label="Explore filters">
            <div className="sil-radar-search-compact">
              <Search size={14}/>
              <input
                aria-label="Search companies"
                placeholder="Search companies or thesis…"
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={13}/></button>}
            </div>

            <select aria-label="Stage" className="sil-compact-select" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
              <option value="">Stage: All</option>
              <option value="Pre">Pre-seed</option>
              <option value="Seed">Seed</option>
              <option value="Series A">Series A</option>
              <option value="Series B">Series B</option>
            </select>

            <select aria-label="City" className="sil-compact-select" value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
              <option value="">City: All</option>
              {radarCities.map(city => <option key={city} value={city}>{city}</option>)}
            </select>

            <select aria-label="AI category" className="sil-compact-select" value={aiCategoryFilter} onChange={e => setAiCategoryFilter(e.target.value)}>
              <option value="">AI Focus: All</option>
              {aiCategoryOptions.map(category => <option key={category} value={category}>{category}</option>) }
            </select>

            <select aria-label="Thesis Fit" className="sil-compact-select" value={fitFilter} onChange={e => setFitFilter(e.target.value)}>
              <option value="">Thesis Fit: All</option>
              <option value="Core AI">Core AI</option>
              <option value="AI-Adjacent">AI-Adjacent</option>
              <option value="Outside Mandate">Outside Mandate</option>
            </select>

            <select aria-label="Decision filter" className="sil-compact-select" value={nextStepFilter} onChange={e => setNextStepFilter(e.target.value)}>
              <option value="">Decision: All</option>
              <option value="Meet">Meet</option>
              <option value="Watch">Watch</option>
              <option value="Pass">Pass</option>
              <option value="New">New</option>
            </select>

            <select aria-label="Sort by" className="sil-compact-select" value={sortMode} onChange={e => setSortMode(e.target.value)}>
              <option value="signal">Sort: Conviction</option>
              <option value="recent">Sort: Latest</option>
              <option value="name">Sort: A–Z</option>
            </select>

            <div className="sil-save-view-inline">
              {savedViews.length > 0 && (
                <select aria-label="Saved views" className="sil-compact-select" value={selectedSavedView} onChange={e => applyRadarView(e.target.value)}>
                  <option value="">Saved ({savedViews.length})</option>
                  {savedViews.map((item, idx) => <option key={item.name + idx} value={item.name}>{item.name}</option>)}
                </select>
              )}
              <input value={savedViewName} onChange={e => setSavedViewName(e.target.value)} placeholder="Save view…"/>
              <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={saveRadarView}>
                <Bookmark size={12}/> Save
              </button>
              {(query || fitFilter || aiCategoryFilter || stageFilter || cityFilter || nextStepFilter) && (
                <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={clearRadarFilters}>Clear</button>
              )}
            </div>
          </section>

          <div className="sil-table-summary">
            <span>Showing <b>{filteredCompanies.length.toLocaleString('en-IN')}</b> of <b>{aiCompanies.length.toLocaleString('en-IN')}</b> vetted AI startups (low-confidence stubs excluded)</span>
          </div>

          {loading && <div className="sil-empty">Loading vetted company profiles…</div>}
          {!loading && filteredCompanies.length === 0 && <div className="sil-empty-card">
            <div>
              <b>No companies match these filters</b>
              <p>Reset active filters to inspect all vetted startups.</p>
            </div>
            <button type="button" className="sil-button sil-button-secondary" onClick={clearRadarFilters}>Reset filters</button>
          </div>}

          {!loading && filteredCompanies.length > 0 && <div className="sil-radar-table-wrap">
            <div className="sil-radar-mobile-list">
              {filteredCompanies.map(company => {
                const dec = humanDecision(effectiveDecisions.get(String(company.id))?.decision);
                const sig = latestSignalFor(company);
                return (
                  <button type="button" className="sil-radar-mobile-card" key={'m-' + String(company.id)} onClick={() => openCompany(company)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <b style={{ fontSize: '14px' }}>{cleanText(company.name)}</b>
                      <span className={'sil-decision-pill ' + dec.toLowerCase()}>{dec}</span>
                    </div>
                    <small style={{ color: 'var(--text-2)', fontSize: '12px' }}>{radarProductLine(company)}</small>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-2)' }}>
                      <span>{formatStageFunding(company)}</span>
                      <span>·</span>
                      <span>{formatHqPill(company.headquarters)}</span>
                      <span>·</span>
                      <span>{deriveAICategory(company)}</span>
                    </div>
                    <small style={{ color: 'var(--text)', fontSize: '11px' }}>Why now: {deriveWhyNow(company, sig)}</small>
                    <small style={{ color: 'var(--pass)', fontSize: '11px' }}>Risk: {deriveKeyRisk(company)}</small>
                  </button>
                );
              })}
            </div>

            <table className="sil-radar-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Stage &amp; Funding</th>
                  <th>HQ</th>
                  <th>Why Now / Catalyst</th>
                  <th>Key Risk</th>
                  <th>Thesis Theme</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompanies.map(company => {
                  const id = String(company.id || '');
                  const decision = humanDecision(effectiveDecisions.get(id)?.decision);
                  const sig = latestSignalFor(company);
                  return (
                    <tr key={id} onClick={() => openCompany(company)} tabIndex={0} onKeyDown={event => { if (event.key === 'Enter') openCompany(company); }}>
                      <td>
                        <div className="sil-table-company">
                          <span className="sil-company-avatar">{String(company.name || '?').trim().slice(0, 1).toUpperCase()}</span>
                          <span>
                            <b>{cleanText(company.name)}</b>
                            <small>{radarProductLine(company)}</small>
                          </span>
                        </div>
                      </td>
                      <td><span className="sil-stage-funding">{formatStageFunding(company)}</span></td>
                      <td><span className="sil-hq-pill">{formatHqPill(company.headquarters)}</span></td>
                      <td><span className="sil-cell-signal" title={deriveWhyNow(company, sig)}>{deriveWhyNow(company, sig)}</span></td>
                      <td><span className="sil-cell-risk" title={deriveKeyRisk(company)}>{deriveKeyRisk(company)}</span></td>
                      <td><span className="sil-thesis-tag">{deriveAICategory(company)}</span></td>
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>}
        </>}

        {/* SCREEN 4: MY RESEARCH — PARTNER IC & DEAL MEMO WORKBENCH */}
        {view === 'shortlist' && <>
          <div className="sil-page-heading">
            <div>
              <h1>My Research &amp; IC Pipeline</h1>
              <p>Curated early-stage conviction board with open diligence questions, next steps, and one-click partner memo export.</p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="sil-button sil-button-primary" onClick={copyWeeklyPartnerMemo}>
                <Copy size={14}/> Copy Weekly Partner Memo
              </button>
              <button type="button" className="sil-button sil-button-secondary" onClick={() => setView('radar')}>
                Add from Explore <Plus size={14}/>
              </button>
            </div>
          </div>

          <section className="sil-ic-strip" aria-label="IC conviction summary">
            <div className="sil-ic-stat meet">
              <span>MEET · PRIORITY PARTNER CALLS</span>
              <b>{meetCount}</b>
              <small>Consumer Fintech AI, Telephony Habit, Bharat AI</small>
            </div>
            <div className="sil-ic-stat watch">
              <span>WATCH · TRACKING MILESTONES</span>
              <b>{watchCount}</b>
              <small>Cohort retention, COGS &amp; margin validation</small>
            </div>
            <div className="sil-ic-stat pass">
              <span>PASS · MANDATE / RISK FILTER</span>
              <b>{passCount}</b>
              <small>Hardware economics &amp; unverified loop risk</small>
            </div>
          </section>

          <div className="sil-ic-controls">
            <div className="sil-ic-pills" role="group" aria-label="Filter conviction lanes">
              {[
                { key: 'all', label: `All (${effectiveDecisionsList.length})` },
                { key: 'recommended_for_diligence', label: `Meet (${meetCount})` },
                { key: 'watchlist', label: `Watch (${watchCount})` },
                { key: 'passed', label: `Pass (${passCount})` },
              ].map(tab => (
                <button
                  type="button"
                  key={tab.key}
                  className={researchFilter === tab.key ? 'active' : ''}
                  onClick={() => setResearchFilter(tab.key as typeof researchFilter)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="sil-radar-search-compact" style={{ minWidth: '220px' }}>
              <Search size={14}/>
              <input
                aria-label="Filter saved research"
                placeholder="Filter saved startups…"
                value={researchQuery}
                onChange={e => setResearchQuery(e.target.value)}
              />
              {researchQuery && <button type="button" onClick={() => setResearchQuery('')} aria-label="Clear filter"><X size={13}/></button>}
            </div>
          </div>

          <div className={'sil-shortlist-columns' + (researchFilter !== 'all' ? ' single' : '')}>
            {[
              { key: 'recommended_for_diligence', label: 'Meet', description: 'Prioritise partner & founder calls.' },
              { key: 'watchlist', label: 'Watch', description: 'Track traction & product milestones.' },
              { key: 'passed', label: 'Pass', description: 'Out of mandate or thesis risks.' },
            ]
              .filter(col => researchFilter === 'all' || col.key === researchFilter)
              .map(column => {
              const needle = researchQuery.trim().toLowerCase();
              const items = effectiveDecisionsList.filter(item => {
                if (item.decision !== column.key) return false;
                if (!needle) return true;
                const company = companies.find(c => String(c.id) === String(item.startup_id)) || ('startups' in item ? asRow(item.startups) : {});
                const hay = (String(company.name || '') + ' ' + String(item.rationale || '') + ' ' + deriveAICategory(company)).toLowerCase();
                return hay.includes(needle);
              });
              return (
                <section className={'sil-shortlist-column ' + column.label.toLowerCase()} key={column.key}>
                  <div className="sil-shortlist-column-head">
                    <div><h2>{column.label}</h2><p>{column.description}</p></div>
                    <b>{items.length}</b>
                  </div>
                  {items.length === 0 && <div className="sil-empty">No companies match in {column.label}.</div>}
                  {items.map(item => {
                    const company = companies.find(c => String(c.id) === String(item.startup_id)) || ('startups' in item ? asRow(item.startups) : {});
                    const name = cleanText(company.name);
                    const seed = CURATED_STARTER_DECISIONS.find(s => s.id === String(item.startup_id));
                    const openQuestion = seed?.question || deriveFounderQuestions(company, {})[0];
                    const nextStep = seed?.nextStep || cleanText(company.next_milestone, 'Define the next evidence milestone.');
                    return (
                      <article className="sil-shortlist-card" key={String(item.startup_id)}>
                        <div className="sil-shortlist-card-meta">
                          <span className="sil-stage-badge">{formatStageFunding(company)}</span>
                          <span className="sil-thesis-tag">{deriveAICategory(company)}</span>
                          <span className="sil-hq-pill">{formatHqPill(company.headquarters)}</span>
                        </div>
                        <h3>{name}</h3>
                        <div className="sil-shortlist-block">
                          <b>Conviction Rationale</b>
                          <p>{cleanText(item.rationale || seed?.rationale || company.why_interesting, 'Rationale requires review.')}</p>
                        </div>
                        <div className="sil-shortlist-block">
                          <b>#1 Diligence Question</b>
                          <p>{openQuestion}</p>
                        </div>
                        <div className="sil-shortlist-block">
                          <b>Next Step</b>
                          <p>{nextStep}</p>
                        </div>
                        <div className="sil-card-move-row" aria-label={`Move ${name}`}>
                          <span>Move:</span>
                          {column.key !== 'recommended_for_diligence' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(String(item.startup_id), 'recommended_for_diligence', String(item.rationale || seed?.rationale || ''))}>Meet</button>}
                          {column.key !== 'watchlist' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(String(item.startup_id), 'watchlist', String(item.rationale || seed?.rationale || ''))}>Watch</button>}
                          {column.key !== 'passed' && <button type="button" disabled={savingDecision} onClick={() => saveDecision(String(item.startup_id), 'passed', String(item.rationale || seed?.rationale || ''))}>Pass</button>}
                        </div>
                        <div className="sil-shortlist-card-actions">
                          <button type="button" className="sil-text-link" onClick={() => openCompany(company)}>
                            Inspect Brief <ArrowRight size={13}/>
                          </button>
                          <button
                            type="button"
                            className="sil-remove-link"
                            onClick={() => saveDecision(String(item.startup_id), 'removed')}
                            disabled={savingDecision}
                          >
                            Remove
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </>}

        {/* SCREEN 5: STARTUP GRAVEYARD — INSTITUTIONAL MEMORY */}
        {view === 'graveyard' && <>
          <div className="sil-page-heading">
            <div>
              <h1>Startup Graveyard</h1>
              <p>Documented Indian shutdowns and pivots, capturing funding history and key failure lessons.</p>
            </div>
            <span className="sil-section-count">
              {graveyardSectorFilter === 'all'
                ? `${graveyard.length} sourced cases`
                : `${filteredGraveyard.length} of ${graveyard.length} cases`}
            </span>
          </div>

          <div className="sil-graveyard-controls">
            <div className="sil-ic-pills" role="group" aria-label="Filter graveyard startups by sector">
              {([
                { key: 'all', label: 'All' },
                { key: 'Consumer', label: 'Consumer' },
                { key: 'Enterprise & AI', label: 'Enterprise & AI' },
                { key: 'Commerce', label: 'Commerce' },
                { key: 'Healthtech', label: 'Healthtech' },
                { key: 'Mobility & Agri', label: 'Mobility & Agri' },
              ] as const).map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  className={graveyardSectorFilter === opt.key ? 'active' : ''}
                  onClick={() => setGraveyardSectorFilter(opt.key)}
                >
                  {opt.label} ({graveyardCounts[opt.key]})
                </button>
              ))}
            </div>
          </div>

          <div className="sil-graveyard-grid">
            {filteredGraveyard.map(item => {
              const similar = companies.filter(c => c.sector && c.sector === item.sector).slice(0, 3);
              const links = splitGraveyardUrls(item.evidence_urls);
              return (
                <article className="sil-graveyard-card" key={String(item.id)}>
                  <div className="sil-card-topline">
                    <span className="sil-thesis-tag">{cleanText(item.sector)}</span>
                    <span className="sil-decision-pill pass">{cleanText(item.outcome || item.closure_status)}</span>
                  </div>
                  <div>
                    <h3>{cleanText(item.company_name)}</h3>
                    <p style={{ marginTop: '4px' }}>{cleanText(item.original_product)}</p>
                  </div>

                  <div className="sil-graveyard-facts">
                    <span>Total Funding<b>{cleanText(item.total_funding, 'Undisclosed')}</b></span>
                    <span>Last Stage<b>{cleanText(item.last_known_stage, 'Undisclosed')}</b></span>
                    <span>Years<b>{cleanText(item.founded_year)}–{cleanText(item.shutdown_or_pivot_year)}</b></span>
                    <span>Peak Investors<b>{cleanText(item.peak_investors, 'Undisclosed')}</b></span>
                  </div>

                  <div>
                    <b style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)' }}>What happened</b>
                    <p style={{ marginTop: '3px', color: 'var(--text-2)' }}>{cleanText(item.reason || item.documented_failure_factors)}</p>
                  </div>

                  {links.length > 0 && <div className="sil-graveyard-sources">
                    <b>Sources</b>
                    {links.slice(0, 4).map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noreferrer">Source {idx + 1} <ArrowUpRight size={11}/></a>
                    ))}
                  </div>}

                  {similar.length > 0 && <div className="sil-similar-links">
                    <b>Compare in Radar</b>
                    {similar.map(company => (
                      <button type="button" key={String(company.id)} onClick={() => openCompany(company)}>
                        {cleanText(company.name)} <ArrowUpRight size={11}/>
                      </button>
                    ))}
                  </div>}
                </article>
              );
            })}
          </div>
        </>}
      </main>
    </div>

    {/* SIGNATURE SLIDE-OVER COMPANY DRAWER */}
    {selectedCompany && <div className="sil-overlay" onClick={closeCompany}>
      <aside className="sil-company-drawer" role="dialog" aria-modal="true" aria-label="Company investment profile" onClick={event => event.stopPropagation()}>
        <div className="sil-drawer-header">
          <div>
            <div className="sil-discover-meta">
              <span className="sil-stage-badge">{formatStageFunding(companyRecord)}</span>
              <span className="sil-hq-pill">{formatHqPill(companyRecord.headquarters)}</span>
              <span>{cleanText(companyRecord.sector)}</span>
              <span>{cleanText(companyRecord.mandate_fit)}</span>
            </div>
            <h2>{cleanText(companyRecord.name)}</h2>
            <p>{cleanText(companyRecord.description)}</p>
          </div>
          <button type="button" className="sil-icon-button" onClick={closeCompany} aria-label="Close company profile"><X size={18}/></button>
        </div>

        <div className="sil-drawer-action-row">
          <button
            type="button"
            className="sil-button sil-button-primary"
            onClick={() => saveDecision(selectedCompanyId, 'recommended_for_diligence', decisionRationale || String(reportContent.decision_reason || ''))}
            disabled={savingDecision}
          >
            <CheckCircle2 size={14}/> Move to Shortlist (Meet)
          </button>
          <button
            type="button"
            className="sil-button sil-button-secondary"
            onClick={() => saveDecision(selectedCompanyId, 'watchlist', decisionRationale || String(reportContent.decision_reason || ''))}
            disabled={savingDecision}
          >
            Watch
          </button>
          <button
            type="button"
            className="sil-button sil-button-quiet"
            onClick={() => saveDecision(selectedCompanyId, 'passed', decisionRationale || String(reportContent.decision_reason || ''))}
            disabled={savingDecision}
          >
            Pass
          </button>
          <button
            type="button"
            className="sil-button sil-button-secondary"
            onClick={() => copyPartnerBrief(companyRecord, reportContent, drawerWarning)}
          >
            <Copy size={14}/> Copy Partner Brief
          </button>
          {typeof companyRecord.website === 'string' && companyRecord.website.startsWith('http') && (
            <a href={companyRecord.website} target="_blank" rel="noreferrer" className="sil-source-link">
              Website <ExternalLink size={12}/>
            </a>
          )}
        </div>

        {!loadingCompany && <>
          <div className="sil-drawer-card">
            <h3>Investment Thesis (3-Bullet Brief)</h3>
            <ul className="sil-thesis-bullets">
              <li><b>Problem</b><span>{drawerThesis[0]}</span></li>
              <li><b>Wedge</b><span>{drawerThesis[1]}</span></li>
              <li><b>Moat</b><span>{drawerThesis[2]}</span></li>
            </ul>
          </div>

          <section className="sil-company-intelligence">
            <div className="sil-company-intelligence-heading">
              <h3>Product, Customer &amp; Go-to-Market</h3>
              <span>Company-level operating context</span>
            </div>
            <div className="sil-company-facts-grid">
              <article><b>Product &amp; problem</b><p>{cleanText(companyRecord.product_and_problem || companyRecord.description, 'Not documented in the current profile.')}</p></article>
              <article><b>Target customer</b><p>{cleanText(companyRecord.target_customer, 'Not documented in the current profile.')}</p></article>
              <article><b>Business model</b><p>{cleanText(companyRecord.business_model, 'Pricing and monetisation not yet verified.')}</p></article>
              <article><b>Distribution</b><p>{cleanText(companyRecord.distribution_strategy, 'Distribution strategy not yet documented.')}</p></article>
              <article><b>Competitive landscape</b><p>{cleanText(companyRecord.competitors, 'Competitor set not yet documented.')}</p></article>
              <article><b>Key risks</b><p>{cleanText(companyRecord.key_investment_risks || companyRecord.key_risks, 'Key risks require further diligence.')}</p></article>
            </div>
          </section>

          <div className="sil-drawer-card">
            <h3>Founder Diligence Questions</h3>
            <ol className="sil-question-list">
              {drawerQuestions.map((qText, idx) => <li key={idx}>{qText}</li>)}
            </ol>
          </div>

          {drawerWarning && <div className="sil-graveyard-warning">
            <div className="sil-graveyard-warning-head">
              <b>Graveyard Screening Check · Similar Pattern to {drawerWarning.companyName}</b>
              <button
                type="button"
                className="sil-text-link"
                onClick={() => { closeCompany(); setView('graveyard'); }}
              >
                View case <ArrowRight size={12}/>
              </button>
            </div>
            <p>{drawerWarning.rule}</p>
          </div>}

          <div className="sil-profile-grid">
            <section>
              <h3>Traction Evidence</h3>
              <p>{cleanText(reportContent.traction || companyRecord.traction_signals, 'No structured traction narrative is documented yet.')}</p>
              <div className="sil-traction-status-line">
                <span><b>{verifiedTractionMetrics.length}</b> verified metrics</span>
                <span><b>{candidateTractionMetrics.length}</b> claims awaiting review</span>
              </div>
              {companyTractionMetrics.length > 0 && <div className="sil-traction-metric-list">
                {companyTractionMetrics.slice(0, 8).map((metric, idx) => {
                  const verified = String(metric.verification_status || '').toLowerCase() === 'verified';
                  const value = metric.metric_value !== null && metric.metric_value !== undefined
                    ? String(metric.metric_value) + (metric.metric_unit ? ' ' + String(metric.metric_unit) : '')
                    : 'Value not normalised';
                  return <article key={String(metric.id || idx)} className="sil-traction-metric">
                    <div><b>{cleanText(metric.metric_name, cleanText(metric.metric_category, 'Traction claim'))}</b><span className={verified ? 'sil-traction-verified' : 'sil-traction-candidate'}>{verified ? 'Verified' : cleanText(metric.verification_status, 'Candidate')}</span></div>
                    <p>{value}{metric.metric_period ? ' · ' + String(metric.metric_period) : ''}</p>
                    {typeof metric.raw_claim === 'string' && metric.raw_claim && <small>Source claim: “{metric.raw_claim}”</small>}
                    {typeof metric.source_url === 'string' && /^https?:\/\//i.test(metric.source_url) && <a href={metric.source_url} target="_blank" rel="noreferrer">Open evidence source <ExternalLink size={10}/></a>}
                  </article>;
                })}
              </div>}
              {companyTractionMetrics.length === 0 && <small className="sil-traction-empty">No structured traction metrics have been verified for this company. Funding announcements are shown separately below and are not treated as traction.</small>}
              <h3 className="sil-funding-subheading">Funding context</h3>
              {formatReportedRound(companyRecord) && (
                <p><b>Latest disclosed round:</b> {formatReportedRound(companyRecord)}</p>
              )}
              {!formatReportedRound(companyRecord) && Number(companyRecord.funding_total_reported_usd) > 0 && (
                <p><b>Historical cumulative funding (Inc42, USD):</b> {String.fromCharCode(36) + Number(companyRecord.funding_total_reported_usd).toLocaleString('en-US')}</p>
              )}
              {typeof companyRecord.funding_investors_reported === 'string' && companyRecord.funding_investors_reported && (
                <p><b>Reported investors:</b> {companyRecord.funding_investors_reported}</p>
              )}
              {typeof companyRecord.funding_data_note === 'string' && companyRecord.funding_data_note && (
                <small>{companyRecord.funding_data_note}</small>
              )}
              {typeof companyRecord.funding_source_url === 'string' && (companyRecord.funding_source_url.startsWith('https://') || companyRecord.funding_source_url.startsWith('http://')) && (
                <p><a href={companyRecord.funding_source_url} target="_blank" rel="noreferrer">Funding source <ExternalLink size={10}/></a></p>
              )}
            </section>
            <section>
              <h3>Founders</h3>
              {companyFounders.length > 0 ? companyFounders.map((founder, idx) => (
                <div className="sil-founder" key={String(founder.id || idx)}>
                  <b>{cleanText(founder.name)}</b>
                  <span>{cleanText(founder.role, 'Founder')}</span>
                  {typeof founder.profile_url === 'string' && /^https?:\/\//i.test(founder.profile_url) && (
                    <a href={founder.profile_url} target="_blank" rel="noreferrer"><Linkedin size={11}/> Public profile</a>
                  )}
                  {typeof founder.public_email === 'string' && founder.public_email.includes('@') && (
                    <a href={`mailto:${founder.public_email}`}>{founder.public_email}</a>
                  )}
                  {typeof founder.contact_url === 'string' && /^https?:\/\//i.test(founder.contact_url) && (
                    <a href={founder.contact_url} target="_blank" rel="noreferrer">Contact route <ExternalLink size={10}/></a>
                  )}
                  {founder.contact_confidence ? <small>Contact source: {cleanText(founder.contact_confidence)}</small> : null}
                </div>
              )) : <p>{cleanText(reportContent.founders || companyRecord.founder_background)}</p>}
            </section>
          </div>

          {companyReport?.status === 'completed' && <section className="sil-research-report-card">
            <div className="sil-research-report-head">
              <div><h3>AI-assisted research brief</h3><p>{reportIsHumanReviewed ? 'Analyst-reviewed report' : 'First-pass research draft · analyst verification required'} · {formatDate(companyReport.created_at)}</p></div>
              <span>{researchCitations.length} cited sources</span>
            </div>
            <p>{cleanText(reportContent.investment_thesis || reportContent.description, 'The report did not return a usable investment thesis.')}</p>
            <div className="sil-research-report-grid">
              <div><b>Market opportunity</b><span>{cleanText(reportContent.market_opportunity, 'Not assessed in this report.')}</span></div>
              <div><b>Funding context</b><span>{cleanText(reportContent.funding_summary, 'Not verified in this report.')}</span></div>
              <div><b>Research confidence</b><span>{cleanText(reportContent.research_confidence, 'Not stated')}</span></div>
              <div><b>Identity resolution</b><span>{cleanText(reportContent.company_identity_status, 'Not stated')}</span></div>
            </div>
            {researchCitations.length > 0 && <div className="sil-research-citation-list">
              {researchCitations.slice(0, 8).map((citation, idx) => <a key={String(citation.url)} href={String(citation.url)} target="_blank" rel="noreferrer">{cleanText(citation.title, `Source ${idx + 1}`)} <ExternalLink size={10}/></a>)}
            </div>}
            <small>AI-generated findings are research leads. Verify material claims against original sources before making an investment decision.</small>
          </section>}

          <label className="sil-rationale-field">
            Partner note ({humanDecision(activeDecision?.decision)})
            <textarea
              value={decisionRationale}
              onChange={event => setDecisionRationale(event.target.value)}
              placeholder="Capture your conviction or key diligence trigger…"
            />
          </label>

          <div className="sil-drawer-card">
            <div className="sil-evidence-heading">
              <div><h3>Claim-Level Evidence ({companyEvidence.length})</h3><p>{highEvidenceCount} high · {mediumEvidenceCount} medium · {unverifiedEvidenceCount} unverified / low · {companyReportedCount} company-reported</p></div>
              <span>{sourcedEvidenceCount} source-linked</span>
            </div>
            {companyEvidence.length === 0 && <p style={{ margin: 0, color: 'var(--text-2)', fontSize: '12px' }}>No source claims linked yet.</p>}
            {companyEvidence.map((item, idx) => (
              <article className="sil-evidence-row" key={String(item.id || idx)}>
                <p>{cleanText(item.claim)}</p>
                <div>
                  <span>{item.company_reported ? 'Company-reported' : cleanText(item.source_type, 'Third-party')}</span>
                  <span>{cleanText(item.confidence, 'Unverified')}</span>
                  <span>Captured {formatDate(item.retrieved_at)}</span>
                </div>
                {typeof item.notes === 'string' && item.notes.trim() && <small className="sil-evidence-note">{item.notes}</small>}
                {typeof item.source_url === 'string' && /^https?:\/\//i.test(item.source_url) && (
                  <a href={item.source_url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={11}/></a>
                )}
              </article>
            ))}
          </div>

          <section className="sil-analyst-editor-entry">
            <div>
              <b>Analyst Review</b>
              <p>Publish an evidence-backed report with verified score dimensions.</p>
            </div>
            <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => session ? openEditor() : setSigninOpen(true)}>
              <FileText size={13}/> {session ? 'Write report' : 'Analyst sign in'}
            </button>
          </section>

          {editorOpen && editor && <form className="sil-editor-panel" onSubmit={publishManualReport}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Publish Analyst Report</h3>
              <button type="button" className="sil-icon-button" onClick={() => setEditorOpen(false)}><X size={16}/></button>
            </div>
            <label>One-line summary<textarea rows={2} value={editor.oneLiner} onChange={e => updateEditor('oneLiner', e.target.value)}/></label>
            <div className="sil-editor-two-col">
              <label>Decision<select required value={editor.recommendation} onChange={e => updateEditor('recommendation', e.target.value as ManualEditor['recommendation'])}><option value="">Select a decision</option><option>Meet</option><option>Watch</option><option>Pass</option></select></label>
              <label>Confidence<select value={editor.confidence} onChange={e => updateEditor('confidence', e.target.value as ManualEditor['confidence'])}><option>High</option><option>Medium</option><option>Low</option><option>Insufficient</option></select></label>
            </div>
            <label>Decision rationale<textarea required rows={2} value={editor.decisionReason} onChange={e => updateEditor('decisionReason', e.target.value)}/></label>
            <label>Why now<textarea rows={2} value={editor.whyNow} onChange={e => updateEditor('whyNow', e.target.value)}/></label>
            <label>Biggest risk<textarea rows={2} value={editor.biggestRisk} onChange={e => updateEditor('biggestRisk', e.target.value)}/></label>
            <label>Questions for founder<textarea rows={2} value={editor.founderQuestions} onChange={e => updateEditor('founderQuestions', e.target.value)} placeholder="One question per line"/></label>
            {editor.scores.map((line, index) => (
              <div className="sil-editor-score-line" key={line.key}>
                <div><b>{line.label}</b><span style={{ display: 'block', fontSize: '10px', color: 'var(--text-2)' }}>Weight {line.weight}</span></div>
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

    {toast && <div className="sil-toast" role="status"><Check size={14}/> {toast}</div>}
  </div>;
}
