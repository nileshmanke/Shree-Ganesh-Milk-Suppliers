import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  Phone,
  Users,
  Download,
  TrendingUp,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import CustomerFormModal from '../components/customers/CustomerFormModal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import { formatCurrency, formatDateShort } from '../utils/formatters';
import { exportCustomersCsv } from '../utils/exportUtils';

export default function Customers() {
  const {
    customers,
    collections,
    customerStatsMap,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  } = useData();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const deleteEntryCount = useMemo(() => {
    if (!deleteTarget) return 0;
    return collections.filter((e) => e.customerId === deleteTarget.id).length;
  }, [deleteTarget, collections]);

  function openAddModal() {
    setEditingCustomer(null);
    setModalOpen(true);
  }

  function openEditModal(customer) {
    setEditingCustomer(customer);
    setModalOpen(true);
  }

  function handleSaveCustomer(payload) {
    if (editingCustomer) {
      const result = updateCustomer(editingCustomer.id, payload);
      if (result.ok) {
        showToast(`Customer "${payload.name}" updated successfully.`, 'success');
      }
      return result;
    }

    const result = addCustomer(payload.name, payload.mobile);
    if (result.ok) {
      showToast(
        `Customer "${payload.name}" (${result.customer.id}) added successfully.`,
        'success'
      );
    }
    return result;
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteCustomer(deleteTarget.id);
    showToast(
      `Customer "${deleteTarget.name}" and ${deleteEntryCount} related collection ${
        deleteEntryCount === 1 ? 'record' : 'records'
      } deleted.`,
      'info'
    );
    setDeleteTarget(null);
  }

  function handleExportCsv() {
    if (customers.length === 0) {
      showToast('No customers available to export.', 'warning');
      return;
    }
    exportCustomersCsv(customers, customerStatsMap);
    showToast('Customer list exported as CSV.', 'success');
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Customer Management
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Add, search, update, and manage all registered milk customers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={customers.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={openAddModal} className="btn-primary">
            <UserPlus className="h-4 w-4" />
            Add New Customer
          </button>
        </div>
      </div>

      {/* Search & Count Bar */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, ID, or mobile..."
            className="input-field pl-10 pr-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="text-xs font-semibold text-slate-600 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dairy-50 text-dairy-800 border border-dairy-100">
            <Users className="h-3.5 w-3.5" />
            {filteredCustomers.length} of {customers.length}{' '}
            {customers.length === 1 ? 'Customer' : 'Customers'}
          </span>
        </div>
      </div>

      {/* Customers List Table */}
      <div className="card overflow-hidden">
        {customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers added yet"
            description="Click 'Add New Customer' to create your first customer record. Each customer receives a unique ID like CUST001 automatically."
            action={
              <button type="button" onClick={openAddModal} className="btn-primary">
                <UserPlus className="h-4 w-4" />
                Add First Customer
              </button>
            }
          />
        ) : filteredCustomers.length === 0 ? (
          <EmptyState
            compact
            icon={Search}
            title="No matching customers"
            description={`No customer found matching "${searchQuery}". Try searching by name, mobile number, or ID.`}
            action={
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="btn-secondary py-2"
              >
                Clear Search
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="table-header">Customer ID</th>
                  <th className="table-header">Customer Name</th>
                  <th className="table-header">Mobile</th>
                  <th className="table-header text-right">Total Collected</th>
                  <th className="table-header text-center">Payment Days</th>
                  <th className="table-header">Added On</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => {
                  const stat = customerStatsMap.get(customer.id) || { total: 0, days: 0 };
                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="table-cell whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-mono font-semibold">
                          {customer.id}
                        </span>
                      </td>
                      <td className="table-cell">
                        <p className="font-semibold text-slate-900">{customer.name}</p>
                      </td>
                      <td className="table-cell whitespace-nowrap">
                        {customer.mobile ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-600">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {customer.mobile}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">Not provided</span>
                        )}
                      </td>
                      <td className="table-cell text-right font-bold text-dairy-800 whitespace-nowrap">
                        {formatCurrency(stat.total)}
                      </td>
                      <td className="table-cell text-center">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          {stat.days} {stat.days === 1 ? 'day' : 'days'}
                        </span>
                      </td>
                      <td className="table-cell whitespace-nowrap text-slate-500 text-xs">
                        {formatDateShort(customer.createdAt)}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            to={`/customer-analysis?customerId=${encodeURIComponent(customer.id)}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-dairy-700 hover:bg-dairy-50 transition-colors"
                            title="View Customer Analysis"
                            aria-label={`Analyze ${customer.name}`}
                          >
                            <TrendingUp className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(customer)}
                            className="p-2 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors"
                            title="Edit Customer"
                            aria-label={`Edit ${customer.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(customer)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Delete Customer"
                            aria-label={`Delete ${customer.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      {/* Add / Edit Customer Modal */}
      <CustomerFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSubmit={handleSaveCustomer}
        initialCustomer={editingCustomer}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Customer?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.id})?`
            : ''
        }
        detail={
          deleteEntryCount > 0
            ? `Warning: This will also permanently delete ${deleteEntryCount} collection ${
                deleteEntryCount === 1 ? 'entry' : 'entries'
              } associated with this customer.`
            : 'This customer has no collection records yet. This action cannot be undone.'
        }
        confirmLabel="Delete Customer"
      />
    </div>
  );
}
