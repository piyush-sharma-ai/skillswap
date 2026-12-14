import { useMemo } from 'react';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { getAvailableSlots } from '../../services/offerService';
import type { AppState } from '../../types';

interface CategoryDistributionChartProps {
  state: AppState;
}

export function CategoryDistributionChart({ state }: CategoryDistributionChartProps) {
  const data = useMemo(() => {
    const map = new Map<string, { category: string; offers: number; openSlots: number }>();

    for (const offer of state.offers) {
      const open = getAvailableSlots(state, offer.id).length;
      const existing = map.get(offer.category) ?? {
        category: offer.category,
        offers: 0,
        openSlots: 0,
      };
      existing.offers += 1;
      existing.openSlots += open;
      map.set(offer.category, existing);
    }

    return Array.from(map.values()).sort((a, b) => b.openSlots - a.openSlots);
  }, [state]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-[#E8EAF1] pb-3.5 dark:border-[#24283B]">
        <div>
          <CardTitle>Marketplace Supply by Category</CardTitle>
          <CardDescription>
            Live count of published skill offers and available future time slots
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="h-64 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 640, height: 256 }}
          >
            <BarChart data={data} margin={{ top: 8, right: 18, left: 22, bottom: 26 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8EAF1" opacity={0.65} />
              <XAxis
                dataKey="category"
                padding={{ left: 24, right: 16 }}
                tick={{ fontSize: 10.5, fill: '#74778A' }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-24}
                textAnchor="end"
                height={64}
              />
              <YAxis
                allowDecimals={false}
                width={32}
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
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
              <Bar
                dataKey="offers"
                name="Skill Offers"
                fill="#5546E8"
                radius={[5, 5, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="openSlots"
                name="Open Slots"
                fill="#10A37F"
                radius={[5, 5, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
