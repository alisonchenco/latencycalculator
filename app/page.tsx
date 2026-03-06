"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import BenchmarkConfig from "@/components/BenchmarkConfig";
import BenchmarkProgress, { ModelProgress } from "@/components/BenchmarkProgress";
import ResultsTable from "@/components/ResultsTable";
import LanguageHeatmap from "@/components/LanguageHeatmap";
import { BenchmarkRun } from "@/lib/types";

const LatencyChart = dynamic(() => import("@/components/LatencyChart"), { ssr: false });

const HISTORY_KEY = "latency-lab-history";

type HistoryEntry = { languagePair: string; run: BenchmarkRun };

export default function Home() {
  const [currentRuns, setCurrentRuns] = useState<BenchmarkRun[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [progress, setProgress] = useState<Record<string, ModelProgress>>({});
  const [isRunning, setIsRunning] = useState(false);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (stored) setHistory(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  // Persist history whenever it changes
  useEffect(() => {
    if (history.length > 0) {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      } catch {
        // ignore quota errors
      }
    }
  }, [history]);

  function handleBenchmarkStart(modelIds: string[]) {
    setCurrentRuns([]);
    const initial: Record<string, ModelProgress> = {};
    for (const id of modelIds) initial[id] = { current: 0, total: 0, done: false };
    setProgress(initial);
  }

  function handleProgress(modelId: string, runIndex: number, total: number) {
    setProgress((prev) => ({
      ...prev,
      [modelId]: { current: runIndex + 1, total, done: false },
    }));
  }

  function handleResult(run: BenchmarkRun) {
    setCurrentRuns((prev) => [...prev, run]);
    setHistory((prev) => {
      const next = [...prev, { languagePair: run.languagePair, run }];
      // Keep at most 200 entries
      return next.slice(-200);
    });
    setProgress((prev) => ({
      ...prev,
      [run.modelId]: { ...prev[run.modelId], done: true },
    }));
  }

  function clearResults() {
    setCurrentRuns([]);
    setHistory([]);
    setProgress({});
    localStorage.removeItem(HISTORY_KEY);
  }

  const hasResults = currentRuns.length > 0;
  const hasHistory = history.length > 0;

  return (
    <div className="min-h-screen bg-[#f0f2f7]">
      {/* Header */}
      <header className="max-w-4xl mx-auto px-6 pt-10 pb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl text-gray-900">
            AI Interpreter <span className="font-bold">Latency Calculator</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Benchmark translation latency across world-class AI models.
          </p>
        </div>
        {(hasResults || hasHistory) && !isRunning && (
          <button
            onClick={clearResults}
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors mt-1"
          >
            Clear all results
          </button>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-6 pb-16 space-y-8">
        {/* Config */}
        <BenchmarkConfig
          onBenchmarkStart={handleBenchmarkStart}
          onProgress={handleProgress}
          onResult={handleResult}
          isRunning={isRunning}
          setIsRunning={setIsRunning}
        />

        {/* Live progress */}
        {isRunning && Object.keys(progress).length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">Running</p>
            <BenchmarkProgress progress={progress} />
          </div>
        )}

        {/* Results */}
        {hasResults && (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-5">
                Results
                {isRunning && (
                  <span className="ml-2 text-blue-500 normal-case font-normal">
                    {currentRuns.length} of {Object.keys(progress).length} complete
                  </span>
                )}
              </p>
              <ResultsTable runs={currentRuns} />
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-5">Charts</p>
              <LatencyChart runs={currentRuns} />
            </div>
          </>
        )}

        {/* Heatmap */}
        {hasHistory && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                Language Heatmap
              </p>
              <span className="text-xs text-gray-400">Run across different languages to fill the grid</span>
            </div>
            <LanguageHeatmap history={history} />
          </div>
        )}
      </main>
    </div>
  );
}
