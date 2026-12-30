export const STORAGE_KEYS = {
  CUSTOMERS: 'sgms_customers',
  COLLECTIONS: 'sgms_collections',
};

/**
 * Safely parse a JSON array from Local Storage.
 */
function readArray(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Failed to read ${key} from localStorage:`, error);
    return [];
  }
}

/**
 * Safely write a JSON value to Local Storage.
 */
function writeValue(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    console.error(`Failed to write ${key} to localStorage:`, error);
    return { ok: false, error: error?.message || 'Storage quota exceeded or unavailable.' };
  }
}

export function loadCustomers() {
  return readArray(STORAGE_KEYS.CUSTOMERS);
}

export function saveCustomers(customers) {
  return writeValue(STORAGE_KEYS.CUSTOMERS, customers);
}

export function loadCollections() {
  return readArray(STORAGE_KEYS.COLLECTIONS);
}

export function saveCollections(collections) {
  return writeValue(STORAGE_KEYS.COLLECTIONS, collections);
}

export function clearAllStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    window.localStorage.removeItem(STORAGE_KEYS.COLLECTIONS);
    return { ok: true };
  } catch (error) {
    console.error('Failed to clear localStorage:', error);
    return { ok: false, error: error?.message || 'Unable to clear storage.' };
  }
}

export function getStorageSizeBytes() {
  try {
    const customersRaw = window.localStorage.getItem(STORAGE_KEYS.CUSTOMERS) || '';
    const collectionsRaw = window.localStorage.getItem(STORAGE_KEYS.COLLECTIONS) || '';
    return new Blob([customersRaw, collectionsRaw]).size;
  } catch {
    return 0;
  }
}

/**
 * Generate the next unique sequential ID like CUST001, CUST002, or COL001, COL002.
 * Always scans existing IDs to avoid collisions even after deletions.
 */
export function generateNextId(items, prefix, padLength = 3) {
  let maxNumber = 0;
  const regex = new RegExp(`^${prefix}(\\d+)$`, 'i');

  for (const item of items) {
    if (item && typeof item.id === 'string') {
      const match = item.id.match(regex);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNumber) maxNumber = num;
      }
    }
  }

  return `${prefix}${String(maxNumber + 1).padStart(padLength, '0')}`;
}

/**
 * Sanitize and validate imported backup JSON payload.
 */
export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Invalid JSON file format.' };
  }

  const rawCustomers = payload.customers ?? payload.sgms_customers;
  const rawCollections = payload.collections ?? payload.sgms_collections;

  if (!Array.isArray(rawCustomers) || !Array.isArray(rawCollections)) {
    return {
      valid: false,
      error: 'Backup file must contain "customers" and "collections" arrays.',
    };
  }

  const customerIdSet = new Set();
  const customers = [];

  for (const c of rawCustomers) {
    if (!c || typeof c !== 'object') continue;
    const id = String(c.id || '').trim();
    const name = String(c.name || '').trim();
    if (!id || !name || customerIdSet.has(id)) continue;
    customerIdSet.add(id);
    customers.push({
      id,
      name,
      mobile: c.mobile ? String(c.mobile).trim() : '',
      createdAt: c.createdAt ? String(c.createdAt).slice(0, 10) : '',
    });
  }

  // Enforce unique (customerId, date) and existing customerId
  const seenKeys = new Set();
  const collections = [];
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  for (const entry of rawCollections) {
    if (!entry || typeof entry !== 'object') continue;
    const customerId = String(entry.customerId || '').trim();
    const date = String(entry.date || '').trim();
    const amount = Number(entry.amount);
    if (!customerIdSet.has(customerId)) continue;
    if (!dateRegex.test(date)) continue;
    if (!Number.isFinite(amount) || amount < 0) continue;

    const pairKey = `${customerId}__${date}`;
    if (seenKeys.has(pairKey)) continue;
    seenKeys.add(pairKey);

    const id =
      entry.id && typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim()
        : generateNextId(collections, 'COL');

    collections.push({
      id,
      customerId,
      date,
      amount: Math.round(amount * 100) / 100,
      createdAt: entry.createdAt ? String(entry.createdAt) : `${date}T00:00:00`,
    });
  }

  return {
    valid: true,
    customers,
    collections,
    skippedCustomers: rawCustomers.length - customers.length,
    skippedCollections: rawCollections.length - collections.length,
  };
}
