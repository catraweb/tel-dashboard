/**
 * API Client — Fetch wrapper for Google Apps Script backend
 * 
 * ⚠️ SECURITY NOTE: API_URL is exposed in client bundle.
 * For production, consider using a proxy or environment variable injection.
 * Ensure Apps Script deployment is set to "Anyone" for CORS.
 */

export const API_URL = 'https://script.google.com/macros/s/AKfycbxYlS8hXDebRNv_LmFoLojhnI6uVhNczRIBMajmHJLBbuVcnx6kFHk5YPh5q1pJQqA/exec';

const DEFAULT_TIMEOUT = 30000; // 30 seconds

class ApiError extends Error {
  constructor(message, status, response) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.response = response;
  }
}

/**
 * Make API call to Google Apps Script
 * @param {string} action - Action name (login, getData, etc.)
 * @param {Object} payload - Request payload
 * @param {Object} options - Fetch options (timeout, etc.)
 * @returns {Promise<Object>} Parsed JSON response
 */
export async function apiCall(action, payload = {}, options = {}) {
  const { timeout = DEFAULT_TIMEOUT, signal } = options;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  // Handle external signal
  if (signal) {
    signal.addEventListener('abort', () => controller.abort());
  }

  const body = JSON.stringify({ action, ...payload });

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new ApiError(`HTTP ${response.status}`, response.status, null);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error.name === 'AbortError') {
      throw new ApiError('Request timeout', 408, null);
    }
    if (error instanceof ApiError) throw error;
    
    throw new ApiError(error.message || 'Network error', 0, null);
  }
}

/**
 * Login action
 * @param {string} username 
 * @param {string} password 
 * @returns {Promise<Object>}
 */
export async function apiLogin(username, password) {
  return apiCall('login', { username, password });
}

/**
 * Get data action
 * @param {string} token - Auth token
 * @param {string} dateStr - Date filter (YYYY-MM-DD)
 * @param {string} mode - Mode filter (BEYOND/KPI)
 * @returns {Promise<Object>}
 */
export async function apiGetData(token, dateStr, mode) {
  return apiCall('getData', { token, dateStr, mode });
}

/**
 * Generic action caller
 * @param {string} action 
 * @param {Object} payload 
 * @returns {Promise<Object>}
 */
export async function apiAction(action, payload = {}) {
  return apiCall(action, payload);
}

export { ApiError };