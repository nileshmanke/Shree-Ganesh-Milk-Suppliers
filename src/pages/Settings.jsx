import { useRef, useState } from 'react';
import {
  HardDrive,
  Download,
  Upload,
  Trash2,
  FileSpreadsheet,
  FileJson,
  ShieldCheck,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import {
  getStorageSizeBytes,
  STORAGE_KEYS,
  validateBackupPayload,
} from '../services/storageService';
import {
  exportBackupJson,
  exportCollectionsCsv,
  exportCustomersCsv,
} from '../utils/exportUtils';
import { formatBytes, formatCurrency } from '../utils/formatters';

export default function Settings() {
  const {
    customers,
    collections,
    customerStatsMap,
    kpis,
    restoreBackup,
    clearAllData,
  } = useData();
  const { showToast } = useToast();

  const fileInputRef = useRef(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [pendingRestore, setPendingRestore] = useState(null);

  const storageSize = getStorageSizeBytes();

  function handleExportCollectionsCsv() {
    if (collections.length === 0) {
      showToast('No collection records to export yet.', 'warning');
      return;
    }
    exportCollectionsCsv(collections, customers);
    showToast('All collection records exported as CSV.', 'success');
  }

  function handleExportCustomersCsv() {
    if (customers.length === 0) {
      showToast('No customers to export yet.', 'warning');
      return;
    }
    exportCustomersCsv(customers, customerStatsMap);
    showToast('Customer list exported as CSV.', 'success');
  }

  function handleExportBackupJson() {
    exportBackupJson(customers, collections);
    showToast('Full application backup downloaded as JSON.', 'success');
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateBackupPayload(parsed);
        if (!validated.valid) {
          showToast(validated.error, 'error', 5000);
          return;
        }
        setPendingRestore(validated);
      } catch {
        showToast('Unable to parse JSON file. Please select a valid backup file.', 'error', 5000);
      }
    };
    reader.onerror = () => {
      showToast('Failed to read the selected file.', 'error');
    };
    reader.readAsText(file);
  }

  function handleConfirmRestore() {
    if (!pendingRestore) return;
    restoreBackup(pendingRestore.customers, pendingRestore.collections);
    showToast(
      `Restored ${pendingRestore.customers.length} customers and ${pendingRestore.collections.length} collections.`,
      'success',
      4500
    );
    setPendingRestore(null);
  }

  function handleConfirmClearAll() {
    clearAllData();
    showToast('All customers and collection records have been cleared.', 'info');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Settings & Data Backup
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Export reports, create JSON backups, restore data, and manage browser Local Storage.
        </p>
      </div>

      {/* Business & Storage Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-dairy-100 text-dairy-700 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Application Details</h3>
              <p className="text-xs text-slate-500">Version 1 • Browser Local Storage Edition</p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Business Name</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Shree Ganesh Milk Suppliers
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Module</dt>
              <dd className="font-medium text-slate-800 text-right">
                Customer Collection Management
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Storage Mode</dt>
              <dd className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-dairy-50 text-dairy-800 border border-dairy-100">
                Local Storage (No Backend)
              </dd>
            </div>
          </dl>
        </div>

        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Local Storage Usage</h3>
              <p className="text-xs text-slate-500">
                Live counts stored inside this browser
              </p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-mono text-xs">{STORAGE_KEYS.CUSTOMERS}</dt>
              <dd className="font-semibold text-slate-900">
                {customers.length} {customers.length === 1 ? 'customer' : 'customers'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 font-mono text-xs">{STORAGE_KEYS.COLLECTIONS}</dt>
              <dd className="font-semibold text-slate-900">
                {collections.length} {collections.length === 1 ? 'record' : 'records'} ({formatCurrency(kpis.overallTotal)})
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500">Approximate Size</dt>
              <dd className="font-semibold text-dairy-800 inline-flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5" />
                {formatBytes(storageSize)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Export & Backup Actions */}
      <div className="card p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">Export & Backup</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Download spreadsheets for accounting or save a complete JSON backup regularly so your data stays safe even if you switch browsers or devices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Export Collections (CSV)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Opens directly in Microsoft Excel or Google Sheets with customer names, dates, and amounts.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportCollectionsCsv}
                disabled={collections.length === 0}
                className="btn-secondary py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Collections CSV
              </button>
              <button
                type="button"
                onClick={handleExportCustomersCsv}
                disabled={customers.length === 0}
                className="btn-secondary py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Customers CSV
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-dairy-50 text-dairy-700 flex items-center justify-center shrink-0">
                <FileJson className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Full JSON Backup & Restore</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Save all customers and collections in one JSON file, or restore an earlier backup.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportBackupJson}
                className="btn-primary py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download Backup JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary py-2 text-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card p-5 sm:p-6 border-rose-200 bg-rose-50/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-900">Danger Zone — Clear All Data</h3>
              <p className="text-xs text-rose-700/90 mt-0.5 max-w-xl">
                Permanently remove all customers and collection entries stored in this browser. Always download a JSON backup first.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            disabled={customers.length === 0 && collections.length === 0}
            className="btn-danger py-2 self-start sm:self-auto shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Data
          </button>
        </div>
      </div>

      {/* Confirm Restore Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        onConfirm={handleConfirmRestore}
        title="Restore Backup Data?"
        message={
          pendingRestore
            ? `This will replace your current browser data with ${pendingRestore.customers.length} customers and ${pendingRestore.collections.length} collection records from the backup file.`
            : ''
        }
        detail={
          pendingRestore &&
          (pendingRestore.skippedCustomers > 0 || pendingRestore.skippedCollections > 0)
            ? `Note: ${pendingRestore.skippedCustomers} invalid/duplicate customer(s) and ${pendingRestore.skippedCollections} invalid/duplicate collection(s) were automatically skipped.`
            : undefined
        }
        confirmLabel="Restore Backup"
        variant="warning"
      />

      {/* Confirm Clear All Data Dialog */}
      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleConfirmClearAll}
        title="Clear All Application Data?"
        message="Are you sure you want to permanently wipe all customers and collection records from Local Storage?"
        detail={`This will delete ${customers.length} customer(s) and ${collections.length} collection record(s). This action cannot be undone unless you have a backup file.`}
        confirmLabel="Yes, Clear Everything"
      />
    </div>
  );
}
