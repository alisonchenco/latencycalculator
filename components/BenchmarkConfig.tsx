"use client";

import { useState } from "react";
import {
  MODELS,
  LANGUAGES,
  PROMPT_PRESETS,
  LanguagePair,
  BenchmarkRun,
} from "@/lib/types";

interface Props {
  onBenchmarkStart: (modelIds: string[]) => void;
  onProgress: (modelId: string, runIndex: number, total: number) => void;
  onResult: (run: BenchmarkRun) => void;
  isRunning: boolean;
  setIsRunning: (v: boolean) => void;
}

export default function BenchmarkConfig({
  onBenchmarkStart,
  onProgress,
  onResult,
  isRunning,
  setIsRunning,
}: Props) {
  const [selectedModels, setSelectedModels] = useState<string[]>([
    "gpt-4o-mini",
    "claude-haiku-4-5-20251001",
    "gemini-2.0-flash",
  ]);
  const [sourceLang, setSourceLang] = useState(LANGUAGES[0]);
  const [targetLang, setTargetLang] = useState(LANGUAGES[1]);
  const [prompt, setPrompt] = useState(PROMPT_PRESETS[0].text);
  const [runs, setRuns] = useState(5);

  const selectedPair: LanguagePair = {
    code: sourceLang.code,
    label: sourceLang.label,
    targetCode: targetLang.code,
    targetLabel: targetLang.label,
  };

  function swapLanguages() {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  }

  function toggleModel(modelId: string) {
    setSelectedModels((prev) =>
      prev.includes(modelId) ? prev.filter((m) => m !== modelId) : [...prev, modelId]
    );
  }

  async function runBenchmark() {
    if (selectedModels.length === 0) return;
    setIsRunning(true);
    onBenchmarkStart(selectedModels);

    try {
      const res = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          models: selectedModels,
          languagePair: selectedPair,
          prompt,
          runs,
        }),
      });

      if (!res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            if (event.type === "progress" || event.type === "run_done") {
              onProgress(event.modelId, event.runIndex, event.total);
            } else if (event.type === "result") {
              onResult(event.run);
            }
          } catch {
            // skip malformed line
          }
        }
      }
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Model selection */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest text-center mb-4">
          Select Models to Benchmark
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {MODELS.map((m) => {
            const selected = selectedModels.includes(m.modelId);
            return (
              <button
                key={m.modelId}
                onClick={() => toggleModel(m.modelId)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sm font-medium transition-all border-2 ${
                  selected
                    ? "border-blue-600 text-gray-900 shadow-sm"
                    : "border-transparent text-gray-500 hover:border-gray-200"
                }`}
                style={{ boxShadow: selected ? undefined : "0 1px 3px rgba(0,0,0,0.08)" }}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: m.color }}
                />
                {m.displayName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language pair */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest text-center mb-4">
          Language Pair
        </p>
        <div className="flex items-center justify-center gap-3">
          {/* Source dropdown */}
          <div className="relative">
            <select
              value={sourceLang.code}
              onChange={(e) => {
                const lang = LANGUAGES.find((l) => l.code === e.target.value)!;
                if (lang.code === targetLang.code) setTargetLang(sourceLang);
                setSourceLang(lang);
              }}
              className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2.5 pr-9 text-sm font-medium text-gray-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-sm"
            >
              {LANGUAGES.filter((l) => l.code !== targetLang.code).map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Swap */}
          <button
            onClick={swapLanguages}
            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-all shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </button>

          {/* Target dropdown */}
          <div className="relative">
            <select
              value={targetLang.code}
              onChange={(e) => {
                const lang = LANGUAGES.find((l) => l.code === e.target.value)!;
                if (lang.code === sourceLang.code) setSourceLang(targetLang);
                setTargetLang(lang);
              }}
              className="appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2.5 pr-9 text-sm font-medium text-gray-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-sm"
            >
              {LANGUAGES.filter((l) => l.code !== sourceLang.code).map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Prompt */}
      <div>
        {/* Presets */}
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          {PROMPT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => setPrompt(preset.text)}
              className={`px-4 py-1.5 rounded-full text-sm transition-all ${
                prompt === preset.text
                  ? "bg-blue-600 text-white font-medium"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Prompt card */}
        <div className="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            className="w-full resize-none text-sm text-gray-700 leading-relaxed focus:outline-none bg-transparent"
          />
          <div className="flex justify-end items-center gap-1.5 mt-2">
            <span className="text-xs text-gray-400">{prompt.length} characters</span>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          </div>
        </div>
      </div>

      {/* Runs + CTA */}
      <div className="space-y-5">
        <div className="flex items-center justify-center gap-4">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
            Runs per model
          </span>
          <div className="flex items-center gap-1 bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
            {[3, 5, 10].map((n) => (
              <button
                key={n}
                onClick={() => setRuns(n)}
                className={`w-10 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  runs === n
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            onClick={runBenchmark}
            disabled={isRunning || selectedModels.length === 0}
            className="px-12 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-md hover:shadow-lg"
          >
            {isRunning ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Running…
              </span>
            ) : (
              "Start Benchmark"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
