"use client";

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, BarChart, Bar,
} from "recharts";
import { BenchmarkRun, MODELS } from "@/lib/types";

interface Props {
  runs: BenchmarkRun[];
}

export default function LatencyChart({ runs }: Props) {
  if (runs.length === 0) return null;

  const maxRuns = Math.max(...runs.map((r) => r.results.length));
  const lineData = Array.from({ length: maxRuns }, (_, i) => {
    const point: Record<string, number | string> = { run: i + 1 };
    for (const run of runs) {
      const result = run.results[i];
      if (result && !result.error) point[run.modelId] = result.total_latency_ms;
    }
    return point;
  });

  const barData = runs.map((run) => ({
    name: run.results[0]?.modelDisplayName ?? run.modelId,
    "Median TTFB": Math.round(run.medianTtfb),
    "Median Latency": Math.round(run.medianLatency),
    modelId: run.modelId,
  }));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
          TTFB vs Total Latency (ms)
        </p>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={barData} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 12 }} />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} unit="ms" />
            <Tooltip
              contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", color: "#111" }}
              formatter={(v: number | undefined) => v != null ? `${v}ms` : ""}
            />
            <Legend wrapperStyle={{ color: "#6b7280", fontSize: 12 }} />
            <Bar dataKey="Median TTFB" fill="#93c5fd" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Median Latency" fill="#2563eb" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-4">
          Latency Per Run (ms)
        </p>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={lineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="run"
              tick={{ fill: "#9ca3af", fontSize: 12 }}
              label={{ value: "Run #", position: "insideBottom", offset: -2, fill: "#9ca3af", fontSize: 11 }}
            />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} unit="ms" />
            <Tooltip
              contentStyle={{ backgroundColor: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", color: "#111" }}
              formatter={(v: number | undefined) => v != null ? `${v}ms` : ""}
            />
            <Legend wrapperStyle={{ color: "#6b7280", fontSize: 12 }} />
            {runs.map((run) => {
              const modelConfig = MODELS.find((m) => m.modelId === run.modelId);
              return (
                <Line
                  key={run.modelId}
                  type="monotone"
                  dataKey={run.modelId}
                  name={run.results[0]?.modelDisplayName ?? run.modelId}
                  stroke={modelConfig?.color ?? "#888"}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
