import { getTodayLocalDate } from './formatters';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Export collection records as CSV with UTF-8 BOM for proper Excel ₹ rendering.
 */
export function exportCollectionsCsv(collections, customers, filenamePrefix = 'sgms-collections') {
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const headers = ['Collection ID', 'Date', 'Customer ID', 'Customer Name', 'Mobile', 'Amount (INR)', 'Recorded At'];
  const rows = collections
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || a.customerId.localeCompare(b.customerId))
    .map((entry) => {
      const customer = customerMap.get(entry.customerId);
      return [
        entry.id,
        entry.date,
        entry.customerId,
        customer ? customer.name : 'Unknown Customer',
        customer?.mobile || '',
        entry.amount,
        entry.createdAt || '',
      ].map(escapeCsvCell);
    });

  const csv = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(csv, `${filenamePrefix}-${getTodayLocalDate()}.csv`, 'text/csv;charset=utf-8;');
}

/**
 * Export customer list as CSV.
 */
export function exportCustomersCsv(customers, statsMap = new Map()) {
  const headers = ['Customer ID', 'Name', 'Mobile', 'Total Collected (INR)', 'Payment Days', 'Created Date'];
  const rows = customers.map((c) => {
    const stat = statsMap.get(c.id) || { total: 0, days: 0 };
    return [c.id, c.name, c.mobile || '', stat.total, stat.days, c.createdAt || ''].map(escapeCsvCell);
  });

  const csv = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(csv, `sgms-customers-${getTodayLocalDate()}.csv`, 'text/csv;charset=utf-8;');
}

/**
 * Export full application backup as JSON.
 */
export function exportBackupJson(customers, collections) {
  const backup = {
    app: 'Shree Ganesh Milk Suppliers — Customer Collection Management',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    storageKeys: {
      sgms_customers: customers.length,
      sgms_collections: collections.length,
    },
    customers,
    collections,
  };

  triggerDownload(
    JSON.stringify(backup, null, 2),
    `sgms-backup-${getTodayLocalDate()}.json`,
    'application/json;charset=utf-8;'
  );
}
