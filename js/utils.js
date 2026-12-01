/**
 * DompetKu — Utility Helpers
 * Currency formatting (id-ID), dates, UUIDs, XSS escaping, debounce, CSV builder.
 */

const RUPIAH_FORMATTER = new Intl.NumberFormat('id-ID');

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTHS_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Format an integer Rupiah amount to `Rp 1.250.000` or `-Rp 50.000`.
 * @param {number} amount
 * @param {{ withSign?: boolean }} [options]
 * @returns {string}
 */
export function formatRupiah(amount, options = {}) {
  const num = Math.round(Number(amount) || 0);
  const absFormatted = RUPIAH_FORMATTER.format(Math.abs(num));
  if (num < 0) return `-Rp ${absFormatted}`;
  if (options.withSign && num > 0) return `+Rp ${absFormatted}`;
  return `Rp ${absFormatted}`;
}

/**
 * Format compact Rupiah for chart axis labels (e.g. Rp 2,5 jt / Rp 500 rb).
 * @param {number} amount
 * @returns {string}
 */
export function formatCompactRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  const abs = Math.abs(num);
  const prefix = num < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${prefix}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${prefix}Rp ${val} jt`;
  }
  if (abs >= 1_000) {
    return `${prefix}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return `${prefix}Rp ${abs}`;
}

/**
 * Parse a formatted currency input string into a clean non-negative integer.
 * @param {string|number} raw
 * @returns {number}
 */
export function parseRupiahInput(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  }
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(parsed, 999_999_999_999);
}

/**
 * Format digits as `1.250.000` while typing inside currency inputs.
 * @param {string|number} raw
 * @returns {string}
 */
export function formatInputCurrency(raw) {
  const value = parseRupiahInput(raw);
  return value > 0 ? RUPIAH_FORMATTER.format(value) : '';
}

/**
 * Return today's local date as `YYYY-MM-DD`.
 * @returns {string}
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Return current local month key as `YYYY-MM`.
 * @returns {string}
 */
export function getCurrentMonthKey() {
  return getTodayISO().slice(0, 7);
}

/**
 * Shift a `YYYY-MM` month key by `delta` months.
 * @param {string} monthKey
 * @param {number} delta
 * @returns {string}
 */
export function shiftMonthKey(monthKey, delta) {
  const [yStr, mStr] = String(monthKey || getCurrentMonthKey()).split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Generate an array of `count` consecutive `YYYY-MM` keys ending at `anchorMonthKey`.
 * @param {string} anchorMonthKey
 * @param {number} [count=6]
 * @returns {string[]}
 */
export function getLastNMonthKeys(anchorMonthKey, count = 6) {
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(shiftMonthKey(anchorMonthKey, -i));
  }
  return keys;
}

/**
 * Format `YYYY-MM` into `November 2026` or short `Nov 26`.
 * @param {string} monthKey
 * @param {boolean} [short=false]
 * @returns {string}
 */
export function formatMonthYearID(monthKey, short = false) {
  if (!monthKey || monthKey === 'all') return 'Semua Waktu';
  const [yStr, mStr] = monthKey.split('-');
  const idx = Number(mStr) - 1;
  if (idx < 0 || idx > 11) return monthKey;
  if (short) return `${MONTHS_SHORT_ID[idx]} '${yStr.slice(2)}`;
  return `${MONTHS_ID[idx]} ${yStr}`;
}

/**
 * Format `YYYY-MM-DD` into `30 Nov 2026` or `30 November 2026`.
 * @param {string} isoDate
 * @param {boolean} [longMonth=false]
 * @returns {string}
 */
export function formatDateID(isoDate, longMonth = false) {
  if (!isoDate) return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = longMonth ? MONTHS_ID[monthIdx] : MONTHS_SHORT_ID[monthIdx];
  if (!monthName) return isoDate;
  return `${day} ${monthName} ${year}`;
}

/**
 * Generate a collision-resistant UUID.
 * @returns {string}
 */
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Debounce a function call.
 * @template {(...args: any[]) => any} T
 * @param {T} fn
 * @param {number} [delay=220]
 * @returns {(...args: Parameters<T>) => void}
 */
export function debounce(fn, delay = 220) {
  let timerId = null;
  return (...args) => {
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delay);
  };
}

/**
 * Escape HTML special characters to prevent XSS when rendering templates.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Clamp a number between min and max.
 * @param {number} val
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

/**
 * Escape a single CSV cell safely.
 * @param {unknown} cell
 * @returns {string}
 */
export function toCsvCell(cell) {
  const str = String(cell ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Convert rows of values into a UTF-8 CSV string with BOM for Excel compatibility.
 * @param {Array<Array<unknown>>} rows
 * @returns {string}
 */
export function buildCsvContent(rows) {
  return '\uFEFF' + rows.map((row) => row.map(toCsvCell).join(',')).join('\r\n');
}
