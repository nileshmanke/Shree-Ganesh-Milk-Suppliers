import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatAxisCurrency, formatCurrency, formatDateAxis, formatDateShort } from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';

export default function CustomerTrendChart({ data, customerName }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        compact
        icon={TrendingUp}
        title="No collection history in this range"
        description={`No collection entries found for ${customerName || 'this customer'} in the selected date range.`}
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={290}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={formatDateAxis}
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={formatAxisCurrency}
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
          width={56}
        />
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload || !payload.length) return null;
            return (
              <div className="bg-white rounded-xl border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs">
                <p className="font-semibold text-slate-900">{formatDateShort(label)}</p>
                <p className="text-dairy-700 font-bold mt-1">
                  {formatCurrency(payload[0].value)}
                </p>
              </div>
            );
          }}
        />
        <Line
          type="monotone"
          dataKey="amount"
          name="Amount Collected"
          stroke="#15803d"
          strokeWidth={2.5}
          dot={{ r: 4.5, fill: '#15803d', strokeWidth: 2, stroke: '#fff' }}
          activeDot={{ r: 6.5, fill: '#15803d', strokeWidth: 2, stroke: '#fff' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
