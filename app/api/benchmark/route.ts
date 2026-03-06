import { NextRequest } from "next/server";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  MODELS,
  BenchmarkResult,
  BenchmarkRun,
  ModelProvider,
} from "@/lib/types";
import { median, percentile } from "@/lib/stats";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const genai = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY ?? "");

function buildPrompt(sourceText: string, targetLanguage: string, targetCode: string): string {
  return `You are a professional interpreter. Translate the following text into ${targetLanguage} (${targetCode}). Output ONLY the translation, no explanations or extra text.\n\nText to translate:\n${sourceText}`;
}

async function runOpenAI(
  modelId: string,
  prompt: string
): Promise<{ ttfb_ms: number; total_latency_ms: number; tokens_out: number }> {
  const start = Date.now();
  let ttfb: number | null = null;
  let tokens = 0;
  const stream = await openai.chat.completions.create({
    model: modelId,
    messages: [{ role: "user", content: prompt }],
    stream: true,
  });
  for await (const chunk of stream) {
    if (ttfb === null) ttfb = Date.now() - start;
    const content = chunk.choices[0]?.delta?.content ?? "";
    if (content) tokens += content.split(/\s+/).filter(Boolean).length;
  }
  const total = Date.now() - start;
  return { ttfb_ms: ttfb ?? total, total_latency_ms: total, tokens_out: tokens };
}

async function runAnthropic(
  modelId: string,
  prompt: string
): Promise<{ ttfb_ms: number; total_latency_ms: number; tokens_out: number }> {
  const start = Date.now();
  let ttfb: number | null = null;
  let tokens = 0;
  const stream = await anthropic.messages.stream({
    model: modelId,
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });
  for await (const event of stream) {
    if (ttfb === null && event.type === "content_block_delta") ttfb = Date.now() - start;
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      tokens += event.delta.text.split(/\s+/).filter(Boolean).length;
    }
  }
  const total = Date.now() - start;
  return { ttfb_ms: ttfb ?? total, total_latency_ms: total, tokens_out: tokens };
}

async function runGoogle(
  modelId: string,
  prompt: string
): Promise<{ ttfb_ms: number; total_latency_ms: number; tokens_out: number }> {
  const start = Date.now();
  let ttfb: number | null = null;
  let tokens = 0;
  const model = genai.getGenerativeModel({ model: modelId });
  const result = await model.generateContentStream(prompt);
  for await (const chunk of result.stream) {
    if (ttfb === null) ttfb = Date.now() - start;
    const text = chunk.text();
    if (text) tokens += text.split(/\s+/).filter(Boolean).length;
  }
  const total = Date.now() - start;
  return { ttfb_ms: ttfb ?? total, total_latency_ms: total, tokens_out: tokens };
}

async function runSingleBenchmark(
  modelId: string,
  provider: ModelProvider,
  prompt: string,
  runIndex: number,
  language: string,
  targetLanguage: string
): Promise<BenchmarkResult> {
  const modelConfig = MODELS.find((m) => m.modelId === modelId)!;
  try {
    let metrics: { ttfb_ms: number; total_latency_ms: number; tokens_out: number };
    if (provider === "openai") metrics = await runOpenAI(modelId, prompt);
    else if (provider === "anthropic") metrics = await runAnthropic(modelId, prompt);
    else metrics = await runGoogle(modelId, prompt);

    const duration_sec = metrics.total_latency_ms / 1000;
    return {
      provider,
      model: modelId,
      modelDisplayName: modelConfig.displayName,
      language,
      targetLanguage,
      ttfb_ms: metrics.ttfb_ms,
      total_latency_ms: metrics.total_latency_ms,
      tokens_out: metrics.tokens_out,
      tokens_per_sec: duration_sec > 0 ? Math.round(metrics.tokens_out / duration_sec) : 0,
      error: null,
      runIndex,
    };
  } catch (err) {
    return {
      provider,
      model: modelId,
      modelDisplayName: modelConfig.displayName,
      language,
      targetLanguage,
      ttfb_ms: 0,
      total_latency_ms: 0,
      tokens_out: 0,
      tokens_per_sec: 0,
      error: err instanceof Error ? err.message : String(err),
      runIndex,
    };
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { models: modelIds, languagePair, prompt, runs } = body;
  const promptText = buildPrompt(prompt, languagePair.targetLabel, languagePair.targetCode);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function emit(obj: object) {
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      }

      try {
        await Promise.all(
          modelIds.map(async (modelId: string) => {
            const modelConfig = MODELS.find((m) => m.modelId === modelId);
            if (!modelConfig) return;

            const results: BenchmarkResult[] = [];

            for (let i = 0; i < runs; i++) {
              emit({ type: "progress", modelId, runIndex: i, total: runs });
              const result = await runSingleBenchmark(
                modelId,
                modelConfig.provider,
                promptText,
                i,
                languagePair.label,
                languagePair.targetLabel
              );
              results.push(result);
              emit({ type: "run_done", modelId, runIndex: i, total: runs });
            }

            const successful = results.filter((r) => !r.error);
            const ttfbs = successful.map((r) => r.ttfb_ms);
            const latencies = successful.map((r) => r.total_latency_ms);
            const tps = successful.map((r) => r.tokens_per_sec);

            const run: BenchmarkRun = {
              id: `${modelId}-${languagePair.targetCode}-${Date.now()}`,
              modelId,
              languagePair: `${languagePair.label} → ${languagePair.targetLabel}`,
              results,
              medianTtfb: median(ttfbs),
              medianLatency: median(latencies),
              p95Latency: percentile(latencies, 95),
              medianTokensPerSec: median(tps),
              errorRate: results.filter((r) => r.error).length / results.length,
            };

            emit({ type: "result", run });
          })
        );
      } catch (err) {
        emit({ type: "error", message: String(err) });
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
      "X-Accel-Buffering": "no",
    },
  });
}
