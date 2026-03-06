"use client";

import { BenchmarkRun, MODELS } from "@/lib/types";

interface Props {
  runs: BenchmarkRun[];
}

function fmt(ms: number) {
  return ms > 0 ? `${(ms / 1000).toFixed(2)}s` : "—";
}

function exportCsv(runs: BenchmarkRun[]) {
  const headers = ["Model", "Language Pair", "Median TTFB (ms)", "Median Latency (ms)", "p95 Latency (ms)", "Tokens/sec", "Error Rate"];
  const rows = runs.map((r) => [
    r.results[0]?.modelDisplayName ?? r.modelId,
    r.languagePair,
    r.medianTtfb.toFixed(0),
    r.medianLatency.toFixed(0),
    r.p95Latency.toFixed(0),
    r.medianTokensPerSec.toString(),
    `${(r.errorRate * 100).toFixed(0)}%`,
  ]);
  const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `latency-benchmark-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ResultsTable({ runs }: Props) {
  if (runs.length === 0) return null;

  const successful = runs.filter((r) => r.medianLatency > 0);
  const bestTtfb = successful.length > 0 ? Math.min(...successful.map((r) => r.medianTtfb)) : null;
  const bestLatency = successful.length > 0 ? Math.min(...successful.map((r) => r.medianLatency)) : null;
  const bestTps = successful.length > 0 ? Math.max(...successful.map((r) => r.medianTokensPerSec)) : null;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-gray-400 text-xs uppercase tracking-wider">
              <th className="text-left px-4 py-3">Model</th>
              <th className="text-right px-4 py-3">Median TTFB</th>
              <th className="text-right px-4 py-3">Median Latency</th>
              <th className="text-right px-4 py-3">p95 Latency</th>
              <th className="text-right px-4 py-3">Tokens/sec</th>
              <th className="text-right px-4 py-3">Error Rate</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run, i) => {
              const modelConfig = MODELS.find((m) => m.modelId === run.modelId);
              const isBestTtfb = bestTtfb !== null && run.medianTtfb === bestTtfb && run.medianTtfb > 0;
              const isBestLatency = bestLatency !== null && run.medianLatency === bestLatency && run.medianLatency > 0;
              const isBestTps = bestTps !== null && run.medianTokensPerSec === bestTps && run.medianTokensPerSec > 0;

              return (
                <tr key={run.id} className={`border-b border-gray-50 ${i % 2 === 0 ? "bg-gray-50/50" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: modelConfig?.color ?? "#888" }} />
                      <span className="text-gray-800 font-medium">{run.results[0]?.modelDisplayName ?? run.modelId}</span>
                      <span className="text-gray-400 text-xs">{run.languagePair}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span className={isBestTtfb ? "text-emerald-600 font-semibold" : "text-gray-600"}>{fmt(run.medianTtfb)}</span>
                    {isBestTtfb && <span className="ml-1.5 text-xs bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-full">best</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span className={isBestLatency ? "text-emerald-600 font-semibold" : "text-gray-600"}>{fmt(run.medianLatency)}</span>
                    {isBestLatency && <span className="ml-1.5 text-xs bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-full">best</span>}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 font-mono">{fmt(run.p95Latency)}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span className={isBestTps ? "text-blue-600 font-semibold" : "text-gray-600"}>{run.medianTokensPerSec > 0 ? run.medianTokensPerSec : "—"}</span>
                    {isBestTps && <span className="ml-1.5 text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full">fastest</span>}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <span className={run.errorRate > 0 ? "text-red-500" : "text-emerald-600"}>
                      {`${(run.errorRate * 100).toFixed(0)}%`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => exportCsv(runs)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300 text-xs font-medium transition-all"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export CSV
        </button>
      </div>
    </div>
  );
}
