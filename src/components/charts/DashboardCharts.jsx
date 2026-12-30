import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, Award } from 'lucide-react';
import { formatAxisCurrency, formatCurrency, formatDateAxis, formatDateShort } from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';

const PIE_COLORS = [
  '#15803d',
  '#16a34a',
  '#22c55e',
  '#0d9488',
  '#0ea5e9',
  '#f59e0b',
  '#8b5cf6',
  '#64748b',
];

function CurrencyTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload || !payload.length) return null;
  const formattedLabel = labelFormatter ? labelFormatter(label, payload[0]?.payload) : label;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs">
      <p className="font-semibold text-slate-900 mb-1">{formattedLabel}</p>
      {payload.map((item, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.color || item.payload?.fill || '#15803d' }}
            />
            {item.name}
          </span>
          <span className="font-bold text-slate-900">{formatCurrency(item.value)}</span>
        </div>
      ))}
    </div>
  );
}

function ChartCard({ title, subtitle, icon: Icon, children }) {
  return (
    <div className="card p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="h-8 w-8 rounded-lg bg-dairy-50 text-dairy-700 flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="flex-1 min-h-[260px] w-full">{children}</div>
    </div>
  );
}

export function DailyCollectionBarChart({ data }) {
  return (
    <ChartCard
      title="Daily Total Collection"
      subtitle="Bar comparison of amount collected per day"
      icon={BarChart3}
    >
      {data.length === 0 ? (
        <EmptyState
          compact
          icon={BarChart3}
          title="No daily data yet"
          description="Record collections to compare daily totals here."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 8, right: 12, left: -4, bottom: 4 }}>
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
              width={52}
            />
            <Tooltip
              cursor={{ fill: '#f0fdf4' }}
              content={<CurrencyTooltip labelFormatter={(l) => formatDateShort(l)} />}
            />
            <Bar
              dataKey="total"
              name="Total Collected"
              fill="#15803d"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function CollectionTrendLineChart({ data }) {
  return (
    <ChartCard
      title="Collection Trend Over Time"
      subtitle="Line view of collection momentum across dates"
      icon={TrendingUp}
    >
      {data.length === 0 ? (
        <EmptyState
          compact
          icon={TrendingUp}
          title="No trend data yet"
          description="Daily collections over time will plot a trend line here."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data} margin={{ top: 8, right: 16, left: -4, bottom: 4 }}>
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
              width={52}
            />
            <Tooltip content={<CurrencyTooltip labelFormatter={(l) => formatDateShort(l)} />} />
            <Line
              type="monotone"
              dataKey="total"
              name="Total Collected"
              stroke="#16a34a"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#15803d', strokeWidth: 2, stroke: '#fff' }}
              activeDot={{ r: 6, fill: '#15803d', strokeWidth: 2, stroke: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function CustomerContributionPieChart({ data }) {
  const totalValue = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <ChartCard
      title="Customer-Wise Contribution"
      subtitle="Share of total collection by customer"
      icon={PieIcon}
    >
      {data.length === 0 || totalValue <= 0 ? (
        <EmptyState
          compact
          icon={PieIcon}
          title="No contributions yet"
          description="Once customers pay, their share of collections appears here."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="46%"
              innerRadius={56}
              outerRadius={88}
              paddingAngle={2}
            >
              {data.map((entry, index) => (
                <Cell key={`${entry.name}-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const item = payload[0];
                const pct = totalValue > 0 ? ((item.value / totalValue) * 100).toFixed(1) : '0.0';
                return (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-slate-600 mt-1">
                      {formatCurrency(item.value)} ({pct}%)
                    </p>
                  </div>
                );
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

export function TopCustomersBarChart({ data }) {
  return (
    <ChartCard
      title="Top 5 Customers"
      subtitle="Highest total collections in selected range"
      icon={Award}
    >
      {data.length === 0 ? (
        <EmptyState
          compact
          icon={Award}
          title="No customer rankings yet"
          description="Top paying customers will be ranked here automatically."
        />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 20, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={formatAxisCurrency}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#f0fdf4' }}
              content={<CurrencyTooltip labelFormatter={(l) => l} />}
            />
            <Bar
              dataKey="total"
              name="Total Collected"
              fill="#0d9488"
              radius={[0, 6, 6, 0]}
              barSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}
