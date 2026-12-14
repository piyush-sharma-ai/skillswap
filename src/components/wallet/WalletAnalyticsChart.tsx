import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import type { WalletSummary } from '../../services/walletService';
import type { Transaction } from '../../types';

interface WalletAnalyticsChartProps {
  transactions: Transaction[];
  summary: WalletSummary;
}

export function WalletAnalyticsChart({
  transactions,
  summary,
}: WalletAnalyticsChartProps) {
  const progressionData = useMemo(() => {
    const chronological = [...transactions].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    let running = summary.startingCredits;
    const points = [{ step: 'Start', balance: running, label: 'Starting Credits' }];

    chronological.forEach((tx, idx) => {
      running += tx.amount;
      points.push({
        step: `#${idx + 1}`,
        balance: running,
        label: `${tx.type} (${tx.amount > 0 ? `+${tx.amount}` : tx.amount})`,
      });
    });

    return points;
  }, [transactions, summary.startingCredits]);

  const breakdownData = useMemo(
    () => [
      { name: 'Starting', credits: summary.startingCredits, color: '#5546E8' },
      { name: 'Earned', credits: summary.totalEarned, color: '#10A37F' },
      { name: 'Spent', credits: summary.totalSpent, color: '#E11D48' },
      { name: 'Refunded', credits: summary.totalRefunded, color: '#0EA5E9' },
    ],
    [summary]
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader className="border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
          <CardTitle>Credit Balance Trajectory</CardTitle>
          <CardDescription>
            Running wallet balance across your chronological ledger entries
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-56 w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 420, height: 224 }}
            >
              <AreaChart data={progressionData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5546E8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#5546E8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF1" opacity={0.65} />
                <XAxis
                  dataKey="step"
                  tick={{ fontSize: 11, fill: '#74778A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#74778A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8EAF1',
                    boxShadow: '0 8px 24px -6px rgba(23, 24, 39, 0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} credits`, 'Balance']}
                  labelFormatter={(_, payload) =>
                    (payload?.[0]?.payload as { label?: string } | undefined)?.label ?? ''
                  }
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#5546E8"
                  strokeWidth={2.25}
                  fill="url(#balanceFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
          <CardTitle>Credit Flow Breakdown</CardTitle>
          <CardDescription>
            Live comparison of starting, earned, spent, and refunded credits
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-56 w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 420, height: 224 }}
            >
              <BarChart data={breakdownData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF1" opacity={0.65} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#74778A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#74778A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8EAF1',
                    boxShadow: '0 8px 24px -6px rgba(23, 24, 39, 0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} credits`, 'Total']}
                />
                <Bar dataKey="credits" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {breakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
