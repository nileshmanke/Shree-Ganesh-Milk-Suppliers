import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Pencil,
  Trash2,
  Download,
  RotateCcw,
  PlusCircle,
  Search,
  IndianRupee,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import CollectionEditModal from '../components/collections/CollectionEditModal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import { formatCurrency, formatDateShort, formatTime } from '../utils/formatters';
import { exportCollectionsCsv } from '../utils/exportUtils';

export default function CollectionHistory() {
  const {
    customers,
    collections,
    customerMap,
    updateCollectionById,
    deleteCollection,
  } = useData();
  const { showToast } = useToast();

  const [filterDate, setFilterDate] = useState('');
  const [filterCustomerId, setFilterCustomerId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingEntry, setEditingEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return collections
      .filter((entry) => {
        if (filterDate && entry.date !== filterDate) return false;
        if (filterCustomerId && entry.customerId !== filterCustomerId) return false;
        if (q) {
          const customer = customerMap.get(entry.customerId);
          const nameMatch = customer?.name?.toLowerCase().includes(q);
          const idMatch = entry.id.toLowerCase().includes(q);
          const custIdMatch = entry.customerId.toLowerCase().includes(q);
          if (!nameMatch && !idMatch && !custIdMatch) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          (b.createdAt || '').localeCompare(a.createdAt || '') ||
          a.customerId.localeCompare(b.customerId)
      );
  }, [collections, filterDate, filterCustomerId, searchQuery, customerMap]);

  const filteredTotal = useMemo(
    () =>
      Math.round(
        filteredEntries.reduce((sum, e) => sum + (Number(e.amount) || 0), 0) * 100
      ) / 100,
    [filteredEntries]
  );

  const hasFilters = Boolean(filterDate || filterCustomerId || searchQuery.trim());

  function resetFilters() {
    setFilterDate('');
    setFilterCustomerId('');
    setSearchQuery('');
  }

  function handleSaveEdit(id, updates) {
    const result = updateCollectionById(id, updates);
    if (result.ok) {
      showToast('Collection entry updated successfully.', 'success');
    }
    return result;
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const customerName = customerMap.get(deleteTarget.customerId)?.name || deleteTarget.customerId;
    deleteCollection(deleteTarget.id);
    showToast(
      `Deleted collection entry (${formatCurrency(deleteTarget.amount)}) for ${customerName} on ${formatDateShort(
        deleteTarget.date
      )}.`,
      'info'
    );
    setDeleteTarget(null);
  }

  function handleExportCsv() {
    if (filteredEntries.length === 0) {
      showToast('No collection records to export.', 'warning');
      return;
    }
    exportCollectionsCsv(
      filteredEntries,
      customers,
      hasFilters ? 'sgms-collections-filtered' : 'sgms-collections'
    );
    showToast(
      `Exported ${filteredEntries.length} collection ${
        filteredEntries.length === 1 ? 'record' : 'records'
      } as CSV.`,
      'success'
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Collection History
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            View, filter, edit, or delete individual money collection entries across all dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEntries.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <Link to="/daily-collection" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            Add Collection
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="hist-date" className="label-text">
              Filter by Date
            </label>
            <input
              id="hist-date"
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="input-field py-2"
            />
          </div>

          <div>
            <label htmlFor="hist-customer" className="label-text">
              Filter by Customer
            </label>
            <select
              id="hist-customer"
              value={filterCustomerId}
              onChange={(e) => setFilterCustomerId(e.target.value)}
              className="input-field py-2"
            >
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hist-search" className="label-text">
              Search Entry
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hist-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name or ID..."
                className="input-field pl-9 pr-8 py-2"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-end">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-dairy-50 border border-dairy-100 px-3.5 py-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-dairy-700">
                  Filtered Total ({filteredEntries.length})
                </p>
                <p className="text-base font-bold text-dairy-900 tabular-nums truncate">
                  {formatCurrency(filteredTotal)}
                </p>
              </div>
              <IndianRupee className="h-4 w-4 text-dairy-700 shrink-0" />
            </div>
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-dairy-700 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* History Table */}
      <div className="card overflow-hidden">
        {collections.length === 0 ? (
          <EmptyState
            icon={History}
            title="No collection records yet"
            description="Record customer payments in Daily Collection and they will appear here with full edit and delete controls."
            action={
              <Link to="/daily-collection" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Go to Daily Collection
              </Link>
            }
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            compact
            icon={Search}
            title="No matching records"
            description="No collection entries match your selected filters."
            action={
              <button type="button" onClick={resetFilters} className="btn-secondary py-2">
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Entry ID</th>
                  <th className="table-header">Date</th>
                  <th className="table-header">Customer</th>
                  <th className="table-header text-right">Amount (₹)</th>
                  <th className="table-header hidden md:table-cell">Saved Time</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => {
                  const customer = customerMap.get(entry.customerId);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="table-cell whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono">
                          {entry.id}
                        </span>
                      </td>
                      <td className="table-cell whitespace-nowrap font-medium text-slate-800">
                        {formatDateShort(entry.date)}
                      </td>
                      <td className="table-cell">
                        <p className="font-semibold text-slate-900">
                          {customer?.name || 'Unknown Customer'}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">{entry.customerId}</p>
                      </td>
                      <td className="table-cell text-right font-bold tabular-nums whitespace-nowrap">
                        <span className={entry.amount > 0 ? 'text-dairy-800' : 'text-slate-400'}>
                          {formatCurrency(entry.amount)}
                        </span>
                      </td>
                      <td className="table-cell hidden md:table-cell text-xs text-slate-500 whitespace-nowrap">
                        {formatTime(entry.createdAt) || '—'}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingEntry(entry)}
                            className="p-2 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                            title="Edit Collection"
                            aria-label={`Edit entry ${entry.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Delete Collection"
                            aria-label={`Delete entry ${entry.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-dairy-50/70 border-t-2 border-dairy-100">
                  <td colSpan={3} className="px-4 py-3 text-sm font-bold text-slate-800">
                    Total ({filteredEntries.length}{' '}
                    {filteredEntries.length === 1 ? 'record' : 'records'})
                  </td>
                  <td className="px-4 py-3 text-right text-base font-extrabold text-dairy-800 tabular-nums whitespace-nowrap">
                    {formatCurrency(filteredTotal)}
                  </td>
                  <td className="hidden md:table-cell" />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Edit Collection Modal */}
      <CollectionEditModal
        isOpen={Boolean(editingEntry)}
        onClose={() => setEditingEntry(null)}
        onSave={handleSaveEdit}
        entry={editingEntry}
        customerName={editingEntry ? customerMap.get(editingEntry.customerId)?.name : ''}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Collection Entry?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete entry ${deleteTarget.id} (${formatCurrency(
                deleteTarget.amount
              )}) for "${customerMap.get(deleteTarget.customerId)?.name || deleteTarget.customerId}" on ${formatDateShort(
                deleteTarget.date
              )}?`
            : ''
        }
        confirmLabel="Delete Entry"
      />
    </div>
  );
}
