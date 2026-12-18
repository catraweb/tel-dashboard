/**
 * Authentication Module — Session management, login, logout, guards
 */

import { apiLogin, apiCall } from './api.js';

const TOKEN_KEY = 'p2tl_token';
const USER_KEY = 'p2tl_user';
const AUTH_CHANGE_EVENT = 'p2tl:auth-change';

let currentSession = null;
let authListeners = [];
let verifyPromise = null; // prevent duplicate verify calls

/**
 * Get current session from storage
 * @returns {Object|null} { token, user }
 */
export function getSession() {
  if (currentSession) return currentSession;
  
  // Try sessionStorage first, fallback to localStorage for GitHub Pages persistence
  let token = sessionStorage.getItem(TOKEN_KEY);
  let userRaw = sessionStorage.getItem(USER_KEY);
  
  if (!token) {
    token = localStorage.getItem(TOKEN_KEY);
    userRaw = localStorage.getItem(USER_KEY);
  }
  
  if (!token) return null;
  
  let user = null;
  try {
    user = userRaw ? JSON.parse(userRaw) : null;
  } catch {
    user = null;
  }
  
  currentSession = { token, user };
  return currentSession;
}

/**
 * Check if user is authenticated
 * @returns {boolean}
 */
export function isAuthenticated() {
  return !!getSession()?.token;
}

/**
 * Get current user
 * @returns {Object|null}
 */
export function getUser() {
  return getSession()?.user ?? null;
}

/**
 * Get current token
 * @returns {string|null}
 */
export function getToken() {
  return getSession()?.token ?? null;
}

/**
 * Verify token with backend (server-side session validation)
 * @returns {Promise<Object>} { ok, user, expiresIn }
 */
async function verifyToken() {
  const token = getToken();
  if (!token) return { ok: false, error: 'No token' };
  
  try {
    const result = await apiCall('verify', { token });
    return result;
  } catch (error) {
    console.error('Token verification failed:', error);
    return { ok: false, error: error.message };
  }
}

/**
 * Login with username and password
 * @param {string} username 
 * @param {string} password 
 * @returns {Promise<Object>} { ok, token, user, expiresIn }
 */
export async function login(username, password) {
  const result = await apiLogin(username, password);
  
  if (!result.ok) {
    throw new Error(result.error || 'Login gagal');
  }
  
  const { token, user, expiresIn } = result;
  
  // Store in both sessionStorage and localStorage for GitHub Pages persistence
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  
  currentSession = { token, user };
  notifyAuthChange({ type: 'login', user });
  
  return { ok: true, token, user, expiresIn };
}

/**
 * Logout current user (client + server)
 */
export async function logout() {
  const token = getToken();
  if (token) {
    try { await apiCall('logout', { token }); } catch {} // best effort server-side revoke
  }
  
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  currentSession = null;
  notifyAuthChange({ type: 'logout' });
}

/**
 * Require authentication - throws if not authenticated
 * @returns {Object} session
 */
export function requireAuth() {
  const session = getSession();
  if (!session?.token) {
    throw new Error('Unauthorized: Please login first');
  }
  return session;
}

/**
 * Subscribe to auth changes
 * @param {Function} callback - Called with { type: 'login'|'logout', user? }
 * @returns {Function} unsubscribe
 */
export function onAuthChange(callback) {
  authListeners.push(callback);
  
  // Also listen for storage changes (cross-tab)
  const handleStorage = (e) => {
    if (e.key === TOKEN_KEY || e.key === USER_KEY) {
      currentSession = null;
      notifyAuthChange({ type: getSession() ? 'login' : 'logout', user: getUser() });
    }
  };
  
  window.addEventListener('storage', handleStorage);
  
  return () => {
    const idx = authListeners.indexOf(callback);
    if (idx > -1) authListeners.splice(idx, 1);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Notify all listeners of auth change
 * @private
 */
function notifyAuthChange(event) {
  authListeners.forEach(cb => {
    try { cb(event); } catch (e) { console.error('Auth listener error:', e); }
  });
  
  // Dispatch custom event for non-module listeners
  window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: event }));
}

/**
 * Check if user has required role
 * @param {string|string[]} roles - Required role(s)
 * @returns {boolean}
 */
export function hasRole(roles) {
  const user = getUser();
  if (!user?.role) return false;
  const required = Array.isArray(roles) ? roles : [roles];
  return required.includes(user.role);
}

/**
 * Initialize auth - call on app bootstrap
 * Verifies token with backend (fail-closed)
 * @returns {Promise<Object|null>} session if verified, null otherwise
 */
export async function initAuth() {
  const session = getSession();
  
  if (!session?.token) {
    return null;
  }
  
  // Prevent duplicate verify calls
  if (verifyPromise) {
    return verifyPromise;
  }
  
  verifyPromise = (async () => {
    try {
      const result = await verifyToken();
      
      if (result.ok && result.user) {
        // Update stored user info from server
        currentSession = { ...session, user: result.user };
        sessionStorage.setItem(USER_KEY, JSON.stringify(result.user));
        localStorage.setItem(USER_KEY, JSON.stringify(result.user));
        notifyAuthChange({ type: 'login', user: result.user });
        return currentSession;
      } else {
        // Token invalid/expired - clear storage
        await logout();
        return null;
      }
    } catch (error) {
      console.error('Auth init verification error:', error);
      // Fail-closed: on network error, don't assume valid
      await logout();
      return null;
    } finally {
      verifyPromise = null;
    }
  })();
  
  return verifyPromise;
}

export { AUTH_CHANGE_EVENT };