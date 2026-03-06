"use client";

import { MODELS } from "@/lib/types";

export interface ModelProgress {
  current: number;
  total: number;
  done: boolean;
}

interface Props {
  progress: Record<string, ModelProgress>;
}

export default function BenchmarkProgress({ progress }: Props) {
  const entries = Object.entries(progress);
  if (entries.length === 0) return null;

  return (
    <div className="space-y-3">
      {entries.map(([modelId, state]) => {
        const modelConfig = MODELS.find((m) => m.modelId === modelId);
        const displayName = modelConfig?.displayName ?? modelId;
        const color = modelConfig?.color ?? "#2563eb";
        const pct = state.total > 0 ? (state.current / state.total) * 100 : 0;

        return (
          <div key={modelId}>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-sm text-gray-700 font-medium">{displayName}</span>
              </div>
              <span className="text-xs text-gray-400 font-mono">
                {state.done ? (
                  <span className="text-emerald-600">Done</span>
                ) : (
                  `${state.current} / ${state.total} runs`
                )}
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${state.done ? 100 : pct}%`,
                  backgroundColor: state.done ? "#10b981" : color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
