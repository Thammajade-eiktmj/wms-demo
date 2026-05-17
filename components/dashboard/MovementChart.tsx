'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { format } from 'date-fns';
import type { Transaction } from '@/lib/types';
import { formatNumber } from '@/lib/utils';

const DAY = 86_400_000;

interface Props {
  transactions: Transaction[];
}

export function MovementChart({ transactions }: Props) {
  const now = Date.now();
  const days: { day: string; received: number; issued: number }[] = [];

  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date(now - i * DAY);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = dayStart.getTime() + DAY;
    let received = 0;
    let issued = 0;
    for (const t of transactions) {
      if (t.date < dayStart.getTime() || t.date >= dayEnd) continue;
      const qty = t.lines.reduce((s, l) => s + l.quantity, 0);
      if (t.type === 'RECEIVE') received += qty;
      else issued += qty;
    }
    days.push({
      day: format(dayStart, 'dd MMM'),
      received,
      issued,
    });
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E8E6DD" vertical={false} />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 11, fill: '#737065' }}
          axisLine={{ stroke: '#E8E6DD' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#737065' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => formatNumber(v)}
        />
        <Tooltip
          contentStyle={{
            background: '#fff',
            border: '1px solid #E8E6DD',
            borderRadius: 12,
            fontSize: 12,
            boxShadow: '0 8px 24px -4px rgb(23 22 18 / 0.12)',
          }}
          formatter={(v: number) => formatNumber(v)}
        />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
        />
        <Bar dataKey="received" name="Received" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={28} />
        <Bar dataKey="issued" name="Issued" fill="#FF5C39" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
