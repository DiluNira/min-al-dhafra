'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WeeklyRevenuePoint } from '@/lib/types';

interface RevenueChartProps {
  data: WeeklyRevenuePoint[];
  vendorName: string;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
}

function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const total = payload.reduce((acc, item) => acc + (item.value ?? 0), 0);

  return (
    <div className="rounded-[10px] border border-[#1f1b16]/12 bg-[#fdfbf7] px-3.5 py-2.5 text-xs shadow-sm">
      <p className="font-mono font-medium text-[#1f1b16]">
        {String(label ?? '')}
      </p>
      <div className="mt-1.5 space-y-1 font-mono text-[11px] tabular-nums">
        {payload.map((entry, index) => (
          <div
            key={`${entry.name ?? 'series'}-${index}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-[#5e554a]">
              <span
                className="inline-block h-2 w-2 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-[#1f1b16]">
              AED {(entry.value ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-[#1f1b16]/10 pt-1 font-medium text-[#7c2d12]">
          <span>Week total</span>
          <span>AED {total.toLocaleString('en-US')}</span>
        </div>
      </div>
    </div>
  );
}

export function RevenueChart({ data, vendorName }: RevenueChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const settledTotal = data.reduce(
    (sum, pt) => sum + pt.familyAed + pt.runnerAed + pt.platformAed,
    0
  );
  const settledFamily = data.reduce((sum, pt) => sum + pt.familyAed, 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#1f1b16]/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-medium text-[#1f1b16] sm:text-base">
            AED {settledTotal.toLocaleString('en-US')} settled across 4
            post-festival weeks, with AED{' '}
            {settledFamily.toLocaleString('en-US')} paid to {vendorName}
          </h2>
          <p className="mt-0.5 text-xs text-[#5e554a]">
            Updates automatically as youth runners complete courier-hub drop-offs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#5e554a]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#7c2d12]" />
            80% Family
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#9c8f80]" />
            10% Runner
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#d6cfc4]" />
            10% Ops
          </span>
        </div>
      </div>

      <div className="mt-4 h-[256px] w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height={256}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="rgba(31, 27, 22, 0.08)"
              />
              <XAxis
                dataKey="week"
                tick={{
                  fontSize: 11,
                  fill: '#7b7266',
                  fontFamily: 'var(--font-plex-mono)',
                }}
                axisLine={{ stroke: 'rgba(31, 27, 22, 0.12)' }}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fontSize: 11,
                  fill: '#7b7266',
                  fontFamily: 'var(--font-plex-mono)',
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(31, 27, 22, 0.04)' }}
                content={(props) => (
                  <RevenueTooltip
                    active={props.active}
                    label={props.label}
                    payload={props.payload?.map((entry) => ({
                      name: String(entry.name ?? ''),
                      value: Number(entry.value ?? 0),
                      color: entry.color,
                    }))}
                  />
                )}
              />
              <Bar
                dataKey="familyAed"
                name="80% Family payout"
                stackId="split"
                fill="#7c2d12"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="runnerAed"
                name="10% Youth runner"
                stackId="split"
                fill="#9c8f80"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="platformAed"
                name="10% Platform ops"
                stackId="split"
                fill="#d6cfc4"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-[#f7f4ee] font-mono text-xs text-[#7b7266]">
            Loading ledger chart...
          </div>
        )}
      </div>
    </section>
  );
}
