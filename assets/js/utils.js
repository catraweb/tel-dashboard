/**
 * Utility Functions — Pure helpers, no side effects
 */

// Escape HTML to prevent XSS
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

// Format number with Indonesian locale
export function formatNumber(num, options = {}) {
  if (num === null || num === undefined || Number.isNaN(num)) return '-';
  const { locale = 'id-ID', notation = 'standard', maximumFractionDigits = 0, minimumFractionDigits = 0 } = options;
  try {
    return Number(num).toLocaleString(locale, { notation, maximumFractionDigits, minimumFractionDigits });
  } catch {
    return String(num);
  }
}

// Format date to Indonesian locale
export function formatDate(date, options = {}) {
  if (!date) return '-';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '-';
  const { locale = 'id-ID', timeZone = 'Asia/Jakarta', ...opts } = options;
  const defaultOpts = { year: 'numeric', month: '2-digit', day: '2-digit', ...opts };
  try {
    return d.toLocaleDateString(locale, defaultOpts);
  } catch {
    return d.toISOString().split('T')[0];
  }
}

// Format datetime to Indonesian locale
export function formatDateTime(date, options = {}) {
  if (!date) return '-';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '-';
  const { locale = 'id-ID', timeZone = 'Asia/Jakarta', ...opts } = options;
  const defaultOpts = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', ...opts };
  try {
    return d.toLocaleString(locale, defaultOpts);
  } catch {
    return d.toISOString().replace('T', ' ').slice(0, 16);
  }
}

// Debounce function
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// Throttle function
export function throttle(fn, limit) {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Clamp value between min and max
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Generate unique ID
export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// Deep clone
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Check if object is empty
export function isEmpty(obj) {
  if (obj === null || obj === undefined) return true;
  if (Array.isArray(obj)) return obj.length === 0;
  if (typeof obj === 'object') return Object.keys(obj).length === 0;
  return false;
}

// Get nested value safely
export function get(obj, path, defaultValue = undefined) {
  if (!obj || !path) return defaultValue;
  const keys = path.split('.');
  let current = obj;
  for (const key of keys) {
    if (current === null || current === undefined) return defaultValue;
    current = current[key];
  }
  return current !== undefined ? current : defaultValue;
}

// Set nested value
export function set(obj, path, value) {
  if (!obj || !path) return obj;
  const keys = path.split('.');
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (current[key] === undefined || current[key] === null) {
      current[key] = {};
    }
    current = current[key];
  }
  current[keys[keys.length - 1]] = value;
  return obj;
}

// Parse query string
export function parseQueryString(query) {
  const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  const result = {};
  for (const [key, value] of params) {
    if (result[key] !== undefined) {
      if (!Array.isArray(result[key])) result[key] = [result[key]];
      result[key].push(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

// Build query string
export function buildQueryString(params) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (Array.isArray(value)) {
        value.forEach(v => searchParams.append(key, v));
      } else {
        searchParams.set(key, value);
      }
    }
  });
  return searchParams.toString();
}

// Sleep/delay
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Retry with exponential backoff
export async function retry(fn, options = {}) {
  const { retries = 3, baseDelay = 1000, maxDelay = 10000, onRetry } = options;
  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < retries) {
        const delay = Math.min(baseDelay * Math.pow(2, i), maxDelay);
        if (onRetry) onRetry(error, i + 1, delay);
        await sleep(delay);
      }
    }
  }
  throw lastError;
}

// Class name builder (like clsx)
export function cn(...classes) {
  return classes
    .flat()
    .filter(Boolean)
    .map(c => (typeof c === 'object' ? Object.entries(c).filter(([, v]) => v).map(([k]) => k) : c))
    .flat()
    .join(' ');
}