'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
    <div className="rounded-xl border border-[#e7e0d6] bg-white px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-bold text-[#1c1917]">{String(label ?? '')}</p>
      <div className="mt-1.5 space-y-1 tabular-nums">
        {payload.map((entry, index) => (
          <div
            key={`${entry.name ?? 'series'}-${index}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-[#57534e]">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#1c1917]">
              AED {(entry.value ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        ))}
        <div className="border-t border-[#f1ebe2] pt-1 font-bold text-[#7c2d12] flex justify-between gap-4">
          <span>Week Total</span>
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

  return (
    <section className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 border-b border-[#f1ebe2] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1c1917]">
            Post-Festival 80 / 10 / 10 Payout Breakdown
          </h2>
          <p className="text-xs text-[#57534e]">
            Weekly settled revenue for {vendorName} (updates live on runner
            dispatch)
          </p>
        </div>
        <span className="text-xs font-semibold text-[#7c2d12]">
          Currency: AED
        </span>
      </div>

      <div className="mt-4 h-[240px] w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#ede6dc"
              />
              <XAxis
                dataKey="week"
                tick={{ fontSize: 12, fill: '#57534e' }}
                axisLine={{ stroke: '#e7e0d6' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#57534e' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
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
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar
                dataKey="familyAed"
                name="80% Family Payout"
                stackId="split"
                fill="#7c2d12"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="runnerAed"
                name="10% Youth Runner"
                stackId="split"
                fill="#d97706"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="platformAed"
                name="10% Platform"
                stackId="split"
                fill="#a8a29e"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-[#faf6f1] text-xs text-[#57534e]">
            Loading payout breakdown chart...
          </div>
        )}
      </div>
    </section>
  );
}
