import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  UserCheck,
  IndianRupee,
  CalendarCheck2,
  Calculator,
  Award,
  Download,
  UserPlus,
  RotateCcw,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import KpiCard from '../components/ui/KpiCard';
import EmptyState from '../components/ui/EmptyState';
import CustomerTrendChart from '../components/charts/CustomerTrendChart';
import {
  formatCurrency,
  formatDateShort,
  getStartOfMonth,
  getTodayLocalDate,
  shiftDate,
} from '../utils/formatters';
import { exportCollectionsCsv } from '../utils/exportUtils';

export default function CustomerWiseAnalysis() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { customers, collections } = useData();
  const { showToast } = useToast();

  const paramId = searchParams.get('customerId') || '';
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    paramId || customers[0]?.id || ''
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [preset, setPreset] = useState('all');

  // Keep selected customer valid if customers load or change
  useEffect(() => {
    if (customers.length === 0) {
      setSelectedCustomerId('');
      return;
    }
    if (paramId && customers.some((c) => c.id === paramId)) {
      setSelectedCustomerId(paramId);
    } else if (!selectedCustomerId || !customers.some((c) => c.id === selectedCustomerId)) {
      setSelectedCustomerId(customers[0].id);
    }
  }, [customers, paramId, selectedCustomerId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  function handleCustomerSelect(id) {
    setSelectedCustomerId(id);
    setSearchParams({ customerId: id }, { replace: true });
  }

  function applyPreset(nextPreset) {
    setPreset(nextPreset);
    const today = getTodayLocalDate();
    if (nextPreset === 'all') {
      setDateFrom('');
      setDateTo('');
    } else if (nextPreset === 'month') {
      setDateFrom(getStartOfMonth(today));
      setDateTo(today);
    } else if (nextPreset === '30d') {
      setDateFrom(shiftDate(today, -29));
      setDateTo(today);
    } else if (nextPreset === '7d') {
      setDateFrom(shiftDate(today, -6));
      setDateTo(today);
    }
  }

  const filteredRecords = useMemo(() => {
    if (!selectedCustomerId) return [];
    return collections
      .filter((entry) => {
        if (entry.customerId !== selectedCustomerId) return false;
        if (dateFrom && entry.date < dateFrom) return false;
        if (dateTo && entry.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [collections, selectedCustomerId, dateFrom, dateTo]);

  const stats = useMemo(() => {
    let total = 0;
    let paymentDays = 0;
    let highest = 0;

    for (const r of filteredRecords) {
      const amt = Number(r.amount) || 0;
      total += amt;
      if (amt > 0) {
        paymentDays += 1;
        if (amt > highest) highest = amt;
      }
    }

    const average = paymentDays > 0 ? total / paymentDays : 0;
    return {
      total: Math.round(total * 100) / 100,
      paymentDays,
      average: Math.round(average * 100) / 100,
      highest: Math.round(highest * 100) / 100,
    };
  }, [filteredRecords]);

  const tableRecords = useMemo(
    () => filteredRecords.slice().sort((a, b) => b.date.localeCompare(a.date)),
    [filteredRecords]
  );

  function handleExportCustomerCsv() {
    if (!selectedCustomer || filteredRecords.length === 0) {
      showToast('No records available to export for this customer.', 'warning');
      return;
    }
    const safeName = selectedCustomer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    exportCollectionsCsv(filteredRecords, customers, `sgms-${safeName}`);
    showToast(`Exported collection history for ${selectedCustomer.name}.`, 'success');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Customer-Wise Analysis
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track individual customer payment totals, payment days, averages, and trends over time.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCustomerCsv}
          disabled={!selectedCustomer || filteredRecords.length === 0}
          className="btn-secondary self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export Customer CSV
        </button>
      </div>

      {customers.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={UserCheck}
            title="No customers to analyze yet"
            description="Add customers and record daily collections to view detailed customer-wise reports and trend charts."
            action={
              <Link to="/customers" className="btn-primary">
                <UserPlus className="h-4 w-4" />
                Add First Customer
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Selection Controls */}
          <div className="card p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="analysis-customer" className="label-text">
                  Select Customer
                </label>
                <select
                  id="analysis-customer"
                  value={selectedCustomerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  className="input-field py-2.5 font-semibold"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id}){c.mobile ? ` — ${c.mobile}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cust-from" className="label-text">
                  From Date
                </label>
                <input
                  id="cust-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPreset('custom');
                  }}
                  className="input-field py-2.5"
                />
              </div>

              <div>
                <label htmlFor="cust-to" className="label-text">
                  To Date
                </label>
                <input
                  id="cust-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPreset('custom');
                  }}
                  className="input-field py-2.5"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Quick Range:</span>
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
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      preset === btn.id
                        ? 'bg-dairy-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => applyPreset('all')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-dairy-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear Dates
                </button>
              )}
            </div>
          </div>

          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              title="Total Collected"
              value={formatCurrency(stats.total)}
              subtitle={selectedCustomer?.name || ''}
              icon={IndianRupee}
              tone="green"
            />
            <KpiCard
              title="Payment Days"
              value={stats.paymentDays}
              subtitle={`${filteredRecords.length} total saved entries`}
              icon={CalendarCheck2}
              tone="emerald"
            />
            <KpiCard
              title="Average Daily Collection"
              value={formatCurrency(stats.average)}
              subtitle="Per paid day"
              icon={Calculator}
              tone="teal"
            />
            <KpiCard
              title="Highest Payment"
              value={formatCurrency(stats.highest)}
              subtitle="Single-day peak"
              icon={Award}
              tone="slate"
            />
          </div>

          {/* Line Chart */}
          <div className="card p-5">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Collection Trend — {selectedCustomer?.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Day-by-day payment trend for the selected date range.
              </p>
            </div>
            <CustomerTrendChart
              data={filteredRecords}
              customerName={selectedCustomer?.name}
            />
          </div>

          {/* Daily Collection History Table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Daily Collection History
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All collection records for {selectedCustomer?.name} ({selectedCustomer?.id})
                </p>
              </div>
              <span className="text-xs font-bold text-dairy-800 bg-dairy-50 px-3 py-1 rounded-full border border-dairy-100">
                Total: {formatCurrency(stats.total)}
              </span>
            </div>

            {tableRecords.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarCheck2}
                title="No records found"
                description="Try selecting a wider date range or record a collection for this customer."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="table-header">Date</th>
                      <th className="table-header">Entry ID</th>
                      <th className="table-header text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRecords.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="table-cell font-medium text-slate-900 whitespace-nowrap">
                          {formatDateShort(row.date)}
                        </td>
                        <td className="table-cell">
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono">
                            {row.id}
                          </span>
                        </td>
                        <td className="table-cell text-right font-bold tabular-nums whitespace-nowrap">
                          <span className={row.amount > 0 ? 'text-dairy-800' : 'text-slate-400'}>
                            {formatCurrency(row.amount)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-dairy-50/70 border-t-2 border-dairy-100">
                      <td colSpan={2} className="px-4 py-3 text-sm font-bold text-slate-800">
                        Total Collected ({stats.paymentDays} payment{' '}
                        {stats.paymentDays === 1 ? 'day' : 'days'})
                      </td>
                      <td className="px-4 py-3 text-right text-base font-extrabold text-dairy-800 tabular-nums">
                        {formatCurrency(stats.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
