const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const NUMBER_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

/**
 * Format a numeric value in Indian Rupees (e.g. ₹1,900 or ₹1,25,000).
 */
export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return INR_FORMATTER.format(num);
}

/**
 * Format a plain number with Indian grouping (e.g. 1,25,000).
 */
export function formatIndianNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return NUMBER_FORMATTER.format(num);
}

/**
 * Get today's local date in YYYY-MM-DD format (avoids UTC timezone shift).
 */
export function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get local ISO-like timestamp string without Z offset (e.g. 2026-12-15T10:30:00).
 */
export function getLocalTimestamp() {
  const now = new Date();
  const datePart = getTodayLocalDate();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${datePart}T${hours}:${minutes}:${seconds}`;
}

/**
 * Get YYYY-MM string for a given YYYY-MM-DD date string or today.
 */
export function getYearMonth(dateStr = getTodayLocalDate()) {
  return String(dateStr).slice(0, 7);
}

/**
 * Get a date offset by `deltaDays` from a YYYY-MM-DD string.
 */
export function shiftDate(dateStr, deltaDays) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return getTodayLocalDate();
  parsed.setDate(parsed.getDate() + deltaDays);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse YYYY-MM-DD into a local Date object.
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/**
 * Format YYYY-MM-DD to e.g. "15 Dec 2026".
 */
export function formatDateShort(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr || '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Format YYYY-MM-DD to e.g. "15 December 2026".
 */
export function formatDateLong(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr || '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format a Date object or today to e.g. "Wednesday, 30 December 2026".
 */
export function formatHeaderDate(date = new Date()) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format YYYY-MM-DD to compact chart axis label e.g. "15 Dec".
 */
export function formatDateAxis(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr || '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Format timestamp string like "2026-12-15T10:30:00" to "10:30 AM".
 */
export function formatTime(timestamp) {
  if (!timestamp || typeof timestamp !== 'string') return '';
  const timeMatch = timestamp.match(/T(\d{2}):(\d{2})/);
  if (!timeMatch) return '';
  const h = Number(timeMatch[1]);
  const m = timeMatch[2];
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m} ${period}`;
}

/**
 * Format bytes to readable KB / MB string.
 */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Parse and validate a non-negative currency amount input.
 * Returns { valid, value, error }.
 */
export function validateAmount(raw) {
  const str = String(raw ?? '').trim();
  if (str === '') {
    return { valid: false, value: null, error: 'Please enter an amount.' };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return { valid: false, value: null, error: 'Amount must be a valid number.' };
  }
  if (num < 0) {
    return { valid: false, value: null, error: 'Amount cannot be negative.' };
  }
  return { valid: true, value: Math.round(num * 100) / 100, error: null };
}

/**
 * Validate optional mobile number.
 */
export function validateMobile(raw) {
  const cleaned = String(raw ?? '').trim();
  if (!cleaned) return { valid: true, value: '', error: null };
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { valid: false, value: cleaned, error: 'Enter a valid mobile number (10–15 digits) or leave blank.' };
  }
  return { valid: true, value: cleaned, error: null };
}

/**
 * First day of the current month in YYYY-MM-DD.
 */
export function getStartOfMonth(dateStr = getTodayLocalDate()) {
  const ym = getYearMonth(dateStr);
  return `${ym}-01`;
}

/**
 * Format compact INR for Y-axis ticks (e.g. ₹1.2k, ₹1L).
 */
export function formatAxisCurrency(value) {
  const num = Number(value) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return `₹${num}`;
}
