export type ModelProvider = "openai" | "anthropic" | "google";

export interface ModelConfig {
  provider: ModelProvider;
  modelId: string;
  displayName: string;
  color: string;
}

export const MODELS: ModelConfig[] = [
  {
    provider: "openai",
    modelId: "gpt-4o-mini",
    displayName: "GPT-4o mini",
    color: "#10a37f",
  },
  {
    provider: "openai",
    modelId: "gpt-4o",
    displayName: "GPT-4o",
    color: "#1a7f64",
  },
  {
    provider: "anthropic",
    modelId: "claude-haiku-4-5-20251001",
    displayName: "Claude Haiku",
    color: "#d97706",
  },
  {
    provider: "anthropic",
    modelId: "claude-sonnet-4-6",
    displayName: "Claude Sonnet",
    color: "#b45309",
  },
  {
    provider: "google",
    modelId: "gemini-2.0-flash",
    displayName: "Gemini 2.0 Flash",
    color: "#4285f4",
  },
  {
    provider: "google",
    modelId: "gemini-1.5-pro",
    displayName: "Gemini 1.5 Pro",
    color: "#1a73e8",
  },
];

export interface Language {
  code: string;
  label: string;
}

export interface LanguagePair {
  code: string;
  label: string;
  targetCode: string;
  targetLabel: string;
}

export const LANGUAGES: Language[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "ja", label: "Japanese" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "zh", label: "Chinese" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "ko", label: "Korean" },
  { code: "ru", label: "Russian" },
];

export const PROMPT_PRESETS: { label: string; text: string }[] = [
  {
    label: "Conference opening",
    text: "Thank you everyone for joining the conference today. We have an incredible lineup of speakers and I'm excited to share what we've been working on.",
  },
  {
    label: "Medical briefing",
    text: "The patient presents with acute symptoms requiring immediate attention. Please ensure the treatment protocol is followed carefully and document all observations.",
  },
  {
    label: "Legal statement",
    text: "The parties hereby agree to the terms and conditions set forth in this agreement, subject to applicable law and jurisdiction of the competent courts.",
  },
  {
    label: "Technical announcement",
    text: "We are pleased to announce the release of version three of our platform featuring significant performance improvements and new developer tooling.",
  },
  {
    label: "News broadcast",
    text: "Breaking news from the capital where officials have confirmed that negotiations are ongoing and a resolution is expected within the next forty-eight hours.",
  },
];

export interface BenchmarkResult {
  provider: ModelProvider;
  model: string;
  modelDisplayName: string;
  language: string;
  targetLanguage: string;
  ttfb_ms: number;
  total_latency_ms: number;
  tokens_out: number;
  tokens_per_sec: number;
  error: string | null;
  runIndex: number;
}

export interface BenchmarkRun {
  id: string;
  modelId: string;
  languagePair: string;
  results: BenchmarkResult[];
  medianTtfb: number;
  medianLatency: number;
  p95Latency: number;
  medianTokensPerSec: number;
  errorRate: number;
}

export interface BenchmarkRequest {
  models: string[];
  languagePair: LanguagePair;
  prompt: string;
  runs: number;
}

export interface BenchmarkResponse {
  runs: BenchmarkRun[];
}
