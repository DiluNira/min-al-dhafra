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
import { useVendorStore } from '@/context/VendorStoreContext';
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
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm shadow-lg">
      <p className="font-semibold text-[var(--ink-primary)]">
        {String(label ?? '')}
      </p>
      <div className="mt-2 space-y-1.5 font-mono text-xs tabular-nums">
        {payload.map((entry, index) => (
          <div
            key={`${entry.name ?? 'series'}-${index}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[var(--ink-primary)]">
              AED {(entry.value ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-[var(--border-hairline)] pt-1.5 font-semibold text-[#8C2D19] dark:text-[#E0A444]">
          <span>Week total</span>
          <span>AED {total.toLocaleString('en-US')}</span>
        </div>
      </div>
    </div>
  );
}

export function RevenueChart({ data, vendorName }: RevenueChartProps) {
  const [mounted, setMounted] = useState(false);
  const { theme } = useVendorStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = theme === 'dark';
  const familyColor = isDark ? '#B8432A' : '#8C2D19';
  const runnerColor = isDark ? '#E0A444' : '#C88A2E';
  const platformColor = isDark ? '#574E46' : '#A89B8C';
  const gridStroke = isDark
    ? 'rgba(224, 164, 68, 0.12)'
    : 'rgba(28, 25, 23, 0.08)';
  const tickColor = isDark ? '#B8AFA6' : '#786D62';

  const settledTotal = data.reduce(
    (sum, pt) => sum + pt.familyAed + pt.runnerAed + pt.platformAed,
    0
  );
  const settledFamily = data.reduce((sum, pt) => sum + pt.familyAed, 0);

  return (
    <section className="heritage-card overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#8C2D19] dark:text-[#E0A444]">
            Weekly Payouts
          </p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-[var(--ink-primary)]">
            AED {settledTotal.toLocaleString('en-US')} total sales
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            AED {settledFamily.toLocaleString('en-US')} would be paid directly to{' '}
            {vendorName} (simulated)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: familyColor }}
            />
            80% Family
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: runnerColor }}
            />
            10% Runner
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: platformColor }}
            />
            10% Platform
          </span>
        </div>
      </div>

      <div className="mt-6 h-[260px] w-full min-w-0">
        {mounted ? (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="week"
                tick={{
                  fontSize: 12,
                  fill: tickColor,
                  fontFamily: 'var(--font-jakarta)',
                }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fontSize: 12,
                  fill: tickColor,
                  fontFamily: 'var(--font-plex-mono)',
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{
                  fill: isDark
                    ? 'rgba(224, 164, 68, 0.06)'
                    : 'rgba(200, 138, 46, 0.08)',
                }}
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
                name="Family (80%)"
                stackId="split"
                fill={familyColor}
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="runnerAed"
                name="Youth Runner (10%)"
                stackId="split"
                fill={runnerColor}
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="platformAed"
                name="Platform (10%)"
                stackId="split"
                fill={platformColor}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-sm text-[var(--ink-muted)]">
            Loading chart...
          </div>
        )}
      </div>
    </section>
  );
}
