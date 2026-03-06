"use client";

import { BenchmarkRun, MODELS } from "@/lib/types";

interface Props {
  history: { languagePair: string; run: BenchmarkRun }[];
}

function latencyColor(ms: number, min: number, max: number): string {
  const ratio = Math.min(1, Math.max(0, (ms - min) / (max - min || 1)));
  if (ratio < 0.5) {
    const g = Math.round(155 + (1 - ratio * 2) * 100);
    return `rgb(34, ${g}, 84)`;
  } else {
    const r = Math.round(180 + (ratio - 0.5) * 2 * 75);
    return `rgb(${r}, 68, 68)`;
  }
}

export default function LanguageHeatmap({ history }: Props) {
  if (history.length === 0) return null;

  const modelIds = [...new Set(history.map((h) => h.run.modelId))];
  const languages = [...new Set(history.map((h) => {
    const parts = h.languagePair.split(" → ");
    return parts[1] ?? h.languagePair;
  }))];

  const grid: Record<string, Record<string, number>> = {};
  for (const entry of history) {
    const lang = entry.languagePair.split(" → ")[1] ?? entry.languagePair;
    if (!grid[entry.run.modelId]) grid[entry.run.modelId] = {};
    grid[entry.run.modelId][lang] = entry.run.medianLatency;
  }

  const allValues = Object.values(grid).flatMap((row) => Object.values(row));
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="text-xs border-collapse">
          <thead>
            <tr>
              <th className="text-left px-3 py-2 text-gray-400 font-medium w-36">Model</th>
              {languages.map((lang) => (
                <th key={lang} className="px-3 py-2 text-gray-400 font-medium text-center min-w-[80px]">
                  {lang}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modelIds.map((modelId) => {
              const modelConfig = MODELS.find((m) => m.modelId === modelId);
              return (
                <tr key={modelId}>
                  <td className="px-3 py-1.5 text-gray-600 font-medium">{modelConfig?.displayName ?? modelId}</td>
                  {languages.map((lang) => {
                    const ms = grid[modelId]?.[lang] ?? 0;
                    const bg = ms > 0 ? latencyColor(ms, min, max) : undefined;
                    return (
                      <td
                        key={lang}
                        className="px-3 py-1.5 text-center rounded font-mono"
                        style={ms > 0 ? { backgroundColor: bg, color: "white" } : { color: "#d1d5db" }}
                      >
                        {ms > 0 ? `${(ms / 1000).toFixed(2)}s` : "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-2 mt-3 text-xs text-gray-400">
        <span className="w-3 h-3 rounded" style={{ backgroundColor: "rgb(34, 255, 84)" }} />
        <span>Fast</span>
        <span className="w-3 h-3 rounded ml-2" style={{ backgroundColor: "rgb(255, 68, 68)" }} />
        <span>Slow</span>
      </div>
    </div>
  );
}
