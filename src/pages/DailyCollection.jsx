import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Save,
  CheckCircle2,
  Clock,
  IndianRupee,
  Users,
  Search,
  UserPlus,
  Download,
  Trash2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import {
  formatCurrency,
  formatDateLong,
  getTodayLocalDate,
  shiftDate,
  validateAmount,
} from '../utils/formatters';
import { exportCollectionsCsv } from '../utils/exportUtils';

export default function DailyCollection() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDateParam = searchParams.get('date');
  const validInitialDate =
    initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)
      ? initialDateParam
      : getTodayLocalDate();

  const {
    customers,
    collections,
    upsertCollection,
    batchUpsertCollections,
    deleteCollectionByCustomerAndDate,
  } = useData();
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(validInitialDate);
  const [draftAmounts, setDraftAmounts] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [clearTarget, setClearTarget] = useState(null);
  const lastDateRef = useRef(null);

  // Saved records for the selected date indexed by customerId
  const savedMap = useMemo(() => {
    const map = new Map();
    for (const entry of collections) {
      if (entry.date === selectedDate) {
        map.set(entry.customerId, entry);
      }
    }
    return map;
  }, [collections, selectedDate]);

  // Reset all drafts only when changing dates; otherwise preserve unsaved edits on other rows
  useEffect(() => {
    if (lastDateRef.current !== selectedDate) {
      lastDateRef.current = selectedDate;
      const nextDrafts = {};
      for (const customer of customers) {
        const saved = savedMap.get(customer.id);
        nextDrafts[customer.id] = saved !== undefined ? String(saved.amount) : '';
      }
      setDraftAmounts(nextDrafts);
      setRowErrors({});
      return;
    }

    setDraftAmounts((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const customer of customers) {
        if (!(customer.id in next)) {
          const saved = savedMap.get(customer.id);
          next[customer.id] = saved !== undefined ? String(saved.amount) : '';
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [selectedDate, customers, savedMap]);

  // Keep query string gently in sync when user changes date
  function handleDateChange(newDate) {
    if (!newDate) return;
    setSelectedDate(newDate);
    setSearchParams({ date: newDate }, { replace: true });
  }

  function handleAmountChange(customerId, value) {
    setDraftAmounts((prev) => ({ ...prev, [customerId]: value }));
    if (rowErrors[customerId]) {
      setRowErrors((prev) => ({ ...prev, [customerId]: undefined }));
    }
  }

  function handleSaveRow(customer) {
    const raw = (draftAmounts[customer.id] ?? '').trim();
    const existing = savedMap.get(customer.id);

    // If user leaves blank and there is no existing record, treat gracefully
    if (raw === '' && !existing) {
      showToast(
        `Enter an amount (or 0) for ${customer.name} before saving.`,
        'info'
      );
      return;
    }

    // If user cleared an existing entry to blank, confirm removing it
    if (raw === '' && existing) {
      setClearTarget(customer);
      return;
    }

    const check = validateAmount(raw);
    if (!check.valid) {
      setRowErrors((prev) => ({ ...prev, [customer.id]: check.error }));
      return;
    }

    const result = upsertCollection(customer.id, selectedDate, check.value);
    if (result.ok) {
      setDraftAmounts((prev) => ({ ...prev, [customer.id]: String(check.value) }));
      showToast(
        `${result.mode === 'updated' ? 'Updated' : 'Saved'} ${formatCurrency(check.value)} for ${
          customer.name
        } on ${formatDateLong(selectedDate)}.`,
        'success'
      );
    } else {
      showToast(result.error || 'Could not save collection.', 'error');
    }
  }

  // Track which rows have unsaved edits
  const dirtyRows = useMemo(() => {
    const dirty = [];
    for (const customer of customers) {
      const raw = (draftAmounts[customer.id] ?? '').trim();
      const saved = savedMap.get(customer.id);
      if (raw === '') continue;
      const savedStr = saved !== undefined ? String(saved.amount) : '';
      if (raw !== savedStr) {
        const parsed = Number(raw);
        if (saved === undefined || !Number.isFinite(parsed) || parsed !== saved.amount) {
          dirty.push({ customer, raw });
        }
      }
    }
    return dirty;
  }, [customers, draftAmounts, savedMap]);

  function handleSaveAll() {
    if (dirtyRows.length === 0) {
      showToast('No unsaved changes to save.', 'info');
      return;
    }

    const nextErrors = {};
    const validEntries = [];

    for (const { customer, raw } of dirtyRows) {
      const check = validateAmount(raw);
      if (!check.valid) {
        nextErrors[customer.id] = check.error;
      } else {
        validEntries.push({ customerId: customer.id, amount: check.value });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setRowErrors((prev) => ({ ...prev, ...nextErrors }));
      showToast('Please fix the invalid amounts highlighted in red.', 'error');
      return;
    }

    const result = batchUpsertCollections(selectedDate, validEntries);
    if (result.ok) {
      setDraftAmounts((prev) => {
        const next = { ...prev };
        for (const entry of validEntries) {
          next[entry.customerId] = String(entry.amount);
        }
        return next;
      });
      showToast(
        `Saved ${validEntries.length} ${
          validEntries.length === 1 ? 'entry' : 'entries'
        } for ${formatDateLong(selectedDate)}.`,
        'success'
      );
    }
  }

  function handleConfirmClear() {
    if (!clearTarget) return;
    deleteCollectionByCustomerAndDate(clearTarget.id, selectedDate);
    setDraftAmounts((prev) => ({ ...prev, [clearTarget.id]: '' }));
    setRowErrors((prev) => ({ ...prev, [clearTarget.id]: undefined }));
    showToast(
      `Removed collection entry for ${clearTarget.name} on ${formatDateLong(selectedDate)}.`,
      'info'
    );
    setClearTarget(null);
  }

  function handleExportDay() {
    const dayRecords = collections.filter((e) => e.date === selectedDate);
    if (dayRecords.length === 0) {
      showToast('No saved collections on this date to export.', 'warning');
      return;
    }
    exportCollectionsCsv(dayRecords, customers, `sgms-daily-${selectedDate}`);
    showToast(`Exported collections for ${formatDateLong(selectedDate)}.`, 'success');
  }

  // Summary metrics always reflect ALL registered customers for the selected date
  const summary = useMemo(() => {
    let totalAmount = 0;
    let paidCount = 0;
    let zeroEntryCount = 0;

    for (const customer of customers) {
      const saved = savedMap.get(customer.id);
      if (saved) {
        const amt = Number(saved.amount) || 0;
        totalAmount += amt;
        if (amt > 0) paidCount++;
        else zeroEntryCount++;
      }
    }

    const notPaidCount = customers.length - paidCount;
    return {
      totalAmount: Math.round(totalAmount * 100) / 100,
      paidCount,
      notPaidCount,
      zeroEntryCount,
      savedCount: savedMap.size,
    };
  }, [customers, savedMap]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        (c.mobile && c.mobile.toLowerCase().includes(q))
    );
  }, [customers, searchQuery]);

  const isToday = selectedDate === getTodayLocalDate();

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Daily Money Collection
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Select a date and record money collected from each customer. Existing entries update cleanly without duplicates.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportDay}
          disabled={summary.savedCount === 0}
          className="btn-secondary self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export Day CSV
        </button>
      </div>

      {/* Prominent Date Picker Control Card */}
      <div className="card p-4 sm:p-5 border-t-4 border-t-dairy-600">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-dairy-100 text-dairy-700 flex items-center justify-center shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <label
                htmlFor="daily-collection-date"
                className="text-xs font-semibold uppercase tracking-wider text-dairy-700 block"
              >
                Selected Collection Date
              </label>
              <p className="text-base sm:text-lg font-bold text-slate-900">
                {formatDateLong(selectedDate)}
                {isToday && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-dairy-100 text-dairy-800 align-middle">
                    Today
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDateChange(shiftDate(selectedDate, -1))}
              className="btn-secondary py-2 px-2.5"
              title="Previous Day"
              aria-label="Previous Day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <input
              id="daily-collection-date"
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="input-field py-2 w-auto font-semibold"
            />

            <button
              type="button"
              onClick={() => handleDateChange(shiftDate(selectedDate, 1))}
              className="btn-secondary py-2 px-2.5"
              title="Next Day"
              aria-label="Next Day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {!isToday && (
              <button
                type="button"
                onClick={() => handleDateChange(getTodayLocalDate())}
                className="btn-secondary py-2 px-3 text-xs text-dairy-700 border-dairy-200 hover:bg-dairy-50"
              >
                Jump to Today
              </button>
            )}
          </div>
        </div>
      </div>

      {customers.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title="No customers registered yet"
            description="Add your milk customers first so they appear automatically in this daily collection sheet."
            action={
              <Link to="/customers" className="btn-primary">
                <UserPlus className="h-4 w-4" />
                Go to Customers
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Filter + Bulk Save Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick filter customer..."
                className="input-field pl-10 pr-9 py-2"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-label="Clear filter"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {dirtyRows.length > 0 && (
              <button
                type="button"
                onClick={handleSaveAll}
                className="btn-primary shadow-sm"
              >
                <Save className="h-4 w-4" />
                Save All Changes ({dirtyRows.length})
              </button>
            )}
          </div>

          {/* Collection Entry Table */}
          <div className="card overflow-hidden">
            {filteredCustomers.length === 0 ? (
              <EmptyState
                compact
                icon={Search}
                title="No matching customers"
                description={`No customer matches "${searchQuery}".`}
                action={
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="btn-secondary py-2"
                  >
                    Clear Filter
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th className="table-header">Customer Name</th>
                      <th className="table-header hidden sm:table-cell">Status</th>
                      <th className="table-header text-right w-52">Amount Collected (₹)</th>
                      <th className="table-header text-right w-44">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => {
                      const saved = savedMap.get(customer.id);
                      const rawValue = draftAmounts[customer.id] ?? '';
                      const errorMsg = rowErrors[customer.id];
                      const isSaved = saved !== undefined;
                      const savedStr = isSaved ? String(saved.amount) : '';
                      const isDirty =
                        rawValue.trim() !== '' &&
                        (rawValue.trim() !== savedStr &&
                          !(isSaved && Number(rawValue) === saved.amount && Number.isFinite(Number(rawValue))));
                      const isPaid = isSaved && Number(saved.amount) > 0;
                      const isZeroRecorded = isSaved && Number(saved.amount) === 0;

                      return (
                        <tr
                          key={customer.id}
                          className={`transition-colors ${
                            isDirty
                              ? 'bg-amber-50/40'
                              : isPaid
                              ? 'bg-dairy-50/25 hover:bg-dairy-50/45'
                              : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="table-cell">
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-900">
                                {customer.name}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                                <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                                  {customer.id}
                                </span>
                                {customer.mobile && <span>{customer.mobile}</span>}
                                <span className="sm:hidden">
                                  {isPaid
                                    ? '• Paid'
                                    : isZeroRecorded
                                    ? '• ₹0 Recorded'
                                    : '• Not Paid'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="table-cell hidden sm:table-cell whitespace-nowrap">
                            {isDirty ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Unsaved
                              </span>
                            ) : isPaid ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-dairy-100 text-dairy-800">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Paid
                              </span>
                            ) : isZeroRecorded ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                ₹0 Recorded
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
                                <Clock className="h-3.5 w-3.5" />
                                Not Paid
                              </span>
                            )}
                          </td>

                          <td className="table-cell text-right">
                            <div className="flex flex-col items-end">
                              <div className="relative w-36 sm:w-44">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 pointer-events-none">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  inputMode="decimal"
                                  value={rawValue}
                                  onChange={(e) => handleAmountChange(customer.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveRow(customer);
                                    }
                                  }}
                                  placeholder="0"
                                  aria-label={`Amount collected from ${customer.name}`}
                                  className={`input-field pl-7 pr-3 py-2 text-right font-semibold tabular-nums ${
                                    errorMsg
                                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                                      : isPaid && !isDirty
                                      ? 'border-dairy-300 bg-white text-dairy-900'
                                      : ''
                                  }`}
                                />
                              </div>
                              {errorMsg && (
                                <span className="text-[11px] font-medium text-rose-600 mt-1">
                                  {errorMsg}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="table-cell text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSaveRow(customer)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                  isSaved
                                    ? isDirty
                                      ? 'bg-amber-600 text-white hover:bg-amber-700'
                                      : 'bg-dairy-50 text-dairy-800 border border-dairy-200 hover:bg-dairy-100'
                                    : 'bg-dairy-700 text-white hover:bg-dairy-800'
                                }`}
                              >
                                <Save className="h-3.5 w-3.5" />
                                {isSaved ? 'Update' : 'Save'}
                              </button>

                              {isSaved && (
                                <button
                                  type="button"
                                  onClick={() => setClearTarget(customer)}
                                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Delete entry for this date"
                                  aria-label={`Remove entry for ${customer.name}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Prominent Summary Panel Below Table */}
          <div className="card p-5 sm:p-6 bg-gradient-to-br from-dairy-800 to-dairy-900 text-white border-none shadow-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-dairy-200">
                  Total Collection • {formatDateLong(selectedDate)}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
                    {formatCurrency(summary.totalAmount)}
                  </span>
                </div>
                {summary.zeroEntryCount > 0 && (
                  <p className="mt-1 text-xs text-dairy-200/90">
                    Includes {summary.zeroEntryCount}{' '}
                    {summary.zeroEntryCount === 1 ? 'customer' : 'customers'} explicitly recorded as ₹0.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="rounded-xl bg-white/10 backdrop-blur px-4 py-3 border border-white/10">
                  <div className="flex items-center gap-1.5 text-dairy-200 text-xs font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Paid</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{summary.paidCount}</p>
                </div>

                <div className="rounded-xl bg-white/10 backdrop-blur px-4 py-3 border border-white/10">
                  <div className="flex items-center gap-1.5 text-amber-200 text-xs font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Not Paid</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{summary.notPaidCount}</p>
                </div>

                <div className="rounded-xl bg-white/10 backdrop-blur px-4 py-3 border border-white/10">
                  <div className="flex items-center gap-1.5 text-dairy-200 text-xs font-medium">
                    <IndianRupee className="h-3.5 w-3.5" />
                    <span>Total</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{customers.length}</p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <span>Tip:</span>
            <span>
              Press <kbd className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[11px]">Enter</kbd> in any amount box to save that customer immediately. Leave blank or enter ₹0 if nothing was collected.
            </span>
          </p>
        </>
      )}

      {/* Delete Single Day Entry Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(clearTarget)}
        onClose={() => setClearTarget(null)}
        onConfirm={handleConfirmClear}
        title="Remove Collection Entry?"
        message={
          clearTarget
            ? `Remove the recorded collection entry for "${clearTarget.name}" on ${formatDateLong(
                selectedDate
              )}?`
            : ''
        }
        confirmLabel="Remove Entry"
      />
    </div>
  );
}
