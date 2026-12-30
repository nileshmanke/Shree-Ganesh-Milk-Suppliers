import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  IndianRupee,
  CalendarRange,
  Wallet,
  UserPlus,
  PlusCircle,
  ArrowRight,
  RotateCcw,
  History,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import KpiCard from '../components/ui/KpiCard';
import EmptyState from '../components/ui/EmptyState';
import {
  DailyCollectionBarChart,
  CollectionTrendLineChart,
  CustomerContributionPieChart,
  TopCustomersBarChart,
} from '../components/charts/DashboardCharts';
import {
  formatCurrency,
  formatDateShort,
  getStartOfMonth,
  getTodayLocalDate,
  shiftDate,
} from '../utils/formatters';

export default function Dashboard() {
  const { customers, collections, customerMap, kpis } = useData();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [preset, setPreset] = useState('all');

  function applyPreset(nextPreset) {
    setPreset(nextPreset);
    const today = getTodayLocalDate();
    if (nextPreset === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (nextPreset === '7d') {
      setDateFrom(shiftDate(today, -6));
      setDateTo(today);
    } else if (nextPreset === '30d') {
      setDateFrom(shiftDate(today, -29));
      setDateTo(today);
    } else if (nextPreset === 'month') {
      setDateFrom(getStartOfMonth(today));
      setDateTo(today);
    }
  }

  const filteredCollections = useMemo(() => {
    return collections.filter((entry) => {
      if (dateFrom && entry.date < dateFrom) return false;
      if (dateTo && entry.date > dateTo) return false;
      return true;
    });
  }, [collections, dateFrom, dateTo]);

  // Aggregate by date (ascending)
  const dailySeries = useMemo(() => {
    const map = new Map();
    for (const entry of filteredCollections) {
      map.set(entry.date, (map.get(entry.date) || 0) + (Number(entry.amount) || 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total: Math.round(total * 100) / 100 }));
  }, [filteredCollections]);

  // Aggregate by customer
  const customerTotals = useMemo(() => {
    const map = new Map();
    for (const entry of filteredCollections) {
      const amt = Number(entry.amount) || 0;
      if (amt <= 0) continue;
      map.set(entry.customerId, (map.get(entry.customerId) || 0) + amt);
    }
    return Array.from(map.entries())
      .map(([customerId, total]) => ({
        customerId,
        name: customerMap.get(customerId)?.name || customerId,
        total: Math.round(total * 100) / 100,
      }))
      .sort((a, b) => b.total - a.total);
  }, [filteredCollections, customerMap]);

  const pieData = useMemo(() => {
    if (customerTotals.length <= 7) {
      return customerTotals.map((c) => ({ name: c.name, value: c.total }));
    }
    const top = customerTotals.slice(0, 7).map((c) => ({ name: c.name, value: c.total }));
    const othersTotal = customerTotals.slice(7).reduce((sum, c) => sum + c.total, 0);
    return [...top, { name: 'Others', value: Math.round(othersTotal * 100) / 100 }];
  }, [customerTotals]);

  const top5Customers = useMemo(() => customerTotals.slice(0, 5), [customerTotals]);

  const recentEntries = useMemo(() => {
    return collections
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 6);
  }, [collections]);

  const filteredTotal = useMemo(
    () => filteredCollections.reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [filteredCollections]
  );

  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track daily customer payments, totals, and collection trends at a glance.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <Link to="/customers" className="btn-secondary whitespace-nowrap">
            <UserPlus className="h-4 w-4 text-dairy-700" />
            Add Customer
          </Link>
          <Link to="/daily-collection" className="btn-primary whitespace-nowrap">
            <PlusCircle className="h-4 w-4" />
            Daily Collection
          </Link>
        </div>
      </div>

      {/* Onboarding Banner if completely empty */}
      {customers.length === 0 && (
        <div className="rounded-2xl border border-dairy-200 bg-gradient-to-r from-dairy-50 via-white to-emerald-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-dairy-100 text-dairy-800">
              Getting Started
            </span>
            <h3 className="text-base font-bold text-slate-900">
              Welcome to Shree Ganesh Milk Suppliers
            </h3>
            <p className="text-sm text-slate-600 max-w-2xl">
              Your collection register starts empty. Add your real customers first, then use
              <strong className="text-slate-800"> Daily Collection</strong> to record payments for any date.
            </p>
          </div>
          <Link to="/customers" className="btn-primary shrink-0">
            Add First Customer
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Customers"
          value={kpis.totalCustomers}
          subtitle={
            kpis.totalCustomers === 0
              ? 'No customers added yet'
              : `${kpis.todayPaidCount} paid today`
          }
          icon={Users}
          tone="slate"
        />
        <KpiCard
          title="Today's Total Collection"
          value={formatCurrency(kpis.todayTotal)}
          subtitle={formatDateShort(kpis.todayDate)}
          icon={IndianRupee}
          tone="green"
        />
        <KpiCard
          title="Total Collection This Month"
          value={formatCurrency(kpis.monthTotal)}
          subtitle={monthLabel}
          icon={CalendarRange}
          tone="emerald"
        />
        <KpiCard
          title="Overall Total Collection"
          value={formatCurrency(kpis.overallTotal)}
          subtitle={`${collections.length} total ${collections.length === 1 ? 'record' : 'records'}`}
          icon={Wallet}
          tone="teal"
        />
      </div>

      {/* Chart Date Filter Bar */}
      <div className="card p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
            Chart Range:
          </span>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'month', label: 'This Month' },
            { id: '30d', label: 'Last 30 Days' },
            { id: '7d', label: 'Last 7 Days' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => applyPreset(btn.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                preset === btn.id
                  ? 'bg-dairy-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-from" className="text-xs font-medium text-slate-500">
              From
            </label>
            <input
              id="dash-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPreset('custom');
              }}
              className="input-field py-1.5 px-2.5 text-xs w-auto"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-to" className="text-xs font-medium text-slate-500">
              To
            </label>
            <input
              id="dash-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPreset('custom');
              }}
              className="input-field py-1.5 px-2.5 text-xs w-auto"
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
          <div className="pl-2 border-l border-slate-200 text-xs font-semibold text-dairy-800">
            Range Total: {formatCurrency(filteredTotal)}
          </div>
        </div>
      </div>

      {/* 4 Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DailyCollectionBarChart data={dailySeries} />
        <CollectionTrendLineChart data={dailySeries} />
        <CustomerContributionPieChart data={pieData} />
        <TopCustomersBarChart data={top5Customers} />
      </div>

      {/* Recent Collection Entries */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Collections</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest entries recorded across your customer register.
            </p>
          </div>
          <Link
            to="/collection-history"
            className="text-xs font-semibold text-dairy-700 hover:text-dairy-800 inline-flex items-center gap-1"
          >
            View All History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentEntries.length === 0 ? (
          <EmptyState
            compact
            icon={History}
            title="No collections recorded yet"
            description="Start entering daily customer payments to see recent activity here."
            action={
              customers.length > 0 ? (
                <Link to="/daily-collection" className="btn-primary py-2">
                  Go to Daily Collection
                </Link>
              ) : (
                <Link to="/customers" className="btn-primary py-2">
                  Add Customers First
                </Link>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header">Customer</th>
                  <th className="table-header">ID</th>
                  <th className="table-header text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentEntries.map((entry) => {
                  const customer = customerMap.get(entry.customerId);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="table-cell whitespace-nowrap font-medium text-slate-800">
                        {formatDateShort(entry.date)}
                      </td>
                      <td className="table-cell font-semibold text-slate-900">
                        {customer?.name || 'Unknown Customer'}
                      </td>
                      <td className="table-cell">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono">
                          {entry.customerId}
                        </span>
                      </td>
                      <td className="table-cell text-right font-bold text-dairy-800 whitespace-nowrap">
                        {formatCurrency(entry.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
