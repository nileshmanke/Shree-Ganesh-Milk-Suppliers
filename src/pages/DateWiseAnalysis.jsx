import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  IndianRupee,
  CheckCircle2,
  Clock,
  ReceiptText,
  Eye,
  PlusCircle,
  Phone,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import KpiCard from '../components/ui/KpiCard';
import EmptyState from '../components/ui/EmptyState';
import {
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatTime,
  getTodayLocalDate,
} from '../utils/formatters';

export default function DateWiseAnalysis() {
  const { customers, collections, customerMap } = useData();
  const [selectedDate, setSelectedDate] = useState(getTodayLocalDate());
  const detailRef = useRef(null);

  // Aggregate history table by date (newest first)
  const dateSummaries = useMemo(() => {
    const map = new Map();
    for (const entry of collections) {
      if (!map.has(entry.date)) {
        map.set(entry.date, {
          date: entry.date,
          paidCount: 0,
          transactions: 0,
          total: 0,
        });
      }
      const bucket = map.get(entry.date);
      const amt = Number(entry.amount) || 0;
      bucket.transactions += 1;
      bucket.total += amt;
      if (amt > 0) bucket.paidCount += 1;
    }

    return Array.from(map.values())
      .map((b) => ({ ...b, total: Math.round(b.total * 100) / 100 }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [collections]);

  // Selected date detailed breakdown
  const dayDetails = useMemo(() => {
    const dayEntries = collections.filter((e) => e.date === selectedDate);
    const entryMap = new Map(dayEntries.map((e) => [e.customerId, e]));

    const paidList = [];
    const unpaidList = [];
    let totalAmount = 0;

    for (const customer of customers) {
      const entry = entryMap.get(customer.id);
      if (entry && Number(entry.amount) > 0) {
        totalAmount += Number(entry.amount);
        paidList.push({
          ...customer,
          entryId: entry.id,
          amount: Number(entry.amount),
          createdAt: entry.createdAt,
        });
      } else {
        unpaidList.push({
          ...customer,
          hasZeroRecord: Boolean(entry && Number(entry.amount) === 0),
        });
      }
    }

    paidList.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));

    return {
      totalAmount: Math.round(totalAmount * 100) / 100,
      transactionsCount: dayEntries.length,
      paidList,
      unpaidList,
    };
  }, [customers, collections, selectedDate]);

  function handleViewDate(date) {
    setSelectedDate(date);
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Date-Wise Analysis
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect daily totals, who paid, who did not pay, and browse past collection dates.
          </p>
        </div>

        <Link
          to={`/daily-collection?date=${encodeURIComponent(selectedDate)}`}
          className="btn-primary self-start sm:self-auto"
        >
          <PlusCircle className="h-4 w-4" />
          Edit This Date
        </Link>
      </div>

      {/* Date Picker Bar */}
      <div
        ref={detailRef}
        className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-dairy-100 text-dairy-700 flex items-center justify-center shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Analyzing Date
            </p>
            <p className="text-base font-bold text-slate-900">
              {formatDateLong(selectedDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="analysis-date" className="text-xs font-semibold text-slate-600">
            Select Date:
          </label>
          <input
            id="analysis-date"
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="input-field py-2 w-auto font-semibold"
          />
        </div>
      </div>

      {/* Selected Date KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Collection"
          value={formatCurrency(dayDetails.totalAmount)}
          subtitle={formatDateShort(selectedDate)}
          icon={IndianRupee}
          tone="green"
        />
        <KpiCard
          title="Customers Paid"
          value={dayDetails.paidList.length}
          subtitle={`Out of ${customers.length} customers`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <KpiCard
          title="Customers Not Paid"
          value={dayDetails.unpaidList.length}
          subtitle="Pending or ₹0 recorded"
          icon={Clock}
          tone="amber"
        />
        <KpiCard
          title="Total Transactions"
          value={dayDetails.transactionsCount}
          subtitle="Saved records on this date"
          icon={ReceiptText}
          tone="slate"
        />
      </div>

      {/* Paid vs Not Paid Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Paid Customers */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Customers Who Paid</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {dayDetails.paidList.length} paid • {formatCurrency(dayDetails.totalAmount)}
              </p>
            </div>
            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-dairy-100 text-dairy-800">
              {dayDetails.paidList.length}
            </span>
          </div>

          {dayDetails.paidList.length === 0 ? (
            <EmptyState
              compact
              icon={CheckCircle2}
              title="No payments recorded on this date"
              description="Select another date from the history table below or record collections for this date."
            />
          ) : (
            <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="table-header">Customer</th>
                    <th className="table-header hidden sm:table-cell">Time</th>
                    <th className="table-header text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {dayDetails.paidList.map((item) => (
                    <tr key={item.id} className="hover:bg-dairy-50/30">
                      <td className="table-cell">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{item.id}</p>
                      </td>
                      <td className="table-cell hidden sm:table-cell text-xs text-slate-500 whitespace-nowrap">
                        {formatTime(item.createdAt) || '—'}
                      </td>
                      <td className="table-cell text-right font-bold text-dairy-800 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Unpaid Customers */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Customers Who Did Not Pay</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {dayDetails.unpaidList.length} remaining on {formatDateShort(selectedDate)}
              </p>
            </div>
            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              {dayDetails.unpaidList.length}
            </span>
          </div>

          {customers.length === 0 ? (
            <EmptyState
              compact
              icon={Clock}
              title="No customers registered"
              description="Add customers to track daily paid and pending status."
            />
          ) : dayDetails.unpaidList.length === 0 ? (
            <EmptyState
              compact
              icon={CheckCircle2}
              title="All customers paid!"
              description={`Every registered customer has a payment recorded for ${formatDateShort(
                selectedDate
              )}.`}
            />
          ) : (
            <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="table-header">Customer</th>
                    <th className="table-header">Mobile</th>
                    <th className="table-header text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dayDetails.unpaidList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="table-cell">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{item.id}</p>
                      </td>
                      <td className="table-cell text-xs text-slate-600 whitespace-nowrap">
                        {item.mobile ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {item.mobile}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          {item.hasZeroRecord ? '₹0 Recorded' : 'Not Paid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Date-Wise Collection History Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Date-Wise Collection History</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Summary of all dates with recorded collections. Click <strong>View</strong> to inspect full customer details.
          </p>
        </div>

        {dateSummaries.length === 0 ? (
          <EmptyState
            compact
            icon={CalendarDays}
            title="No collection dates yet"
            description="Once you save daily collections, each date summary will be listed here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Date</th>
                  <th className="table-header text-center">Customers Paid</th>
                  <th className="table-header text-right">Total Collection</th>
                  <th className="table-header text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {dateSummaries.map((row) => {
                  const isActive = row.date === selectedDate;
                  return (
                    <tr
                      key={row.date}
                      className={`transition-colors ${
                        isActive ? 'bg-dairy-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="table-cell whitespace-nowrap font-semibold text-slate-900">
                        {formatDateShort(row.date)}
                        {isActive && (
                          <span className="ml-2 inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-dairy-700 text-white">
                            Viewing
                          </span>
                        )}
                      </td>
                      <td className="table-cell text-center">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          {row.paidCount}
                        </span>
                      </td>
                      <td className="table-cell text-right font-bold text-dairy-800 tabular-nums whitespace-nowrap">
                        {formatCurrency(row.total)}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleViewDate(row.date)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-dairy-700 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-dairy-100 hover:text-dairy-800'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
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
